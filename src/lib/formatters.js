/**
 * Parse newline-separated term input into deduplicated, trimmed strings.
 * Strips optional leading bullet markers (`- ` or `* `).
 * @param {string} rawText
 * @returns {string[]}
 */
export function parseTermLines(rawText) {
  if (!rawText) return [];
  const seen = new Set();
  const terms = [];

  for (const rawLine of String(rawText).split(/\r?\n/)) {
    const cleaned = rawLine.trim().replace(/^[-*]\s+/, '').trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    terms.push(cleaned);
  }

  return terms;
}

/**
 * Format an array of terms as a comma-separated string.
 * @param {string[]} terms
 * @returns {string}
 */
export function formatTermsCsv(terms) {
  return (terms || []).map((t) => String(t).trim()).filter(Boolean).join(', ');
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Format categories as a 3-column CSV (Category, Terms, Count) with all terms per row in the Terms column.
 * @param {Array<{ name: string, terms: string[] }>} categories
 * @returns {string}
 */
export function formatCategoriesCsv(categories) {
  const rows = ['Category,Terms,Count'];
  for (const category of categories || []) {
    const name = String(category.name ?? '').trim();
    if (!name) continue;
    const cleanTerms = (category.terms || []).map((t) => String(t).trim()).filter(Boolean);
    const termsCell = cleanTerms.join(', ');
    rows.push(
      [escapeCsvCell(name), escapeCsvCell(termsCell), String(cleanTerms.length)].join(','),
    );
  }
  return rows.join('\n');
}

/**
 * Format categories and their terms as a Markdown nested list with bold headers.
 * @param {Array<{ name: string, terms: string[] }>} categories
 * @returns {string}
 */
export function formatMarkdownNestedList(categories) {
  const blocks = [];
  for (const category of categories || []) {
    const name = String(category.name ?? '').trim();
    if (!name) continue;
    const lines = [`- **${name}**`];
    for (const term of category.terms || []) {
      const clean = String(term).trim();
      if (clean) {
        lines.push(`  - ${clean}`);
      }
    }
    blocks.push(lines.join('\n'));
  }
  return blocks.join('\n');
}

/**
 * Format categories and their terms as Markdown ## headings with bullet lists.
 * @param {Array<{ name: string, terms: string[] }>} categories
 * @returns {string}
 */
export function formatMarkdownHeadings(categories) {
  const blocks = [];
  for (const category of categories || []) {
    const name = String(category.name ?? '').trim();
    if (!name) continue;
    const lines = [`## ${name}`];
    for (const term of category.terms || []) {
      const clean = String(term).trim();
      if (clean) {
        lines.push(`- ${clean}`);
      }
    }
    blocks.push(lines.join('\n'));
  }
  return blocks.join('\n\n');
}

/**
 * Deduplicate terms preserving first-seen casing and order.
 * @param {string[]} terms
 * @returns {string[]}
 */
function dedupeTerms(terms) {
  const seen = new Set();
  const out = [];
  for (const term of terms) {
    const clean = String(term).trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

/**
 * Parse pasted category+terms blocks in any of three common formats:
 * 1) `**Heading:** term1, term2`
 * 2) `## Heading` followed by `- term` lines
 * 3) `- **Heading**` (or `- Heading`) followed by indented `  - term` lines
 *
 * @param {string} text
 * @returns {Array<{ name: string, terms: string[] }>}
 */
export function parseImportedText(text) {
  if (!text || !String(text).trim()) return [];
  const lines = String(text).split(/\r?\n/);
  const result = [];
  let current = null;

  const flushCurrent = () => {
    if (current && current.name) {
      result.push({
        name: current.name,
        terms: dedupeTerms(current.terms),
      });
    }
    current = null;
  };

  for (const rawLine of lines) {
    if (!rawLine.trim()) continue;

    // Format 1: **Heading:** term1, term2 (optionally prefixed with "- ")
    const boldInlineMatch = rawLine.match(/^\s*(?:[-*]\s+)?\*\*([^*]+?)\*\*\s*:?\s+(.+)$/);
    if (boldInlineMatch && !/^\s{2,}[-*]/.test(rawLine)) {
      flushCurrent();
      const name = boldInlineMatch[1].replace(/:$/, '').trim();
      const rest = boldInlineMatch[2]
        .replace(/^[\s"*]+/, '')
        .replace(/\.$/, '')
        .trim();
      const terms = rest
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      if (name) {
        result.push({ name, terms: dedupeTerms(terms) });
      }
      continue;
    }

    // Format 2: Markdown heading (# Heading, ## Heading, ### Heading)
    const headingMatch = rawLine.match(/^\s*#{1,6}\s+(.+?)\s*$/);
    if (headingMatch) {
      flushCurrent();
      current = {
        name: headingMatch[1].replace(/:$/, '').trim(),
        terms: [],
        isHeadingSection: true,
      };
      continue;
    }

    // Format 3a: Top-level nested list header `- **Heading**` or `- Heading` (no leading indent)
    const topListBoldMatch = rawLine.match(/^[-*]\s+\*\*([^*]+?)\*\*\s*:?\s*$/);
    if (topListBoldMatch) {
      flushCurrent();
      current = { name: topListBoldMatch[1].replace(/:$/, '').trim(), terms: [] };
      continue;
    }

    // Indented list item under an active category (`  - term` or `\t- term`)
    const indentedItemMatch = rawLine.match(/^(?:\s{2,}|\t+)[-*]\s+(.+?)\s*$/);
    if (indentedItemMatch && current) {
      current.terms.push(indentedItemMatch[1].trim());
      continue;
    }

    // Top-level bullet item: if we already have an active `## Heading` section, treat as a term;
    // otherwise treat as a new category header in nested-list style (`- Category`).
    const topListMatch = rawLine.match(/^[-*]\s+(.+?)\s*$/);
    if (topListMatch) {
      const value = topListMatch[1].trim();
      if (current && current.isHeadingSection) {
        current.terms.push(value);
      } else if (current && current.terms.length === 0 && !current.fromTopList) {
        current.terms.push(value);
      } else {
        flushCurrent();
        current = { name: value.replace(/:$/, '').trim(), terms: [], fromTopList: true };
      }
      continue;
    }

    // Fallback: comma-separated line inside a heading section
    if (current) {
      const parts = rawLine.split(',').map((t) => t.trim()).filter(Boolean);
      current.terms.push(...parts);
    }
  }

  flushCurrent();

  // Merge duplicate category names if repeated in imported text
  const merged = new Map();
  for (const item of result) {
    const key = item.name.toLowerCase();
    if (!merged.has(key)) {
      merged.set(key, { name: item.name, terms: [...item.terms] });
    } else {
      const existing = merged.get(key);
      existing.terms = dedupeTerms([...existing.terms, ...item.terms]);
    }
  }

  return Array.from(merged.values());
}
