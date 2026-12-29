// The pages written here are MDX. Before they are built:
//   ```rattle file=mid/fixed.rt          becomes the text of examples/mid/fixed.rt
//   ```console output=mid/proved         becomes the recorded output examples/output/mid/proved.txt
// with `show="regex"` keeping the matching lines only and "..." for the rest. So no page holds a copy of a program
// or of an answer of the compiler that could drift from what was run.
// For readers that are programs (the .md address, llms.txt, search, MCP), every component has a plain form below.
import { readFileSync } from 'node:fs';
import { remark } from 'remark';
import remarkGfm from 'remark-gfm';
import remarkMdx from 'remark-mdx';
import { createHighlighter } from 'shiki';
import { languages, themes, transformers } from '../syntaxes/languages.mjs';

export const mdxParser = remark().use(remarkGfm).use(remarkMdx);

const read = (path) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
export const exampleFile = (name) => read(`examples/${name}`).trimEnd();
export const exampleOutput = (name) => read(`examples/output/${name}.txt`).trimEnd();

/** The lines of a text that match, and the first; "..." stands for each gap. */
export function pick(text, show) {
  if (!show) return text;
  const wanted = new RegExp(show);
  const lines = text.split('\n');
  const out = [];
  let gap = false;
  let found = 0;
  lines.forEach((line, i) => {
    if (i === 0 || wanted.test(line)) {
      if (gap) out.push('...');
      out.push(line);
      gap = false;
      if (i) found++;
    } else gap = true;
  });
  if (!found) throw new Error(`show="${show}" matches no line of:\n${text}`);
  if (gap) out.push('...');
  return out.join('\n');
}

/** The lines of a program that `ranges` names, as "1-7,9"; a comment with "..." stands for each gap between them. */
export function cut(text, ranges, lang) {
  if (!ranges) return text;
  const lines = text.split('\n');
  return ranges
    .split(',')
    .map((r) => {
      const [from, to = from] = r.split('-').map(Number);
      if (!(from >= 1 && to >= from && to <= lines.length)) throw new Error(`lines="${ranges}" is not in this file of ${lines.length} lines`);
      return lines.slice(from - 1, to).join('\n');
    })
    .join(lang === 'antt' ? '\n-- ...\n' : '\n// ...\n');
}

