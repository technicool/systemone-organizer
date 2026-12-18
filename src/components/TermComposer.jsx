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
    <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label for="term-input" class="block text-sm font-semibold text-slate-900">
            Add Terms to Sort
          </label>
          <p class="text-xs text-slate-500">
            Enter one term per line. Each term is classified into the best matching category using the Clef decision model.
          </p>
        </div>
        <span class="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 tabular-nums">
          {parsedTerms.length} {parsedTerms.length === 1 ? 'term' : 'terms'} ready
        </span>
      </div>

      <textarea
        id="term-input"
        rows={4}
        value={inputText}
        onInput={(e) => onInputTextChange(e.currentTarget.value)}
        onKeyDown={handleKeyDown}
        disabled={isSorting}
        placeholder={'Kubernetes\nSvelte\nSQLite\nWebAssembly'}
        class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50 disabled:text-slate-500"
      />

      <div class="flex flex-wrap items-center justify-between gap-3">
        <span class="text-xs text-slate-400">
          Tip: Press <kbd class="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">⌘</kbd> / <kbd class="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">Ctrl</kbd> + <kbd class="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">Enter</kbd> to add &amp; sort
        </span>

        <button
          type="button"
          onClick={onSubmit}
          disabled={isSorting || parsedTerms.length === 0 || categoryCount === 0}
          class="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/20 disabled:cursor-not-allowed disabled:bg-slate-300"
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
              <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
              </svg>
              <span>Add &amp; Sort</span>
            </>
          )}
        </button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          class="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex flex-wrap items-center justify-between gap-2"
        >
          <span>{errorMessage}</span>
          {isCorsError && (
            <button
              type="button"
              onClick={onOpenCorsSettings}
              class="rounded-md bg-rose-100 px-2.5 py-1 font-semibold text-rose-900 hover:bg-rose-200 transition"
            >
              Open CORS Proxy Helper
            </button>
          )}
        </div>
      )}

      {recentResults.length > 0 && (
        <div class="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
          <p class="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Recent Sort Results
          </p>
          <ul class="space-y-1 text-xs">
            {recentResults.map((item, idx) => (
              <li key={`${item.term}-${idx}`} class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="font-medium text-slate-800 truncate">{item.term}</span>
                  <span class="text-slate-400">→</span>
                  {item.status === 'added' && (
                    <span class="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                      {item.categoryName}
                      {typeof item.confidence === 'number' && (
                        <span class="text-emerald-600/80 tabular-nums">
                          ({Math.round(item.confidence * 100)}%)
                        </span>
                      )}
                    </span>
                  )}
                  {item.status === 'duplicate' && (
                    <span class="inline-flex items-center rounded bg-slate-200/70 px-2 py-0.5 font-medium text-slate-600">
                      Already in {item.categoryName}
                    </span>
                  )}
                  {item.status === 'unmatched' && (
                    <span class="inline-flex items-center rounded bg-amber-50 px-2 py-0.5 font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
                      Unmatched{item.rawChoice ? ` (${item.rawChoice})` : ''}
                    </span>
                  )}
                  {item.status === 'error' && (
                    <span class="inline-flex items-center rounded bg-rose-50 px-2 py-0.5 font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20">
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
