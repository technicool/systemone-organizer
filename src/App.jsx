import { useEffect, useState } from 'preact/hooks';
import { pickCategoryForTerm } from './lib/cloudflare.js';
import { pickCategoryWithTypeSafe } from './lib/typesafe.js';
import { parseTermLines } from './lib/formatters.js';
import {
  clearCredentials,
  cloneDefaultCategories,
  createCategoryId,
  hasActiveCredentials,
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
    return !hasActiveCredentials(initial);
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
    const isTypeSafe = settings.provider === 'typesafe';
    setSettings((prev) => clearCredentials(prev));
    showToast(
      isTypeSafe
        ? 'TypeSafe AI API key cleared from browser storage'
        : 'Cloudflare credentials cleared from browser storage',
    );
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

    if (!hasActiveCredentials(settings)) {
      setSettingsOpen(true);
      setSortError(
        settings.provider === 'typesafe'
          ? 'Enter your TypeSafe AI API Key in Settings before sorting.'
          : 'Enter both your Cloudflare Account ID and API Token in Settings before sorting.',
      );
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
        const pickCategory =
          settings.provider === 'typesafe' ? pickCategoryWithTypeSafe : pickCategoryForTerm;
        const decision = await pickCategory({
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
    <div class="flex min-h-screen flex-col bg-white text-slate-900">
      <header class="mx-auto w-full max-w-5xl px-4 pt-10 pb-6 sm:px-6">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="space-y-1.5">
            <h1 class="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              SystemOne Organizer
            </h1>
            <p class="text-base text-slate-500">
              {settings.provider === 'typesafe'
                ? 'Group terms into categories with TypeSafe AI (Jev).'
                : 'Group terms into categories with Cloudflare Workers AI.'}
            </p>
          </div>

          <div class="flex items-center gap-2">
            <a
              href="https://github.com/technicool/systemone-organizer"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub repository"
              title="GitHub repository"
              class="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
            >
              <svg class="h-4.5 w-4.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path
                  fill-rule="evenodd"
                  clip-rule="evenodd"
                  d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                />
              </svg>
            </a>

            <a
              href={
                settings.provider === 'typesafe'
                  ? 'https://docs.typesafe.ai/introduction'
                  : 'https://developers.cloudflare.com/workers-ai/models/clef-flash/'
              }
              target="_blank"
              rel="noreferrer"
              class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
            >
              Docs
              <svg class="h-4 w-4 text-slate-500" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fill-rule="evenodd"
                  d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                  clip-rule="evenodd"
                />
              </svg>
            </a>
          </div>
        </div>
      </header>

      <main class="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 pb-14 sm:px-6">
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

      <footer class="mx-auto w-full max-w-5xl border-t border-slate-200 px-4 py-6 text-sm text-slate-500 sm:px-6">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p>Copyright Marshall Anschutz</p>
          <a
            href="https://manschutz.com/"
            class="font-medium text-slate-700 underline decoration-slate-300 underline-offset-4 transition hover:text-slate-950 hover:decoration-slate-500"
          >
            manschutz.com
          </a>
        </div>
      </footer>

      <ImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImport={handleImport}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          class="fixed bottom-5 right-5 z-50 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