/** Puts the files and outputs into the fenced blocks that name them. */
export function expand(raw, path) {
  return raw.replace(/^([ \t]*)(```+)([\w-]+)[ \t]+([^\n]*?)\n([\s\S]*?)^\1\2[ \t]*$/gm, (block, indent, fence, lang, meta, body) => {
    const attr = (name) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(meta)?.[1] ?? new RegExp(`(?:^|\\s)${name}=([^\\s"]+)`).exec(meta)?.[1];
    const file = attr('file');
    const output = attr('output');
    if (!file && !output) return block;
    if (body.trim()) throw new Error(`${path}: the block of ${file ?? output} must be empty; its text comes from examples/`);
    const text = file ? cut(exampleFile(file), attr('lines'), lang) : pick(exampleOutput(output), attr('show'));
    const title = attr('title');
    const head = `${fence}${lang}${title ? ` title="${title}"` : ''}`;
    return [head, ...text.split('\n'), fence].map((l) => indent + l).join('\n');
  });
}

/** The value of an attribute: a string, or a JSON value in braces. */
export function attributes(node) {
  return Object.fromEntries(
    node.attributes.map((a) => [a.name, a.value === null ? true : typeof a.value === 'string' ? a.value : JSON.parse(a.value.value)]),
  );
}

/** One turn of the loop of `count_above` after another, as the stepper shows them and as a table. */
export function turns(list, limit) {
  const above = (xs) => xs.filter((x) => x > limit).length;
  return Array.from({ length: list.length + 1 }, (_, i) => ({ seen: list.slice(0, i), left: list.slice(i), count: above(list.slice(0, i)), rest: above(list.slice(i)), all: above(list) }));
}

const code = (text) => `\`${text}\``;
const quote = (text) => text.split('\n').map((l) => `> ${l}`.trimEnd()).join('\n');

/** The plain Markdown of each component. `inner` is what stands between its tags, already plain. */
const PLAIN = {
  Contract: ({ fn, requires = [], ensures = [] }) =>
    `The contract of ${code(fn)} is a promise in two directions.\n\n- Whoever calls ${code(fn)} promises: ${requires.length ? requires.map(code).join(' and ') : 'nothing'}.\n- ${code(fn)} promises back: ${ensures.map(code).join(' and ')}.`,
  InputSquare: () =>
    'Picture: every pair `a`, `b` of `u32` as a square. `requires { a ≤ b }` allows half of it. In half of that allowed half, `a + b` is 2^32 or more and does not fit. The three small calls of `main` all sit in one corner, far from that part.',
  Invariant: ({ list, limit }) =>
    [
      `The loop over ${code(`[${list.join(', ')}]`)} with limit ${code(String(limit))}, one turn after another. The last two columns always add up to the same number.`,
      '',
      '| Seen | Left | `count` so far | Above the limit in what is left | Sum |',
      '| --- | --- | --- | --- | --- |',
      ...turns(list, limit).map((t) => `| ${t.seen.join(', ') || 'nothing'} | ${t.left.join(', ') || 'nothing'} | ${t.count} | ${t.rest} | ${t.count + t.rest} |`),
    ].join('\n'),
  Counterexample: ({ file, shown, at, rows }) =>
    `The numbers that break line ${at} of ${code(shown ?? file.split('/').pop())}:\n\n\`\`\`rattle\n${exampleFile(file).split('\n')[at - 1].trim()}\n\`\`\`\n\n${rows.map(([k, v]) => `- ${code(k)} = ${v}`).join('\n')}`,
  Try: (_, inner) => quote(`**Try it.** ${inner}`),
  Note: (_, inner) => quote(inner),
  Compare: (_, inner) => inner,
  Side: ({ title }, inner) => `**${title}**\n\n${inner}`,
  Path: (_, inner) => inner,
  Systems: (_, inner) => inner,
  System: ({ name }, inner) => `### ${name}\n\n${inner}`,
};

function plainOf(node, source) {
  const inner = () => {
    if (!node.children.length) return '';
    const from = node.children[0].position.start;
    const to = node.children.at(-1).position.end;
    // Components inside are replaced first; the common indent of the source goes away.
    let text = splice(
      source.slice(from.offset, to.offset),
      components(node).map((c) => [c.position.start.offset - from.offset, c.position.end.offset - from.offset, plainOf(c, source)]),
    );
    const indent = from.column - 1;
    if (indent) text = text.replace(new RegExp(`\\n {1,${indent}}`, 'g'), '\n');
    return text;
  };
  const render = PLAIN[node.name];
  if (!render) throw new Error(`<${node.name}> has no plain form in scripts/pages.mjs`);
  return render(attributes(node), inner());
}

/** The components nearest below a node, not those inside them. */
function components(node, out = []) {
  for (const child of node.children ?? []) {
    if (/^mdxJsx/.test(child.type)) out.push(child);
    else components(child, out);
  }
  return out;
}

export function splice(text, edits) {
  let out = text;
  for (const [start, end, value] of [...edits].sort((a, b) => b[0] - a[0])) out = out.slice(0, start) + value + out.slice(end);
  return out;
}

/** The source of a page without any component, for the Markdown export. */
export function plain(source) {
  const tree = mdxParser.parse(source);
  return splice(source, components(tree).map((c) => [c.position.start.offset, c.position.end.offset, plainOf(c, source)]));
}

let highlighter;
export async function highlight(text, lang) {
  highlighter ??= await createHighlighter({ themes: Object.values(themes), langs: [...languages, 'console'] });
  return highlighter.codeToHtml(text, { lang, themes, defaultColor: false, transformers: transformers.slice(1) });
}

/** The lines of a program as highlighted HTML, one for each, for a component that puts things between them. */
export async function highlightLines(text) {
  const html = await highlight(text, 'rattle');
  return html.slice(html.indexOf('<code>') + 6, html.lastIndexOf('</code>')).split('\n');
}

/** A Counterexample names the recorded output that printed its numbers; a number that is not in it stops the build. */
export async function prepare(source, path) {
  const tree = mdxParser.parse(source);
  const edits = [];
  const walk = async (node) => {
    if (node.name === 'Counterexample') {
      const a = attributes(node);
      const output = exampleOutput(a.output);
      for (const [name, value] of a.from_output)
        if (!output.includes(`${name} = ${value}`)) throw new Error(`${path}: ${a.output} does not say ${name} = ${value}`);
      const lines = await highlightLines(exampleFile(a.file));
      const from = a.from ?? 1;
      const to = a.to ?? lines.length;
      const props = { lines: lines.slice(from - 1, to), first: from, at: a.at, rows: a.rows };
      edits.push([node.position.start.offset, node.position.end.offset, `<CounterexampleView ${Object.entries(props).map(([k, v]) => `${k}={${JSON.stringify(v)}}`).join(' ')} />`]);
    }
    for (const child of node.children ?? []) await walk(child);
  };
  await walk(tree);
  return splice(source, edits);
}
