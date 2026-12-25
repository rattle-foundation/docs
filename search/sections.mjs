// Used when the index is built and by the Worker.
import GithubSlugger from 'github-slugger';

/** Splits a page at its headings, leaving code blocks whole. */
export function sections(markdown) {
  const slugger = new GithubSlugger();
  const out = [{ heading: '', anchor: '', level: 1, lines: [] }];
  let fence = null;
  for (const line of markdown.split('\n')) {
    const mark = /^\s*(```+|~~~+)/.exec(line)?.[1];
    if (mark) fence = !fence ? mark : mark.startsWith(fence) ? null : fence;
    const heading = !fence && /^(#{2,6})\s+(.*?)\s*#*$/.exec(line);
    if (heading) {
      const text = heading[2].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '');
      out.push({ heading: text, anchor: slugger.slug(text), level: heading[1].length, lines: [] });
    } else out.at(-1).lines.push(line);
  }
  return out;
}
