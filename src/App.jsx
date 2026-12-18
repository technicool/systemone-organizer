import { useEffect, useState } from 'preact/hooks';
import { pickCategoryForTerm } from './lib/cloudflare.js';
import { parseTermLines } from './lib/formatters.js';
import {
  clearCredentials,
  cloneDefaultCategories,
  createCategoryId,
  loadCategories,
  loadSettings,
  saveCategories,
  saveSettings,
} from './lib/storage.js';
import { ImportModal } from './components/ImportModal.jsx';
import { SettingsPanel } from './components/SettingsPanel.jsx';
import { TermComposer } from './components/TermComposer.jsx';
import { TermsTable } from './components/TermsTable.jsx';

async function writeToClipboard(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function App() {
  const [categories, setCategories] = useState(() => loadCategories());
  const [settings, setSettings] = useState(() => loadSettings());
  const [settingsOpen, setSettingsOpen] = useState(() => {
    const initial = loadSettings();
    return !initial.accountId.trim() || !initial.apiToken.trim();
  });
  const [showCorsGuide, setShowCorsGuide] = useState(false);

  const [inputText, setInputText] = useState('');
  const [isSorting, setIsSorting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, term: '' });
  const [recentResults, setRecentResults] = useState([]);
  const [sortError, setSortError] = useState('');
  const [isCorsError, setIsCorsError] = useState(false);

  const [isImportOpen, setIsImportOpen] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    saveCategories(categories);
  }, [categories]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? '' : prev));
    }, 2400);
  };

  const handleCopyText = async (text, toastMessage) => {
    const ok = await writeToClipboard(text);
    if (ok && toastMessage) {
      showToast(toastMessage);
    }
    return ok;
  };

  const handleClearCredentials = () => {
    setSettings((prev) => clearCredentials(prev));
    showToast('Cloudflare credentials cleared from browser storage');
  };

  const handleAddCategory = (name, initialTerms = []) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    setCategories((prev) => {
      const existing = prev.find(
        (c) => c.name.toLowerCase() === cleanName.toLowerCase(),
      );
      if (existing) {
        const seen = new Set(existing.terms.map((t) => t.toLowerCase()));
        const additions = initialTerms.filter((t) => !seen.has(t.toLowerCase()));
        if (additions.length === 0) return prev;
        return prev.map((c) =>
          c.id === existing.id ? { ...c, terms: [...c.terms, ...additions] } : c,
        );
      }
      return [
        ...prev,
        {
          id: createCategoryId(),
          name: cleanName,
          terms: initialTerms,
        },
      ];
    });
  };

  const handleRenameCategory = (catId, nextName) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === catId ? { ...c, name: nextName } : c)),
    );
  };

  const handleDeleteCategory = (catId) => {
    setCategories((prev) => prev.filter((c) => c.id !== catId));
  };

  const handleAddManualTerm = (catId, term) => {
    const clean = term.trim();
    if (!clean) return;
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== catId) return c;
        if (c.terms.some((t) => t.toLowerCase() === clean.toLowerCase())) return c;
        return { ...c, terms: [...c.terms, clean] };
      }),
    );
  };

  const handleRemoveTerm = (catId, termToRemove) => {
    setCategories((prev) =>
      prev.map((c) =>
        c.id === catId
          ? { ...c, terms: c.terms.filter((t) => t !== termToRemove) }
          : c,
      ),
    );
  };

  const handleMoveTerm = (fromCatId, toCatId, term) => {
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id === fromCatId) {
          return { ...c, terms: c.terms.filter((t) => t !== term) };
        }
        if (c.id === toCatId) {
          if (c.terms.some((t) => t.toLowerCase() === term.toLowerCase())) {
            return c;
          }
          return { ...c, terms: [...c.terms, term] };
        }
        return c;
      }),
    );
  };

  const handleImport = (importedItems, mode) => {
    if (mode === 'replace') {
      setCategories(
        importedItems.map((item) => ({
          id: createCategoryId(),
          name: item.name,
          terms: item.terms,
        })),
      );
      showToast(`Imported ${importedItems.length} categories`);
      return;
    }

    setCategories((prev) => {
      const next = prev.map((c) => ({ ...c, terms: [...c.terms] }));
      for (const item of importedItems) {
        const match = next.find(
          (c) => c.name.toLowerCase() === item.name.toLowerCase(),
        );
        if (match) {
          const seen = new Set(match.terms.map((t) => t.toLowerCase()));
          for (const term of item.terms) {
            if (!seen.has(term.toLowerCase())) {
              seen.add(term.toLowerCase());
              match.terms.push(term);
            }
          }
        } else {
          next.push({
            id: createCategoryId(),
            name: item.name,
            terms: [...item.terms],
          });
        }
      }
      return next;
    });
    showToast(`Merged ${importedItems.length} categories`);
  };

  const handleSortAndAdd = async () => {
    const terms = parseTermLines(inputText);
    if (terms.length === 0) return;

    setSortError('');
    setIsCorsError(false);

    if (!settings.accountId.trim() || !settings.apiToken.trim()) {
      setSettingsOpen(true);
      setSortError('Enter both your Cloudflare Account ID and API Token in Settings before sorting.');
      return;
    }

    if (categories.length === 0) {
      setSortError('Add at least one category to the table before sorting terms.');
      return;
    }

    setIsSorting(true);
    setProgress({ current: 0, total: terms.length, term: '' });

    let workingCategories = categories.map((c) => ({
      ...c,
      terms: [...c.terms],
    }));
    const results = [];
    const remainingTerms = [];

    for (let i = 0; i < terms.length; i += 1) {
      const term = terms[i];
      setProgress({ current: i + 1, total: terms.length, term });

      try {
        const decision = await pickCategoryForTerm({
          term,
          categories: workingCategories,
          settings,
        });

        if (!decision.categoryId) {
          results.push({
            term,
            status: 'unmatched',
            rawChoice: decision.rawChoice,
          });
          remainingTerms.push(term);
          continue;
        }

        const targetCat = workingCategories.find((c) => c.id === decision.categoryId);
        if (!targetCat) {
          results.push({
            term,
            status: 'unmatched',
            rawChoice: decision.rawChoice,
          });
          remainingTerms.push(term);
          continue;
        }

        const alreadyExists = targetCat.terms.some(
          (t) => t.toLowerCase() === term.toLowerCase(),
        );
        if (alreadyExists) {
          results.push({
            term,
            status: 'duplicate',
            categoryName: targetCat.name,
          });
        } else {
          targetCat.terms.push(term);
          workingCategories = workingCategories.map((c) =>
            c.id === targetCat.id ? { ...targetCat } : c,
          );
          setCategories(workingCategories);
          results.push({
            term,
            status: 'added',
            categoryName: targetCat.name,
            confidence: decision.confidence,
          });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        results.push({
          term,
          status: 'error',
          error: message,
        });
        remainingTerms.push(term);

        if (err?.isCorsLikely) {
          setIsCorsError(true);
          setSortError(message);
          remainingTerms.push(...terms.slice(i + 1));
          break;
        }
        setSortError(message);
      }
    }

    setRecentResults(results);
    setInputText(remainingTerms.join('\n'));
    setIsSorting(false);
    setProgress({ current: 0, total: 0, term: '' });
  };

  return (
    <div class="min-h-screen bg-slate-50 text-slate-900">
      <header class="border-b border-slate-200 bg-white">
        <div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div class="flex items-center gap-3">
            <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-sky-400 shadow-xs">
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h10M4 18h16" />
              </svg>
            </div>
            <div>
              <h1 class="text-lg font-bold tracking-tight text-slate-900">
                SystemOne Organizer
              </h1>
              <p class="text-xs text-slate-500">
                Sort arbitrary terms into categories with Cloudflare Workers AI{' '}
                <code class="font-mono text-slate-700">@cf/cloudflare/clef-flash</code>
              </p>
            </div>
          </div>

          <a
            href="https://developers.cloudflare.com/workers-ai/models/clef-flash/"
            target="_blank"
            rel="noreferrer"
            class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
          >
            Clef Decision Model Docs
            <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
              <path
                fill-rule="evenodd"
                d="M4.25 5.5a.75.75 0 00-.75.75v8.5c0 .414.336.75.75.75h8.5a.75.75 0 00.75-.75v-4a.75.75 0 011.5 0v4A2.25 2.25 0 0112.75 17h-8.5A2.25 2.25 0 012 14.75v-8.5A2.25 2.25 0 014.25 4h5a.75.75 0 010 1.5h-5z"
                clip-rule="evenodd"
              />
              <path
                fill-rule="evenodd"
                d="M6.194 12.753a.75.75 0 001.06.053L16.5 4.44v2.81a.75.75 0 001.5 0v-4.5a.75.75 0 00-.75-.75h-4.5a.75.75 0 000 1.5h2.553l-9.056 8.194a.75.75 0 00-.053 1.06z"
                clip-rule="evenodd"
              />
            </svg>
          </a>
        </div>
      </header>

      <main class="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
        <SettingsPanel
          settings={settings}
          onUpdateSettings={setSettings}
          onClearCredentials={handleClearCredentials}
          isOpen={settingsOpen}
          onToggleOpen={() => setSettingsOpen((prev) => !prev)}
          showCorsGuide={showCorsGuide}
          onToggleCorsGuide={() => setShowCorsGuide((prev) => !prev)}
          onCopyText={handleCopyText}
        />

        <TermComposer
          inputText={inputText}
          onInputTextChange={setInputText}
          onSubmit={handleSortAndAdd}
          isSorting={isSorting}
          progress={progress}
          recentResults={recentResults}
          errorMessage={sortError}
          isCorsError={isCorsError}
          onOpenCorsSettings={() => {
            setSettingsOpen(true);
            setShowCorsGuide(true);
          }}
          categoryCount={categories.length}
        />

        <TermsTable
          categories={categories}
          onAddCategory={handleAddCategory}
          onRenameCategory={handleRenameCategory}
          onDeleteCategory={handleDeleteCategory}
          onAddManualTerm={handleAddManualTerm}
          onRemoveTerm={handleRemoveTerm}
          onMoveTerm={handleMoveTerm}
          onOpenImport={() => setIsImportOpen(true)}
          onResetSample={() => {
            setCategories(cloneDefaultCategories());
            showToast('Sample categories restored');
          }}
          onClearAll={() => {
            setCategories([]);
            showToast('Cleared all categories');
          }}
          onCopyText={handleCopyText}
        />
      </main>

      <ImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImport={handleImport}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          class="fixed bottom-5 right-5 z-50 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
