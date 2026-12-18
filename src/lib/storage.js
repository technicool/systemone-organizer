import {
  DEFAULT_BASE_URL,
  DEFAULT_CLEF_MODEL,
  DEFAULT_INSTRUCTIONS,
  LOCAL_PROXY_BASE_URL,
  isLocalHost,
} from './cloudflare.js';

const CATEGORIES_KEY = 'systemone_categories_v1';
const SETTINGS_KEY = 'systemone_settings_v1';

export function createCategoryId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `cat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const DEFAULT_CATEGORIES = [
  {
    id: 'cat-languages',
    name: 'Languages',
    terms: ['TypeScript', 'Python', 'Rust', 'Go'],
  },
  {
    id: 'cat-frontend',
    name: 'Frontend',
    terms: ['Preact', 'Tailwind CSS', 'Vite', 'HTML5'],
  },
  {
    id: 'cat-backend',
    name: 'Backend & Data',
    terms: ['PostgreSQL', 'Redis', 'GraphQL', 'Node.js'],
  },
  {
    id: 'cat-cloud',
    name: 'Cloud & DevOps',
    terms: ['Cloudflare Workers', 'Docker', 'GitHub Actions', 'Terraform'],
  },
];

export function cloneDefaultCategories() {
  return DEFAULT_CATEGORIES.map((c) => ({
    id: c.id,
    name: c.name,
    terms: [...c.terms],
  }));
}

export function getDefaultSettings() {
  return {
    accountId: '',
    apiToken: '',
    modelPath: DEFAULT_CLEF_MODEL,
    instructions: DEFAULT_INSTRUCTIONS,
    baseUrl: isLocalHost() ? LOCAL_PROXY_BASE_URL : DEFAULT_BASE_URL,
  };
}

export function loadCategories() {
  try {
    const raw = localStorage.getItem(CATEGORIES_KEY);
    if (!raw) return cloneDefaultCategories();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return cloneDefaultCategories();
    return parsed.map((c) => ({
      id: String(c.id || createCategoryId()),
      name: String(c.name ?? '').trim() || 'Untitled',
      terms: Array.isArray(c.terms)
        ? c.terms.map((t) => String(t).trim()).filter(Boolean)
        : [],
    }));
  } catch {
    return cloneDefaultCategories();
  }
}

export function saveCategories(categories) {
  try {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSettings() {
  const defaults = getDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      accountId: typeof parsed.accountId === 'string' ? parsed.accountId : defaults.accountId,
      apiToken: typeof parsed.apiToken === 'string' ? parsed.apiToken : defaults.apiToken,
      modelPath:
        typeof parsed.modelPath === 'string' && parsed.modelPath.trim()
          ? parsed.modelPath
          : defaults.modelPath,
      instructions:
        typeof parsed.instructions === 'string' && parsed.instructions.trim()
          ? parsed.instructions
          : defaults.instructions,
      baseUrl:
        typeof parsed.baseUrl === 'string' && parsed.baseUrl.trim()
          ? isLocalHost() && parsed.baseUrl.trim() === DEFAULT_BASE_URL
            ? LOCAL_PROXY_BASE_URL
            : parsed.baseUrl
          : defaults.baseUrl,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCredentials(currentSettings) {
  const next = {
    ...currentSettings,
    accountId: '',
    apiToken: '',
  };
  saveSettings(next);
  return next;
}
