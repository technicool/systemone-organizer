import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_CLEF_MODEL,
  buildCriteria,
  pickCategoryForTerm,
} from '../src/lib/cloudflare.js';
import {
  DEFAULT_TYPESAFE_MODEL,
  pickCategoryWithTypeSafe,
} from '../src/lib/typesafe.js';
import {
  formatCategoriesCsv,
  formatMarkdownHeadings,
  formatMarkdownNestedList,
  formatTermsCsv,
  parseImportedText,
  parseTermLines,
} from '../src/lib/formatters.js';

test('buildCriteria maps non-empty and empty categories accurately', () => {
  const categories = [
    { id: 'c1', name: 'Frontend', terms: ['Preact', 'Tailwind CSS'] },
    { id: 'c2', name: 'Empty Category', terms: [] },
  ];

  const { criteria, idByName } = buildCriteria(categories);

  assert.deepEqual(criteria, {
    Frontend: 'Preact, Tailwind CSS',
    'Empty Category': 'Empty Category',
  });
  assert.equal(idByName.get('Frontend'), 'c1');
  assert.equal(idByName.get('Empty Category'), 'c2');
});

test('pickCategoryForTerm sends expected Cloudflare Clef request and resolves exact match', async () => {
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({
        success: true,
        result: {
          answers: {
            section: {
              choice: 'Backend & Data',
              confidence: 0.94,
            },
          },
        },
      }),
    };
  };

  const categories = [
    { id: 'c1', name: 'Frontend', terms: ['Preact', 'Vite'] },
    { id: 'c2', name: 'Backend & Data', terms: ['PostgreSQL', 'Redis'] },
  ];

  const decision = await pickCategoryForTerm({
    term: 'SQLite',
    categories,
    settings: {
      accountId: 'acc-123',
      apiToken: 'tok-secret',
      modelPath: DEFAULT_CLEF_MODEL,
      instructions: 'Pick the best group',
    },
    fetchImpl: mockFetch,
  });

  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    'https://api.cloudflare.com/client/v4/accounts/acc-123/ai/run/@cf/cloudflare/clef-flash',
  );
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer tok-secret');

  const body = JSON.parse(calls[0].init.body);
  assert.deepEqual(body, {
    model: 'clef-flash',
    state: 'SQLite',
    questions: {
      section: {
        type: 'choice',
        instructions: 'Pick the best group',
        criteria: {
          Frontend: 'Preact, Vite',
          'Backend & Data': 'PostgreSQL, Redis',
        },
      },
    },
  });

  assert.deepEqual(decision, {
    categoryId: 'c2',
    categoryName: 'Backend & Data',
    rawChoice: 'Backend & Data',
    confidence: 0.94,
  });
});

test('pickCategoryForTerm matches case-insensitively when casing differs', async () => {
  const mockFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      success: true,
      result: {
        answers: {
          section: { choice: '  frontend ' },
        },
      },
    }),
  });

  const decision = await pickCategoryForTerm({
    term: 'CSS Grid',
    categories: [{ id: 'c1', name: 'Frontend', terms: ['Preact'] }],
    settings: { accountId: 'acc', apiToken: 'tok' },
    fetchImpl: mockFetch,
  });

  assert.equal(decision.categoryId, 'c1');
  assert.equal(decision.categoryName, 'Frontend');
});

test('pickCategoryForTerm formats Cloudflare API errors', async () => {
  const mockFetch = async () => ({
    ok: false,
    status: 401,
    statusText: 'Unauthorized',
    json: async () => ({
      success: false,
      errors: [{ message: 'Invalid API token' }],
    }),
  });

  await assert.rejects(
    () =>
      pickCategoryForTerm({
        term: 'Docker',
        categories: [{ id: 'c1', name: 'Cloud', terms: ['AWS'] }],
        settings: { accountId: 'acc', apiToken: 'bad' },
        fetchImpl: mockFetch,
      }),
    /Cloudflare AI request failed \(401\): Invalid API token/,
  );
});

test('pickCategoryForTerm flags likely CORS TypeError on direct api.cloudflare.com call', async () => {
  const mockFetch = async () => {
    throw new TypeError('Failed to fetch');
  };

  await assert.rejects(
    () =>
      pickCategoryForTerm({
        term: 'Docker',
        categories: [{ id: 'c1', name: 'Cloud', terms: ['AWS'] }],
        settings: { accountId: 'acc', apiToken: 'tok' },
        fetchImpl: mockFetch,
      }),
    (err) => {
      assert.equal(err.isCorsLikely, true);
      assert.match(err.message, /CORS/);
      return true;
    },
  );
});

