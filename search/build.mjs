// The search of the MCP server: every section of every page with its BM25 weights computed here, so that a
// request only adds up a few numbers. Workers on the free plan get 10 ms of CPU for a request.
import { sections } from './sections.mjs';
import { tokens } from './tokens.mjs';

export function buildIndex(pages) {
  const docs = [];
  pages.forEach((page, p) => {
    for (const s of sections(page.body)) {
      const text = s.lines.join('\n').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^\s*(```|~~~).*$/gm, '').replace(/^\s*\|[\s|:-]+\|\s*$/gm, '').replace(/^\s*\||\|\s*$/gm, '').replace(/ \| /g, ' · ').replace(/\s+/g, ' ').trim();
      if (!text && !s.heading) continue;
      const count = new Map();
      const add = (words, weight) => words.forEach((w) => count.set(w, (count.get(w) ?? 0) + weight));
      add(tokens(text), 1);
      add(tokens(s.heading), 6);
      add(tokens(`${page.title} ${page.name}`), s.anchor ? 2 : 8);
      docs.push({ p, heading: s.heading, anchor: s.anchor, text, count, length: [...count.values()].reduce((a, b) => a + b, 0) });
    }
  });
  const average = docs.reduce((a, d) => a + d.length, 0) / docs.length;
  const seen = new Map();
  docs.forEach((d, i) => d.count.forEach((n, term) => (seen.get(term) ?? seen.set(term, []).get(term)).push([i, n])));
  const terms = [...seen.keys()].sort();
  // Flat lists of section number and weight, in the order of the sorted terms.
  const postings = terms.map((term) => {
    const list = seen.get(term);
    const idf = Math.log(1 + (docs.length - list.length + 0.5) / (list.length + 0.5));
    return list.flatMap(([i, n]) => [i, Math.round((100 * idf * n * 2.2) / (n + 1.2 * (0.25 + (0.75 * docs[i].length) / average)))]);
  });
  return {
    pages: pages.map(({ url, title, about, group }) => ({ url, title, about, group })),
    sections: docs.map((d) => [d.p, d.heading, d.anchor, d.text]),
    terms,
    postings,
  };
}
