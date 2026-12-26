export const DEFAULT_CLEF_MODEL = '@cf/cloudflare/clef-flash';
export const DEFAULT_BASE_URL = 'https://api.cloudflare.com/client/v4';
export const LOCAL_PROXY_BASE_URL = '/cf-api';
export const DEFAULT_INSTRUCTIONS = 'Which category heading best fits this term?';

export function isLocalHost() {
  if (typeof window === 'undefined' || !window.location) return false;
  return ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
}

export const WORKER_PROXY_SNIPPET = `export default {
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
    const upstream = 'https://api.cloudflare.com/client/v4' + url.pathname;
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

/**
 * Build Clef choice criteria and lookup maps from current category rows.
 * @param {Array<{ id: string, name: string, terms: string[] }>} categories
 */
export function buildCriteria(categories) {
  const criteria = {};
  const idByName = new Map();
  const idByLowerName = new Map();

  for (const category of categories) {
    const name = String(category.name ?? '').trim();
    if (!name) continue;
    const terms = Array.isArray(category.terms)
      ? category.terms.map((t) => String(t).trim()).filter(Boolean)
      : [];
    criteria[name] = terms.length > 0 ? terms.join(', ') : name;
    idByName.set(name, category.id);
    idByLowerName.set(name.toLowerCase(), category.id);
  }

  return { criteria, idByName, idByLowerName };
}

/**
 * Call Cloudflare Workers AI REST endpoint.
 */
export async function runAi({
  accountId,
  apiToken,
  modelPath,
  body,
  baseUrl = DEFAULT_BASE_URL,
  fetchImpl = fetch,
}) {
  const cleanAccountId = String(accountId ?? '').trim();
  const cleanToken = String(apiToken ?? '').trim();

  if (!cleanAccountId || !cleanToken) {
    throw new Error('Enter both your Cloudflare Account ID and API Token in Settings.');
  }

  const normalizedBase = (String(baseUrl ?? '').trim() || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const cleanModelPath = String(modelPath ?? DEFAULT_CLEF_MODEL).trim().replace(/^\/+/, '');
  const url = `${normalizedBase}/accounts/${encodeURIComponent(cleanAccountId)}/ai/run/${cleanModelPath}`;

  let response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cleanToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    const isDirectCloudflare = normalizedBase.includes('api.cloudflare.com');
    const isTypeError = err instanceof TypeError || err?.name === 'TypeError';
    if (isDirectCloudflare && isTypeError) {
      const corsError = new Error(
        'Browser blocked the request to api.cloudflare.com (CORS policy). Configure a CORS Proxy URL in Settings (or /cf-api when running locally via Vite).',
      );
      corsError.isCorsLikely = true;
      corsError.cause = err;
      throw corsError;
    }
    throw err;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    const reason = data?.errors?.map((e) => e.message).join('; ') || response.statusText;
    throw new Error(`Cloudflare AI request failed (${response.status}): ${reason}`);
  }
  return data.result;
}

/**
 * Call Cloudflare Clef decision model.
 */
export async function runClef({
  accountId,
  apiToken,
  modelPath = DEFAULT_CLEF_MODEL,
  state,
  questions,
  baseUrl = DEFAULT_BASE_URL,
  fetchImpl = fetch,
}) {
  const cleanModelPath = String(modelPath ?? '').trim() || DEFAULT_CLEF_MODEL;
  const shortModel = cleanModelPath.split('/').pop() || 'clef-flash';
  return runAi({
    accountId,
    apiToken,
    modelPath: cleanModelPath,
    baseUrl,
    fetchImpl,
    body: {
      model: shortModel,
      state,
      questions,
    },
  });
}

/**
 * Resolve a System One / Clef choice answer to a category ID and metadata.
 */
export function resolveCategoryDecision({ result, categories, idByName, idByLowerName }) {
  const sectionAnswer = result?.answers?.section;
  const rawChoice = sectionAnswer?.choice ?? null;
  let categoryId = rawChoice != null ? (idByName.get(rawChoice) ?? null) : null;

  if (!categoryId && typeof rawChoice === 'string') {
    categoryId = idByLowerName.get(rawChoice.trim().toLowerCase()) ?? null;
  }

  const matchedCategory = categories.find((c) => c.id === categoryId) ?? null;
  const choiceProbability =
    rawChoice != null && sectionAnswer?.probabilities && typeof sectionAnswer.probabilities === 'object'
      ? sectionAnswer.probabilities[rawChoice]
      : null;
  const confidence =
    sectionAnswer?.confidence ?? choiceProbability ?? sectionAnswer?.probability ?? null;

  return {
    categoryId,
    categoryName: matchedCategory ? matchedCategory.name : null,
    rawChoice,
    confidence,
  };
}

/**
 * Pick the best matching category ID for a term using the Clef decision model.
 */
export async function pickCategoryForTerm({ term, categories, settings, fetchImpl = fetch }) {
  const { criteria, idByName, idByLowerName } = buildCriteria(categories);
  const categoryNames = Object.keys(criteria);
  if (categoryNames.length === 0) {
    throw new Error('Add at least one category before sorting terms.');
  }

  const instructions = String(settings?.instructions ?? '').trim() || DEFAULT_INSTRUCTIONS;
  const result = await runClef({
    accountId: settings?.accountId,
    apiToken: settings?.apiToken,
    modelPath: settings?.modelPath || DEFAULT_CLEF_MODEL,
    baseUrl: settings?.baseUrl || DEFAULT_BASE_URL,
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