test('pickCategoryWithTypeSafe sends expected System One Jev request and resolves choice', async () => {
  const calls = [];
  const mockFetch = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({
        model: 'jev-1.14.0',
        answers: {
          section: {
            type: 'choice',
            choice: 'Backend & Data',
            confidence: 0.91,
            probabilities: {
              Frontend: 0.04,
              'Backend & Data': 0.96,
            },
          },
        },
      }),
    };
  };

  const categories = [
    { id: 'c1', name: 'Frontend', terms: ['Preact', 'Vite'] },
    { id: 'c2', name: 'Backend & Data', terms: ['PostgreSQL', 'Redis'] },
  ];

  const decision = await pickCategoryWithTypeSafe({
    term: 'SQLite',
    categories,
    settings: {
      provider: 'typesafe',
      typesafeApiKey: 'ts-secret-key',
      typesafeModel: DEFAULT_TYPESAFE_MODEL,
      instructions: 'Pick the best group',
    },
    fetchImpl: mockFetch,
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.typesafe.ai/v1/systemone');
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer ts-secret-key');

  const body = JSON.parse(calls[0].init.body);
  assert.deepEqual(body, {
    model: 'jev-latest',
    state: 'SQLite',
    questions: {
      section: {
        type: 'choice',
        instructions: 'Pick the best group',
        criteria: {
          Frontend: 'Preact, Vite',
          'Backend & Data': 'PostgreSQL, Redis',
        },
      },
    },
  });

  assert.deepEqual(decision, {
    categoryId: 'c2',
    categoryName: 'Backend & Data',
    rawChoice: 'Backend & Data',
    confidence: 0.91,
  });
});

test('pickCategoryWithTypeSafe formats TypeSafe API errors', async () => {
  const mockFetch = async () => ({
    ok: false,
    status: 401,
    statusText: 'Unauthorized',
    json: async () => ({
      detail: 'Invalid API key',
    }),
  });

  await assert.rejects(
    () =>
      pickCategoryWithTypeSafe({
        term: 'Docker',
        categories: [{ id: 'c1', name: 'Cloud', terms: ['AWS'] }],
        settings: { provider: 'typesafe', typesafeApiKey: 'bad' },
        fetchImpl: mockFetch,
      }),
    /TypeSafe AI request failed \(401\): Invalid API key/,
  );
});

test('pickCategoryWithTypeSafe flags likely CORS TypeError on direct api.typesafe.ai call', async () => {
  const mockFetch = async () => {
    throw new TypeError('Failed to fetch');
  };

  await assert.rejects(
    () =>
      pickCategoryWithTypeSafe({
        term: 'Docker',
        categories: [{ id: 'c1', name: 'Cloud', terms: ['AWS'] }],
        settings: { provider: 'typesafe', typesafeApiKey: 'ts-key' },
        fetchImpl: mockFetch,
      }),
    (err) => {
      assert.equal(err.isCorsLikely, true);
      assert.match(err.message, /CORS/);
      return true;
    },
  );
});

test('parseTermLines strips bullets, blank lines, whitespace, and deduplicates', () => {
  const parsed = parseTermLines(`
    - Kubernetes
    * Docker
    
    kubernetes
    Preact  
  `);
  assert.deepEqual(parsed, ['Kubernetes', 'Docker', 'Preact']);
});

test('formatters output comma-separated and Markdown nested/heading formats', () => {
  const categories = [
    { name: 'Frontend', terms: ['Preact', 'Vite'] },
    { name: 'Data', terms: ['PostgreSQL'] },
  ];

  assert.equal(formatTermsCsv(categories[0].terms), 'Preact, Vite');
  assert.equal(
    formatMarkdownNestedList(categories),
    '- **Frontend**\n  - Preact\n  - Vite\n- **Data**\n  - PostgreSQL',
  );
  assert.equal(
    formatMarkdownHeadings(categories),
    '## Frontend\n- Preact\n- Vite\n\n## Data\n- PostgreSQL',
  );
  assert.equal(
    formatCategoriesCsv([
      { name: 'Frontend', terms: ['Preact', 'Vite'] },
      { name: 'Data, "SQL"', terms: ['PostgreSQL'] },
      { name: 'Empty', terms: [] },
    ]),
    'Category,Terms,Count\nFrontend,"Preact, Vite",2\n"Data, ""SQL""",PostgreSQL,1\nEmpty,,0',
  );
});

test('parseImportedText parses inline bold, Markdown headings, and nested lists', () => {
  const input = `
**Languages:** TypeScript, Python, TypeScript

## Frontend
- Preact
- Tailwind CSS

- **Cloud & DevOps**
  - Docker
  - Terraform
`;

  assert.deepEqual(parseImportedText(input), [
    { name: 'Languages', terms: ['TypeScript', 'Python'] },
    { name: 'Frontend', terms: ['Preact', 'Tailwind CSS'] },
    { name: 'Cloud & DevOps', terms: ['Docker', 'Terraform'] },
  ]);
});
