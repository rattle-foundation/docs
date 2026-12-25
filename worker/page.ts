import { sections } from '../search/sections.mjs';

/** Characters of a page that one answer holds; a longer page is read section by section. */
export const LIMIT = 40_000;

export function pageText(markdown: string, section: string | undefined) {
  const parts = sections(markdown);
  const list = () => parts.filter((s) => s.anchor).map((s) => `${'  '.repeat(s.level - 2)}- ${s.anchor}`).join('\n');
  const join = (s: (typeof parts)[number]) => [s.anchor ? `${'#'.repeat(s.level)} ${s.heading}` : '', ...s.lines].join('\n');
  if (section) {
    const wanted = section.replace(/^#/, '');
    const start = parts.findIndex((s) => s.anchor === wanted);
    if (start < 0) return { error: `This page has no section "${wanted.slice(0, 100)}". Its sections:\n${list()}` };
    let end = start + 1;
    while (end < parts.length && parts[end].level > parts[start].level) end++;
    return { text: cut(parts.slice(start, end).map(join).join('\n')) };
  }
  if (markdown.length <= LIMIT) return { text: markdown };
  return { text: `${cut(markdown)}\n\nAsk for one section with "section". The sections of this page:\n${list()}` };
}

const cut = (text: string) => (text.length > LIMIT ? `${text.slice(0, LIMIT)}\n\n[Cut here: ${text.length - LIMIT} characters more.]` : text);
