import { useState } from 'preact/hooks';
import {
  DEFAULT_BASE_URL,
  DEFAULT_CLEF_MODEL,
  DEFAULT_INSTRUCTIONS,
  LOCAL_PROXY_BASE_URL,
  WORKER_PROXY_SNIPPET,
  isLocalHost,
} from '../lib/cloudflare.js';
import {
  DEFAULT_TYPESAFE_BASE_URL,
  DEFAULT_TYPESAFE_MODEL,
  LOCAL_TYPESAFE_PROXY_BASE_URL,
  TYPESAFE_WORKER_PROXY_SNIPPET,
} from '../lib/typesafe.js';
import { hasActiveCredentials } from '../lib/storage.js';

export function SettingsPanel({
  settings,
  onUpdateSettings,
  onClearCredentials,
  isOpen,
  onToggleOpen,
  showCorsGuide,
  onToggleCorsGuide,
  onCopyText,
}) {
  const [showToken, setShowToken] = useState(false);
  const [copiedWorker, setCopiedWorker] = useState(false);

  const isTypeSafe = settings.provider === 'typesafe';
  const hasCredentials = hasActiveCredentials(settings);
  const activeModelLabel = isTypeSafe
    ? settings.typesafeModel.trim() || DEFAULT_TYPESAFE_MODEL
    : (settings.modelPath.trim() || DEFAULT_CLEF_MODEL).split('/').pop();
  const workerSnippet = isTypeSafe ? TYPESAFE_WORKER_PROXY_SNIPPET : WORKER_PROXY_SNIPPET;

  const handleFieldChange = (field) => (e) => {
    onUpdateSettings({
      ...settings,
      [field]: e.currentTarget.value,
    });
  };

  const handleProviderChange = (provider) => {
    if (settings.provider === provider) return;
    setShowToken(false);
    onUpdateSettings({
      ...settings,
      provider,
    });
  };

  const handleCopyWorker = async () => {
    const ok = await onCopyText(workerSnippet, 'Cloudflare Worker proxy code copied');
    if (ok) {
      setCopiedWorker(true);
      setTimeout(() => setCopiedWorker(false), 1800);
    }
  };

  return (
    <section class="card-surface-lavender rounded-2xl border border-indigo-200/70 shadow-xs overflow-hidden">
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        class="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition hover:bg-white/40"
      >
        <div class="flex items-center gap-3.5 min-w-0">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-xs">
            <svg class="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z"
              />
            </svg>
          </span>
          <div class="flex flex-wrap items-center gap-2.5 min-w-0">
            <h2 class="text-base font-bold tracking-tight text-slate-900">
              {isTypeSafe ? 'TypeSafe AI' : 'Cloudflare API'}
            </h2>
            <span class="inline-flex items-center rounded-full bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
              {activeModelLabel}
            </span>
            {hasCredentials ? (
              <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Ready
              </span>
            ) : (
              <span class="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                <span class="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Setup needed
              </span>
            )}
          </div>
        </div>
        <svg
          class={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fill-rule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clip-rule="evenodd"
          />
        </svg>
      </button>

      {isOpen && (
        <div class="border-t border-indigo-200/50 bg-white/75 px-6 py-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <span class="text-xs font-semibold text-slate-700">Decision provider</span>
            <div
              role="group"
              aria-label="Decision provider"
              class="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1"
            >
              <button
                type="button"
                aria-pressed={!isTypeSafe}
                onClick={() => handleProviderChange('cloudflare')}
                class={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  !isTypeSafe
                    ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cloudflare Workers AI (Clef)
              </button>
              <button
                type="button"
                aria-pressed={isTypeSafe}
                onClick={() => handleProviderChange('typesafe')}
                class={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  isTypeSafe
                    ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                TypeSafe AI (Jev)
              </button>
            </div>
          </div>

          {isTypeSafe ? (
            <div class="space-y-1.5">
              <label
                for="ts-api-key"
                class="block text-xs font-semibold text-slate-700"
              >
                TypeSafe AI API Key
              </label>
              <div class="relative">
                <input
                  id="ts-api-key"
                  type={showToken ? 'text' : 'password'}
                  value={settings.typesafeApiKey}
                  onInput={handleFieldChange('typesafeApiKey')}
                  placeholder="TypeSafe AI API key"
                  autocomplete="off"
                  spellcheck={false}
                  class="w-full rounded-xl border border-slate-200 bg-white py-2 pl-3.5 pr-16 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((prev) => !prev)}
                  class="absolute inset-y-1.5 right-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  {showToken ? 'Hide' : 'Show'}
                </button>
              </div>
              <p class="text-xs text-slate-500">
                Uses TypeSafe AI&apos;s <code class="font-mono text-slate-700">{activeModelLabel}</code> model via{' '}
                <a
                  href="https://docs.typesafe.ai/introduction"
                  target="_blank"
                  rel="noreferrer"
                  class="font-medium text-sky-700 underline decoration-sky-300 underline-offset-2 hover:text-sky-900"
                >
                  System One API
                </a>
                .
              </p>
            </div>
          ) : (
            <>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    for="cf-account-id"
                    class="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Account ID
                  </label>
                  <input
                    id="cf-account-id"
                    type="text"
                    value={settings.accountId}
                    onInput={handleFieldChange('accountId')}
                    placeholder="e.g. 8a4f2c1b9e0d..."
                    autocomplete="off"
                    spellcheck={false}
                    class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>

                <div>
                  <label
                    for="cf-api-token"
                    class="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    API Token
                  </label>
                  <div class="relative">
                    <input
                      id="cf-api-token"
                      type={showToken ? 'text' : 'password'}
                      value={settings.apiToken}
                      onInput={handleFieldChange('apiToken')}
                      placeholder="Workers AI token"
                      autocomplete="off"
                      spellcheck={false}
                      class="w-full rounded-xl border border-slate-200 bg-white py-2 pl-3.5 pr-16 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken((prev) => !prev)}
                      class="absolute inset-y-1.5 right-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    >
                      {showToken ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>
              </div>

              {!isLocalHost() && settings.baseUrl.includes('api.cloudflare.com') && (
                <div class="rounded-xl border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
                  Due to browser CORS security requirements, the GitHub-deployed version cannot call{' '}
                  <code class="font-mono">api.cloudflare.com</code> directly. Run the dev server locally (
                  <code class="font-mono">npm run dev</code>) to use the built-in{' '}
                  <code class="font-mono">/cf-api</code> proxy, or set a custom proxy URL in{' '}
                  <button
                    type="button"
                    onClick={onToggleCorsGuide}
                    class="font-semibold underline hover:text-amber-950"
                  >
                    Advanced &amp; CORS
                  </button>
                  .
                </div>
              )}
            </>
          )}

          <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={onToggleCorsGuide}
              class="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800"
            >
              <svg
                class={`h-3.5 w-3.5 transition-transform ${showCorsGuide ? 'rotate-90' : ''}`}
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fill-rule="evenodd"
                  d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
                  clip-rule="evenodd"
                />
              </svg>
              Advanced &amp; CORS
            </button>

            <div class="flex items-center gap-3">
              <span class="text-xs text-slate-500">
                Stored locally in your browser.
              </span>
              {hasCredentials && (
                <button
                  type="button"
                  onClick={onClearCredentials}
                  class="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {showCorsGuide && (
            <div class="rounded-xl border border-slate-200/80 bg-white p-4 space-y-3">
              {isTypeSafe ? (
                <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      for="ts-model"
                      class="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Model
                    </label>
                    <input
                      id="ts-model"
                      type="text"
                      list="ts-jev-models"
                      value={settings.typesafeModel}
                      onInput={handleFieldChange('typesafeModel')}
                      placeholder={DEFAULT_TYPESAFE_MODEL}
                      class="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    />
                    <datalist id="ts-jev-models">
                      <option value="jev-latest" />
                      <option value="jev-preview" />
                      <option value="jev-1.16.0" />
                      <option value="jev-1.14.0" />
                    </datalist>
                  </div>
                  <div>
                    <label
                      for="ts-base-url"
                      class="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Base URL
                    </label>
                    <input
                      id="ts-base-url"
                      type="text"
                      value={settings.typesafeBaseUrl}
                      onInput={handleFieldChange('typesafeBaseUrl')}
                      placeholder={DEFAULT_TYPESAFE_BASE_URL}
                      class="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    />
                  </div>
                </div>
              ) : (
                <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      for="cf-model-path"
                      class="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Model
                    </label>
                    <input
                      id="cf-model-path"
                      type="text"
                      value={settings.modelPath}
                      onInput={handleFieldChange('modelPath')}
                      placeholder={DEFAULT_CLEF_MODEL}
                      class="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    />
                  </div>
                  <div>
                    <label
                      for="cf-base-url"
                      class="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Base URL
                    </label>
                    <input
                      id="cf-base-url"
                      type="text"
                      value={settings.baseUrl}
                      onInput={handleFieldChange('baseUrl')}
                      placeholder={DEFAULT_BASE_URL}
                      class="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  for="cf-instructions"
                  class="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Instructions
                </label>
                <input
                  id="cf-instructions"
                  type="text"
                  value={settings.instructions}
                  onInput={handleFieldChange('instructions')}
                  placeholder={DEFAULT_INSTRUCTIONS}
                  class="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>

              <div class="rounded-xl border border-sky-200/70 bg-sky-50/60 p-3.5 text-xs text-slate-700 space-y-2.5">
                {isTypeSafe ? (
                  <>
                    <p>
                      If browser CORS blocks direct requests to <code class="font-mono text-slate-900">api.typesafe.ai</code>, route them through a proxy:
                    </p>
                    <ul class="list-disc pl-4 space-y-1">
                      <li>
                        <strong>Local dev server:</strong> Run <code class="font-mono text-slate-900">npm install &amp;&amp; npm run dev</code> to proxy through{' '}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              ...settings,
                              typesafeBaseUrl: LOCAL_TYPESAFE_PROXY_BASE_URL,
                            })
                          }
                          class="font-mono font-semibold text-sky-700 underline hover:text-sky-900"
                        >
                          /ts-api
                        </button>{' '}
                        automatically.
                      </li>
                      <li>
                        <strong>Custom proxy:</strong> Deploy the Worker below and paste its URL in Base URL (or reset to{' '}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              ...settings,
                              typesafeBaseUrl: DEFAULT_TYPESAFE_BASE_URL,
                            })
                          }
                          class="font-mono font-semibold text-sky-700 underline hover:text-sky-900"
                        >
                          default
                        </button>
                        ).
                      </li>
                    </ul>
                  </>
                ) : (
                  <>
                    <p>
                      Due to browser CORS security requirements, <code class="font-mono text-slate-900">api.cloudflare.com</code> blocks direct browser requests.
                    </p>
                    <ul class="list-disc pl-4 space-y-1">
                      <li>
                        <strong>GitHub-deployed version:</strong> Run the dev server locally (<code class="font-mono text-slate-900">npm install &amp;&amp; npm run dev</code>) so requests proxy through{' '}
                        <button
                          type="button"
                          onClick={() => onUpdateSettings({ ...settings, baseUrl: LOCAL_PROXY_BASE_URL })}
                          class="font-mono font-semibold text-sky-700 underline hover:text-sky-900"
                        >
                          /cf-api
                        </button>{' '}
                        automatically.
                      </li>
                      <li>
                        <strong>Custom proxy:</strong> Deploy the Worker below and paste its URL in Base URL (or reset to{' '}
                        <button
                          type="button"
                          onClick={() => onUpdateSettings({ ...settings, baseUrl: DEFAULT_BASE_URL })}
                          class="font-mono font-semibold text-sky-700 underline hover:text-sky-900"
                        >
                          default
                        </button>
                        ).
                      </li>
                    </ul>
                  </>
                )}
                <div class="overflow-hidden rounded-xl bg-slate-950 shadow-sm">
                  <div class="flex items-center justify-between border-b border-slate-800 px-3.5 py-2 text-[11px] text-slate-400">
                    <span class="font-mono">worker.js</span>
                    <button
                      type="button"
                      onClick={handleCopyWorker}
                      class="rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
                    >
                      {copiedWorker ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <pre class="overflow-x-auto p-3.5 font-mono text-[11px] leading-relaxed text-slate-100">
                    {workerSnippet}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
