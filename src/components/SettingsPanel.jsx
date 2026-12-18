import { useState } from 'preact/hooks';
import {
  DEFAULT_BASE_URL,
  DEFAULT_CLEF_MODEL,
  DEFAULT_INSTRUCTIONS,
  WORKER_PROXY_SNIPPET,
} from '../lib/cloudflare.js';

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

  const hasCredentials =
    Boolean(settings.accountId.trim()) && Boolean(settings.apiToken.trim());

  const handleFieldChange = (field) => (e) => {
    onUpdateSettings({
      ...settings,
      [field]: e.currentTarget.value,
    });
  };

  const handleCopyWorker = async () => {
    const ok = await onCopyText(WORKER_PROXY_SNIPPET, 'Cloudflare Worker proxy code copied');
    if (ok) {
      setCopiedWorker(true);
      setTimeout(() => setCopiedWorker(false), 1800);
    }
  };

  return (
    <section class="rounded-xl border border-slate-200 bg-white shadow-xs">
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        class="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition hover:bg-slate-50/80 rounded-xl"
      >
        <div class="flex items-center gap-3 min-w-0">
          <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </span>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-sm font-semibold text-slate-900">Cloudflare API Settings</h2>
              {hasCredentials ? (
                <span class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                  <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  API Ready
                </span>
              ) : (
                <span class="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
                  <span class="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  API Keys Required
                </span>
              )}
            </div>
            <p class="truncate text-xs text-slate-500">
              Decision model: <code class="font-mono text-slate-700">{settings.modelPath || DEFAULT_CLEF_MODEL}</code>
            </p>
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
        <div class="border-t border-slate-100 px-5 py-4 space-y-4">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                for="cf-account-id"
                class="block text-xs font-medium text-slate-700 mb-1"
              >
                Cloudflare Account ID
              </label>
              <input
                id="cf-account-id"
                type="text"
                value={settings.accountId}
                onInput={handleFieldChange('accountId')}
                placeholder="e.g. 8a4f2c1b9e0d..."
                autocomplete="off"
                spellcheck={false}
                class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label
                for="cf-api-token"
                class="block text-xs font-medium text-slate-700 mb-1"
              >
                Cloudflare API Token
              </label>
              <div class="relative">
                <input
                  id="cf-api-token"
                  type={showToken ? 'text' : 'password'}
                  value={settings.apiToken}
                  onInput={handleFieldChange('apiToken')}
                  placeholder="Workers AI Read/Run token"
                  autocomplete="off"
                  spellcheck={false}
                  class="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-16 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((prev) => !prev)}
                  class="absolute inset-y-1 right-1 rounded-md px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  {showToken ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={onToggleCorsGuide}
              class="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 hover:text-sky-800"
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
              Advanced &amp; CORS Proxy
            </button>

            <div class="flex items-center gap-3">
              <span class="text-xs text-slate-500">
                Saved only in your browser&apos;s <code class="font-mono">localStorage</code>; sent only to your configured Cloudflare endpoint.
              </span>
              {hasCredentials && (
                <button
                  type="button"
                  onClick={onClearCredentials}
                  class="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition"
                >
                  Clear Credentials
                </button>
              )}
            </div>
          </div>

          {showCorsGuide && (
            <div class="rounded-lg border border-slate-200 bg-slate-50/80 p-4 space-y-3">
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    for="cf-model-path"
                    class="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Decision Model
                  </label>
                  <input
                    id="cf-model-path"
                    type="text"
                    value={settings.modelPath}
                    onInput={handleFieldChange('modelPath')}
                    placeholder={DEFAULT_CLEF_MODEL}
                    class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>
                <div>
                  <label
                    for="cf-base-url"
                    class="block text-xs font-medium text-slate-700 mb-1"
                  >
                    API Base URL / CORS Proxy
                  </label>
                  <input
                    id="cf-base-url"
                    type="text"
                    value={settings.baseUrl}
                    onInput={handleFieldChange('baseUrl')}
                    placeholder={DEFAULT_BASE_URL}
                    class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>
              </div>

              <div>
                <label
                  for="cf-instructions"
                  class="block text-xs font-medium text-slate-700 mb-1"
                >
                  Sorting Prompt Instructions
                </label>
                <input
                  id="cf-instructions"
                  type="text"
                  value={settings.instructions}
                  onInput={handleFieldChange('instructions')}
                  placeholder={DEFAULT_INSTRUCTIONS}
                  class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>

              <div class="rounded-md border border-sky-200/80 bg-sky-50/70 p-3 text-xs text-slate-700 space-y-2">
                <p>
                  <strong>Browser CORS note:</strong> <code class="font-mono">api.cloudflare.com</code> does not return{' '}
                  <code class="font-mono">Access-Control-Allow-Origin</code> headers to browser origins. When developing locally with{' '}
                  <code class="font-mono">npm run dev</code>, set Base URL to{' '}
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, baseUrl: '/cf-api' })}
                    class="font-mono font-semibold text-sky-700 underline hover:text-sky-900"
                  >
                    /cf-api
                  </button>
                  . On GitHub Pages, deploy this tiny Cloudflare Worker proxy and paste its{' '}
                  <code class="font-mono">workers.dev</code> URL above (or reset to{' '}
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, baseUrl: DEFAULT_BASE_URL })}
                    class="font-mono font-semibold text-sky-700 underline hover:text-sky-900"
                  >
                    default
                  </button>
                  ):
                </p>
                <div class="relative">
                  <pre class="overflow-x-auto rounded-md bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
                    {WORKER_PROXY_SNIPPET}
                  </pre>
                  <button
                    type="button"
                    onClick={handleCopyWorker}
                    class="absolute right-2 top-2 rounded bg-slate-700/90 px-2 py-1 text-[11px] font-medium text-white hover:bg-slate-600 transition"
                  >
                    {copiedWorker ? 'Copied!' : 'Copy Worker'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
