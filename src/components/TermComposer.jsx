import { parseTermLines } from '../lib/formatters.js';

export function TermComposer({
  inputText,
  onInputTextChange,
  onSubmit,
  isSorting,
  progress,
  recentResults,
  errorMessage,
  isCorsError,
  onOpenCorsSettings,
  categoryCount,
}) {
  const parsedTerms = parseTermLines(inputText);

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isSorting && parsedTerms.length > 0 && categoryCount > 0) {
        onSubmit();
      }
    }
  };

  return (
    <section class="card-surface-sky rounded-2xl border border-sky-200/70 p-6 shadow-xs space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <label for="term-input" class="text-base font-bold tracking-tight text-slate-900">
          Sort terms
        </label>
        {parsedTerms.length > 0 && (
          <span class="inline-flex items-center rounded-full bg-white/90 px-3 py-0.5 text-xs font-semibold text-sky-800 ring-1 ring-inset ring-sky-200 tabular-nums">
            {parsedTerms.length} ready
          </span>
        )}
      </div>

      <textarea
        id="term-input"
        rows={4}
        value={inputText}
        onInput={(e) => onInputTextChange(e.currentTarget.value)}
        onKeyDown={handleKeyDown}
        disabled={isSorting}
        placeholder={'One term per line:\nKubernetes\nSvelte\nSQLite'}
        class="w-full rounded-xl border border-sky-200/80 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50 disabled:text-slate-500"
      />

      <div class="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={onSubmit}
          disabled={isSorting || parsedTerms.length === 0 || categoryCount === 0}
          class="inline-flex items-center gap-2 rounded-full bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-500/30 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isSorting ? (
            <>
              <svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle
                  class="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  stroke-width="3"
                />
                <path
                  class="opacity-90"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
                />
              </svg>
              <span>
                Sorting {progress.current} / {progress.total}
                {progress.term ? `: "${progress.term}"` : '...'}
              </span>
            </>
          ) : (
            <>
              <span>Add &amp; sort</span>
              <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fill-rule="evenodd"
                  d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
                  clip-rule="evenodd"
                />
              </svg>
            </>
          )}
        </button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex flex-wrap items-center justify-between gap-2"
        >
          <span>{errorMessage}</span>
          {isCorsError && (
            <button
              type="button"
              onClick={onOpenCorsSettings}
              class="rounded-full bg-rose-100 px-3 py-1 font-semibold text-rose-900 hover:bg-rose-200 transition"
            >
              Open CORS Proxy
            </button>
          )}
        </div>
      )}

      {recentResults.length > 0 && (
        <div class="rounded-xl border border-sky-200/60 bg-white/85 px-4 py-3">
          <ul class="space-y-1.5 text-xs">
            {recentResults.map((item, idx) => (
              <li key={`${item.term}-${idx}`} class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="font-medium text-slate-800 truncate">{item.term}</span>
                  <span class="text-slate-400">→</span>
                  {item.status === 'added' && (
                    <span class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                      {item.categoryName}
                      {typeof item.confidence === 'number' && (
                        <span class="text-emerald-600/80 tabular-nums">
                          {Math.round(item.confidence * 100)}%
                        </span>
                      )}
                    </span>
                  )}
                  {item.status === 'duplicate' && (
                    <span class="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600">
                      Already in {item.categoryName}
                    </span>
                  )}
                  {item.status === 'unmatched' && (
                    <span class="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
                      Unmatched{item.rawChoice ? ` (${item.rawChoice})` : ''}
                    </span>
                  )}
                  {item.status === 'error' && (
                    <span class="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20">
                      Failed: {item.error}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
