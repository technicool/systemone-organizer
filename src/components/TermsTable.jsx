import { useState } from 'preact/hooks';
import {
  formatMarkdownHeadings,
  formatMarkdownNestedList,
  formatTermsCsv,
} from '../lib/formatters.js';

export function TermsTable({
  categories,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
  onAddManualTerm,
  onRemoveTerm,
  onMoveTerm,
  onOpenImport,
  onResetSample,
  onClearAll,
  onCopyText,
}) {
  const [filterText, setFilterText] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryTerms, setNewCategoryTerms] = useState('');
  const [markdownFormat, setMarkdownFormat] = useState('nested');
  const [copiedRowId, setCopiedRowId] = useState(null);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const [copiedAllCsv, setCopiedAllCsv] = useState(false);

  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editingCategoryName, setEditingCategoryName] = useState('');

  const [addingTermCategoryId, setAddingTermCategoryId] = useState(null);
  const [manualTermInput, setManualTermInput] = useState('');

  const [movingTerm, setMovingTerm] = useState(null); // { categoryId, term }

  const normalizedFilter = filterText.trim().toLowerCase();
  const visibleCategories = normalizedFilter
    ? categories.filter(
        (cat) =>
          cat.name.toLowerCase().includes(normalizedFilter) ||
          cat.terms.some((t) => t.toLowerCase().includes(normalizedFilter)),
      )
    : categories;

  const totalTerms = categories.reduce((acc, cat) => acc + cat.terms.length, 0);

  const handleCreateCategory = (e) => {
    e.preventDefault();
    const cleanName = newCategoryName.trim();
    if (!cleanName) return;
    const initialTerms = newCategoryTerms
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    onAddCategory(cleanName, initialTerms);
    setNewCategoryName('');
    setNewCategoryTerms('');
    setShowNewCategory(false);
  };

  const startRename = (cat) => {
    setEditingCategoryId(cat.id);
    setEditingCategoryName(cat.name);
  };

  const commitRename = (catId) => {
    const clean = editingCategoryName.trim();
    if (clean) {
      onRenameCategory(catId, clean);
    }
    setEditingCategoryId(null);
    setEditingCategoryName('');
  };

  const handleCopyRow = async (cat) => {
    const csv = formatTermsCsv(cat.terms);
    const ok = await onCopyText(csv, `Copied ${cat.terms.length} terms from ${cat.name}`);
    if (ok) {
      setCopiedRowId(cat.id);
      setTimeout(() => setCopiedRowId((prev) => (prev === cat.id ? null : prev)), 1500);
    }
  };

  const handleCopyMarkdown = async () => {
    const md =
      markdownFormat === 'headings'
        ? formatMarkdownHeadings(categories)
        : formatMarkdownNestedList(categories);
    const ok = await onCopyText(md, 'Copied all categories & terms as Markdown');
    if (ok) {
      setCopiedMarkdown(true);
      setTimeout(() => setCopiedMarkdown(false), 1800);
    }
  };

  const handleCopyAllCsv = async () => {
    const allTerms = categories.flatMap((c) => c.terms);
    const ok = await onCopyText(formatTermsCsv(allTerms), `Copied all ${allTerms.length} terms (comma-separated)`);
    if (ok) {
      setCopiedAllCsv(true);
      setTimeout(() => setCopiedAllCsv(false), 1800);
    }
  };

  const handleManualTermSubmit = (e, catId) => {
    e.preventDefault();
    const clean = manualTermInput.trim();
    if (!clean) return;
    onAddManualTerm(catId, clean);
    setManualTermInput('');
    setAddingTermCategoryId(null);
  };

  return (
    <section class="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
      {/* Toolbar */}
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/60 px-5 py-3.5">
        <div class="flex flex-wrap items-center gap-2">
          <div class="relative">
            <svg
              class="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-slate-400"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fill-rule="evenodd"
                d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
                clip-rule="evenodd"
              />
            </svg>
            <input
              type="search"
              value={filterText}
              onInput={(e) => setFilterText(e.currentTarget.value)}
              placeholder="Filter categories or terms..."
              aria-label="Filter categories or terms"
              class="w-52 rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowNewCategory((prev) => !prev)}
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
            </svg>
            Add Category
          </button>

          <button
            type="button"
            onClick={onOpenImport}
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Import
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex rounded-lg shadow-xs">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              disabled={categories.length === 0}
              class="inline-flex items-center gap-1.5 rounded-l-lg border border-sky-600 bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-300 transition"
            >
              <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.379a3 3 0 00-.879-2.121L10.5 5.379A3 3 0 008.379 4.5H7v-1z" />
                <path d="M4.5 6A1.5 1.5 0 003 7.5v9A1.5 1.5 0 004.5 18h7a1.5 1.5 0 001.5-1.5v-5.879a1.5 1.5 0 00-.44-1.06L9.44 6.439A1.5 1.5 0 008.378 6H4.5z" />
              </svg>
              <span>{copiedMarkdown ? 'Copied Markdown!' : 'Copy Markdown'}</span>
            </button>
            <select
              aria-label="Markdown export format"
              value={markdownFormat}
              onChange={(e) => setMarkdownFormat(e.currentTarget.value)}
              class="rounded-r-lg border border-l-0 border-sky-700 bg-sky-700 px-2 py-1.5 text-xs font-medium text-white focus:outline-none"
            >
              <option value="nested">Nested list</option>
              <option value="headings">Headings</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleCopyAllCsv}
            disabled={totalTerms === 0}
            class="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 transition"
          >
            {copiedAllCsv ? 'Copied CSV!' : 'Copy All (CSV)'}
          </button>

          <button
            type="button"
            onClick={onResetSample}
            class="rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-200/60 hover:text-slate-800 transition"
            title="Restore starter sample categories"
          >
            Reset sample
          </button>

          {categories.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              class="rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-700 transition"
              title="Clear all categories"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Inline Add Category Form */}
      {showNewCategory && (
        <form
          onSubmit={handleCreateCategory}
          class="flex flex-wrap items-end gap-3 border-b border-slate-200 bg-sky-50/50 px-5 py-3"
        >
          <div class="flex-1 min-w-[180px]">
            <label for="new-cat-name" class="block text-xs font-medium text-slate-700 mb-1">
              Category Name
            </label>
            <input
              id="new-cat-name"
              type="text"
              required
              value={newCategoryName}
              onInput={(e) => setNewCategoryName(e.currentTarget.value)}
              placeholder="e.g. Security & Auth"
              class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>
          <div class="flex-[2] min-w-[220px]">
            <label for="new-cat-terms" class="block text-xs font-medium text-slate-700 mb-1">
              Seed Terms (optional, comma-separated)
            </label>
            <input
              id="new-cat-terms"
              type="text"
              value={newCategoryTerms}
              onInput={(e) => setNewCategoryTerms(e.currentTarget.value)}
              placeholder="e.g. OAuth2, JWT, Passkeys"
              class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>
          <div class="flex items-center gap-2">
            <button
              type="submit"
              class="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setShowNewCategory(false)}
              class="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* 3-Column Table */}
      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-left text-sm">
          <thead>
            <tr class="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th scope="col" class="w-56 px-5 py-3">
                Category
              </th>
              <th scope="col" class="px-5 py-3">
                Terms
              </th>
              <th scope="col" class="w-24 px-5 py-3 text-right">
                Count
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            {visibleCategories.length === 0 ? (
              <tr>
                <td colSpan={3} class="px-5 py-10 text-center text-sm text-slate-500">
                  {categories.length === 0
                    ? 'No categories yet. Click "Add Category" or "Import" to start organizing terms.'
                    : 'No categories or terms match your filter.'}
                </td>
              </tr>
            ) : (
              visibleCategories.map((cat) => {
                const isEditing = editingCategoryId === cat.id;
                const isAddingTerm = addingTermCategoryId === cat.id;
                const isCopied = copiedRowId === cat.id;

                return (
                  <tr
                    key={cat.id}
                    class="group align-top transition hover:bg-slate-50/70"
                  >
                    {/* Column 1: Category */}
                    <td class="px-5 py-3.5 font-medium text-slate-900">
                      <div class="flex items-start justify-between gap-2">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editingCategoryName}
                            onInput={(e) => setEditingCategoryName(e.currentTarget.value)}
                            onBlur={() => commitRename(cat.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                commitRename(cat.id);
                              } else if (e.key === 'Escape') {
                                setEditingCategoryId(null);
                              }
                            }}
                            autoFocus
                            class="w-full rounded border border-sky-500 bg-white px-2 py-0.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => startRename(cat)}
                            title="Click to rename category"
                            class="text-left font-semibold text-slate-900 hover:text-sky-700 transition"
                          >
                            {cat.name}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onDeleteCategory(cat.id)}
                          aria-label={`Delete category ${cat.name}`}
                          title={`Delete ${cat.name}`}
                          class="opacity-0 group-hover:opacity-100 focus:opacity-100 shrink-0 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                        >
                          <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                            <path
                              fill-rule="evenodd"
                              d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.807a2.75 2.75 0 002.742-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4zM8.58 7.72a.75.75 0 00-1.5.06l.3 7.5a.75.75 0 101.5-.06l-.3-7.5zm4.34.06a.75.75 0 10-1.5-.06l-.3 7.5a.75.75 0 101.5.06l.3-7.5z"
                              clip-rule="evenodd"
                            />
                          </svg>
                        </button>
                      </div>
                    </td>

                    {/* Column 2: Terms (comma-separated selectable text + row copy + term actions) */}
                    <td class="px-5 py-3.5 text-slate-700">
                      <div class="flex items-start justify-between gap-3">
                        <div class="flex-1 leading-relaxed">
                          {cat.terms.length === 0 ? (
                            <span class="italic text-slate-400">No terms yet</span>
                          ) : (
                            cat.terms.map((term, idx) => {
                              const isMoving =
                                movingTerm &&
                                movingTerm.categoryId === cat.id &&
                                movingTerm.term === term;
                              return (
                                <span key={`${term}-${idx}`} class="inline">
                                  <span class="group/term relative inline-flex items-center rounded px-0.5 hover:bg-sky-50">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setMovingTerm(
                                          isMoving ? null : { categoryId: cat.id, term },
                                        )
                                      }
                                      title="Click to move term to another category"
                                      class="text-left hover:text-sky-700 transition"
                                    >
                                      {term}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onRemoveTerm(cat.id, term)}
                                      aria-label={`Remove ${term}`}
                                      title={`Remove ${term}`}
                                      class="ml-0.5 hidden group-hover/term:inline-flex focus:inline-flex items-center justify-center rounded text-slate-400 hover:text-rose-600 p-0.5"
                                    >
                                      <svg class="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                                        <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                                      </svg>
                                    </button>
                                    {isMoving && categories.length > 1 && (
                                      <select
                                        aria-label={`Move ${term} to category`}
                                        value={cat.id}
                                        onChange={(e) => {
                                          const targetId = e.currentTarget.value;
                                          if (targetId && targetId !== cat.id) {
                                            onMoveTerm(cat.id, targetId, term);
                                          }
                                          setMovingTerm(null);
                                        }}
                                        onBlur={() => setMovingTerm(null)}
                                        autoFocus
                                        class="ml-1 rounded border border-sky-400 bg-white px-1.5 py-0.5 text-xs text-slate-800 shadow-sm focus:outline-none"
                                      >
                                        {categories.map((optionCat) => (
                                          <option key={optionCat.id} value={optionCat.id}>
                                            {optionCat.name}
                                          </option>
                                        ))}
                                      </select>
                                    )}
                                  </span>
                                  {idx < cat.terms.length - 1 ? ', ' : ''}
                                </span>
                              );
                            })
                          )}

                          {isAddingTerm && (
                            <form
                              onSubmit={(e) => handleManualTermSubmit(e, cat.id)}
                              class="mt-2 inline-flex items-center gap-1.5"
                            >
                              <input
                                type="text"
                                value={manualTermInput}
                                onInput={(e) => setManualTermInput(e.currentTarget.value)}
                                placeholder="Add term..."
                                autoFocus
                                class="w-40 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
                              />
                              <button
                                type="submit"
                                class="rounded bg-slate-900 px-2 py-1 text-xs font-medium text-white hover:bg-slate-800"
                              >
                                Add
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setAddingTermCategoryId(null);
                                  setManualTermInput('');
                                }}
                                class="rounded px-1.5 py-1 text-xs text-slate-500 hover:bg-slate-100"
                              >
                                Cancel
                              </button>
                            </form>
                          )}
                        </div>

                        <div class="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setAddingTermCategoryId(isAddingTerm ? null : cat.id);
                              setManualTermInput('');
                            }}
                            aria-label={`Add manual term to ${cat.name}`}
                            title="Add term directly"
                            class="rounded-md border border-transparent px-1.5 py-1 text-xs text-slate-400 hover:border-slate-200 hover:bg-white hover:text-slate-700 transition"
                          >
                            <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                              <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
                            </svg>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyRow(cat)}
                            disabled={cat.terms.length === 0}
                            class="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 transition"
                            title="Copy comma-separated terms"
                          >
                            {isCopied ? (
                              <>
                                <svg class="h-3.5 w-3.5 text-emerald-600" viewBox="0 0 20 20" fill="currentColor">
                                  <path
                                    fill-rule="evenodd"
                                    d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                                    clip-rule="evenodd"
                                  />
                                </svg>
                                <span class="text-emerald-700">Copied!</span>
                              </>
                            ) : (
                              <span>Copy</span>
                            )}
                          </button>
                        </div>
                      </div>
                    </td>

                    {/* Column 3: Count */}
                    <td class="px-5 py-3.5 text-right">
                      <span class="inline-flex min-w-[2rem] items-center justify-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                        {cat.terms.length}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>

          <tfoot>
            <tr class="border-t border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-600">
              <td class="px-5 py-2.5">
                Total: <span class="font-semibold text-slate-900 tabular-nums">{categories.length}</span>{' '}
                {categories.length === 1 ? 'category' : 'categories'}
              </td>
              <td class="px-5 py-2.5 text-slate-500">
                Click any category name to rename, or click a term to reassign.
              </td>
              <td class="px-5 py-2.5 text-right">
                <span class="font-semibold text-slate-900 tabular-nums">{totalTerms}</span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
