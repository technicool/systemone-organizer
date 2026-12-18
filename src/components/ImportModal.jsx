import { useState } from 'preact/hooks';
import { parseImportedText } from '../lib/formatters.js';

export function ImportModal({ isOpen, onClose, onImport }) {
  const [rawText, setRawText] = useState('');

  if (!isOpen) return null;

  const preview = parseImportedText(rawText);
  const totalTerms = preview.reduce((acc, item) => acc + item.terms.length, 0);

  const handleAction = (mode) => {
    if (preview.length === 0) return;
    onImport(preview, mode);
    setRawText('');
    onClose();
  };

  return (
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div class="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div class="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h3 id="import-modal-title" class="text-sm font-semibold text-slate-900">
            Import Categories &amp; Terms
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            class="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>

        <div class="p-5 space-y-3">
          <p class="text-xs text-slate-600">
            Paste Markdown nested lists (<code class="font-mono">- **Category**</code>), headings (<code class="font-mono">## Category</code>), or inline bold lines (<code class="font-mono">**Category:** term1, term2</code>).
          </p>

          <textarea
            rows={8}
            value={rawText}
            onInput={(e) => setRawText(e.currentTarget.value)}
            placeholder={'- **Frontend**\n  - Preact\n  - Tailwind CSS\n\n**Backend:** PostgreSQL, Redis'}
            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
          />

          <div class="flex items-center justify-between text-xs text-slate-500">
            <span>
              Detected:{' '}
              <strong class="text-slate-800 tabular-nums">{preview.length}</strong>{' '}
              {preview.length === 1 ? 'category' : 'categories'},{' '}
              <strong class="text-slate-800 tabular-nums">{totalTerms}</strong>{' '}
              {totalTerms === 1 ? 'term' : 'terms'}
            </span>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            class="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={preview.length === 0}
            onClick={() => handleAction('merge')}
            class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 transition"
          >
            Merge with Existing
          </button>
          <button
            type="button"
            disabled={preview.length === 0}
            onClick={() => handleAction('replace')}
            class="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 transition"
          >
            Replace All
          </button>
        </div>
      </div>
    </div>
  );
}
