import {
  DEFAULT_INSTRUCTIONS,
  buildCriteria,
  resolveCategoryDecision,
} from './cloudflare.js';

export const DEFAULT_TYPESAFE_MODEL = 'jev-latest';
export const DEFAULT_TYPESAFE_BASE_URL = 'https://api.typesafe.ai/v1';
export const LOCAL_TYPESAFE_PROXY_BASE_URL = '/ts-api';

export const TYPESAFE_WORKER_PROXY_SNIPPET = `export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
      });
    }
    const url = new URL(request.url);
    const upstream = 'https://api.typesafe.ai/v1' + url.pathname;
    const res = await fetch(upstream, {
      method: request.method,
      headers: {
        Authorization: request.headers.get('Authorization') || '',
        'Content-Type': 'application/json',
      },
      body: request.method === 'POST' ? request.body : undefined,
    });
    const out = new Response(res.body, res);
    out.headers.set('Access-Control-Allow-Origin', '*');
    return out;
  },
};`;

function extractTypeSafeErrorReason(data, statusText) {
  if (typeof data?.error === 'string' && data.error.trim()) return data.error;
  if (typeof data?.error?.message === 'string' && data.error.message.trim()) {
    return data.error.message;
  }
  if (typeof data?.detail === 'string' && data.detail.trim()) return data.detail;
  if (typeof data?.message === 'string' && data.message.trim()) return data.message;
  return statusText;
}

/**
 * Call TypeSafe AI System One REST endpoint (`POST /v1/systemone`).
 */
export async function runTypeSafe({
  apiKey,
  model = DEFAULT_TYPESAFE_MODEL,
  state,
  questions,
  baseUrl = DEFAULT_TYPESAFE_BASE_URL,
  fetchImpl = fetch,
}) {
  const cleanKey = String(apiKey ?? '').trim();
  if (!cleanKey) {
    throw new Error('Enter your TypeSafe AI API Key in Settings.');
  }

  const normalizedBase = (String(baseUrl ?? '').trim() || DEFAULT_TYPESAFE_BASE_URL).replace(
    /\/+$/,
    '',
  );
  const cleanModel = String(model ?? '').trim() || DEFAULT_TYPESAFE_MODEL;
  const url = `${normalizedBase}/systemone`;

  let response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cleanKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: cleanModel,
        state,
        questions,
      }),
    });
  } catch (err) {
    const isDirectTypeSafe = normalizedBase.includes('api.typesafe.ai');
    const isTypeError = err instanceof TypeError || err?.name === 'TypeError';
    if (isDirectTypeSafe && isTypeError) {
      const corsError = new Error(
        'Browser blocked the request to api.typesafe.ai (CORS policy). Configure a CORS Proxy URL in Settings (or /ts-api when running locally via Vite).',
      );
      corsError.isCorsLikely = true;
      corsError.cause = err;
      throw corsError;
    }
    throw err;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.answers) {
    const reason = extractTypeSafeErrorReason(data, response.statusText);
    throw new Error(`TypeSafe AI request failed (${response.status}): ${reason}`);
  }
  return data;
}

/**
 * Pick the best matching category ID for a term using TypeSafe AI's Jev model.
 */
export async function pickCategoryWithTypeSafe({
  term,
  categories,
  settings,
  fetchImpl = fetch,
}) {
  const { criteria, idByName, idByLowerName } = buildCriteria(categories);
  const categoryNames = Object.keys(criteria);
  if (categoryNames.length === 0) {
    throw new Error('Add at least one category before sorting terms.');
  }

  const instructions = String(settings?.instructions ?? '').trim() || DEFAULT_INSTRUCTIONS;
  const result = await runTypeSafe({
    apiKey: settings?.typesafeApiKey,
    model: settings?.typesafeModel || DEFAULT_TYPESAFE_MODEL,
    baseUrl: settings?.typesafeBaseUrl || DEFAULT_TYPESAFE_BASE_URL,
    state: term,
    questions: {
      section: {
        type: 'choice',
        instructions,
        criteria,
      },
    },
    fetchImpl,
  });

  return resolveCategoryDecision({ result, categories, idByName, idByLowerName });
}
