// One search for the dialog on the pages and for the MCP server, over the index of build.mjs.
import { tokens } from './tokens.mjs';

export interface Index {
  pages: { url: string; title: string; about: string; group: string }[];
  /** page number, heading, anchor, text */
  sections: (string | number)[][];
  terms: string[];
  postings: number[][];
}

export interface Hit {
  page: string;
  title: string;
  section: string | null;
  heading: string | null;
  excerpt: string;
}

/** The first position in the sorted terms that is not before `word`. */
function position(terms: string[], word: string) {
  let low = 0;
  let high = terms.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (terms[mid] < word) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** `text.slice(from, to)` that keeps a character of two halves, such as 𝔸, whole. */
export function slice(text: string, from: number, to: number) {
  const edge = (at: number) => (/^[\uD800-\uDBFF][\uDC00-\uDFFF]/.test(text.slice(at - 1, at + 1)) ? at - 1 : at);
  return text.slice(edge(from), edge(to));
}

export function search({ pages, sections, terms, postings }: Index, query: string, limit: number): Hit[] {
  const words = [...new Set(tokens(query))].slice(0, 12);
  const score = new Map<number, { sum: number; words: number }>();
  for (const word of words) {
    let at = position(terms, word);
    // The word itself, else up to 8 longer words that begin with it.
    const exact = terms[at] === word;
    const best = new Map<number, number>();
    for (let n = 0; n < (exact ? 1 : 8) && terms[at]?.startsWith(word) && (exact || word.length >= 2); n++, at++) {
      const list = postings[at];
      for (let i = 0; i < list.length; i += 2) best.set(list[i], Math.max(best.get(list[i]) ?? 0, exact ? list[i + 1] : list[i + 1] / 2));
    }
    best.forEach((weight, section) => {
      const entry = score.get(section) ?? { sum: 0, words: 0 };
      entry.sum += weight;
      entry.words += 1;
      score.set(section, entry);
    });
  }
  // A section with all words of the question comes before one that repeats a single word.
  return [...score]
    .sort((a, b) => b[1].words - a[1].words || b[1].sum - a[1].sum)
    .slice(0, limit)
    .map(([i]) => {
      const [p, heading, anchor, text] = sections[i] as [number, string, string, string];
      const lower = text.toLowerCase();
      const found = words.map((w) => lower.indexOf(w)).filter((n) => n >= 0);
      const from = found.length ? Math.max(0, Math.min(...found) - 60) : 0;
      return {
        page: pages[p].url,
        title: pages[p].title,
        section: anchor || null,
        heading: heading || null,
        excerpt: `${from ? '…' : ''}${slice(text, from, from + 240)}${from + 240 < text.length ? '…' : ''}`,
      };
    });
}
