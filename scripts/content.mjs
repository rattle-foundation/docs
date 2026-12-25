// Collects the pages that docs.toml lists into content/docs/ (rendered by the site) and generated/ (read by the build).
// The files of the main repository are read from Git at the tag, never copied by hand.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import GithubSlugger from 'github-slugger';
import { remark } from 'remark';
import remarkGfm from 'remark-gfm';
import { parse as parseToml } from 'smol-toml';
import { visit } from 'unist-util-visit';
import { buildIndex } from '../search/build.mjs';
import { SITE_URL } from '../site.config.mjs';
import { exampleFile, exampleOutput, expand, highlight, mdxParser, pick, plain, prepare } from './pages.mjs';

const toml = parseToml(readFileSync('docs.toml', 'utf8'));
const { repo: REPO, tag: TAG } = toml;
const release = TAG.replace(/^v[\d.]+-preview\.(\d+)$/, 'Preview $1');
const pages = toml.group.flatMap((g) => g.pages.map((p) => ({ ...p, group: g.name })));
const byFile = new Map(pages.filter((p) => p.file).map((p) => [p.file, p]));
const byUrl = new Map(pages.map((p) => [p.url, p]));
const errors = [];

// DOCS_REPO names a repository that already holds the tag; otherwise a clone without file contents is kept in .cache/.
const source = process.env.DOCS_REPO || '.cache/rattle';
const git = (...args) => execFileSync('git', ['-C', source, ...args], { encoding: 'utf8', maxBuffer: 64 << 20 });
if (!process.env.DOCS_REPO) {
  if (!existsSync(source))
    execFileSync('git', ['clone', '--quiet', '--depth', '1', '--filter=blob:none', '--no-checkout', '--branch', TAG, REPO, source], { stdio: 'inherit' });
  else
    try {
      git('rev-parse', '--quiet', '--verify', `refs/tags/${TAG}`);
    } catch {
      git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', 'tag', TAG);
    }
}
const files = new Set(git('ls-tree', '-r', '-z', '--name-only', `refs/tags/${TAG}`).split('\0').filter(Boolean));
const folders = new Set();
for (const f of files) for (let d = posix.dirname(f); d !== '.'; d = posix.dirname(d)) folders.add(d);

const parser = remark().use(remarkGfm);
const textOf = (node) => (node.value !== undefined ? (node.type === 'html' ? '' : node.value) : (node.children ?? []).map(textOf).join(''));

// First pass: read every page and take the names of its headings, as GitHub and the site make them.
for (const page of pages) {
  const path = page.file ?? page.local;
  if (page.file && !files.has(path)) {
    errors.push(`${path} is not at ${TAG}; correct docs.toml`);
    continue;
  }
  page.mdx = path.endsWith('.mdx');
  const source_ = (page.file ? git('show', `refs/tags/${TAG}:${path}`) : readFileSync(path, 'utf8')).replaceAll('\r\n', '\n');
  const raw = page.local ? expand(source_, path) : source_;
  const tree = (page.mdx ? mdxParser : parser).parse(raw);
  const title = tree.children[0];
  if (title?.type !== 'heading' || title.depth !== 1) {
    errors.push(`${path} does not begin with a "# " title`);
    continue;
  }
  const slugger = new GithubSlugger();
  const anchors = new Set();
  visit(tree, 'heading', (h) => void anchors.add(slugger.slug(textOf(h))));
  Object.assign(page, { path, raw, tree, title: textOf(title), anchors });
}

const pageUrl = (page) => `/docs/${page.url}`;

/** A link of `page`: to a page here if the target is one, else to GitHub at the tag. */
function rewrite(href, page) {
  const section = (target, hash) => {
    if (hash && !target.anchors?.has(decodeURIComponent(hash))) errors.push(`${page.path}: no section #${hash} in ${target.path}`);
    return pageUrl(target) + (hash ? `#${hash}` : '');
  };
  const own = /^\/docs\/([^#?]*?)\/?(?:#(.*))?$/.exec(href);
  if (page.local && own) {
    const target = byUrl.get(own[1]);
    if (!target) errors.push(`${page.path}: ${href} is not a page`);
    return target ? section(target, own[2]) : href;
  }
  const upstream = href.startsWith(`${REPO}/`) && /^(?:blob|tree)\/([^/]+)\/([^?#]*)(?:#(.*))?$/.exec(href.slice(REPO.length + 1));
  if (upstream && (upstream[1] === 'main' || upstream[1] === TAG) && byFile.has(upstream[2])) return section(byFile.get(upstream[2]), upstream[3]);
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(href)) return href;
  if (page.local) {
    if (href.startsWith('#') && page.anchors.has(href.slice(1))) return href;
    if (href.startsWith('/')) return href;
    errors.push(`${page.path}: write the link ${href} as /docs/…/ or as a full address`);
    return href;
  }
  const [path, hash = ''] = href.split('#');
  const fragment = hash ? `#${hash}` : '';
  if (!path) {
    if (!page.anchors.has(decodeURIComponent(hash))) errors.push(`${page.path}: no section ${fragment}`);
    return href;
  }
  let target = posix.normalize(path.startsWith('/') ? path.slice(1) : posix.join(posix.dirname(page.path), decodeURIComponent(path))).replace(/\/$/, '');
  if (target === '..') return REPO + fragment;
  if (target.startsWith('../')) return `${REPO}/${target.replace(/^(\.\.\/)+/, '')}${fragment}`; // GitHub's own pages of a repository
  if (target === '.') return `${REPO}/tree/${TAG}${fragment}`;
  if (folders.has(target) && byFile.has(`${target}/README.md`)) target = `${target}/README.md`;
  if (byFile.has(target)) return section(byFile.get(target), hash);
  const kind = files.has(target) ? 'blob' : folders.has(target) ? 'tree' : null;
  if (!kind) errors.push(`${page.path} links to ${href}, which is not at ${TAG}`);
  return `${REPO}/${kind}/${TAG}/${encodeURI(target)}${fragment}`;
}

/** Applies replacements [start, end, text] to the source, so that everything else stays byte for byte. */
function splice(text, edits) {
  let out = text;
  for (const [start, end, value] of edits.sort((a, b) => b[0] - a[0])) out = out.slice(0, start) + value + out.slice(end);
  return out;
}

/** The body of a page without its title, once for the site and once as Markdown for readers that are programs. */
function render(page) {
  const siteEdits = [];
  const exportEdits = [];
  const offsets = (node) => [node.position.start.offset, node.position.end.offset];
  visit(page.tree, (node) => {
    if (node.type === 'image' && page.file) errors.push(`${page.path} has an image; add handling before publishing it`);
    if (node.type === 'link' || node.type === 'definition') {
      const next = rewrite(node.url, page);
      const [start, end] = offsets(node);
      const old = page.raw.slice(start, end);
      // The address is the last occurrence in "[text](url)" and in "[name]: url".
      const at = old.lastIndexOf(node.url);
      if (at < 0) {
        if (next !== node.url) errors.push(`${page.path}: cannot rewrite the link ${node.url}`);
        return;
      }
      // A link whose text is its own address, as <https://…>, is left alone.
      if (next === node.url) return;
      siteEdits.push([start + at, start + at + node.url.length, next]);
      exportEdits.push([start + at, start + at + node.url.length, next.startsWith('/') ? SITE_URL + next : next]);
    }
    if (node.type === 'html') {
      const rest = node.value.replace(/<!--[\s\S]*?-->/g, '');
      const [start, end] = offsets(node);
      const shown = rest.trim() ? rest.replaceAll('<', '&lt;') : '';
      siteEdits.push([start, end, shown]);
      exportEdits.push([start, end, shown]);
    }
    // The names of the reference's rules, as r[closure.syntax], stay as text on a line of their own.
    if (node.type === 'paragraph') {
      const [start] = offsets(node);
      const rule = /^r\[[\w.-]+\](?=\n|$)/.exec(page.raw.slice(start));
      if (rule) siteEdits.push([start, start + rule[0].length, `\`${rule[0]}\`\n`]);
    }
  });
  const from = page.tree.children[0].position.end.offset;
  const body = (edits) => splice(page.raw, edits).slice(from).replace(/^\s+/, '');
  return { site: body(siteEdits), markdown: body(exportEdits) };
}

for (const dir of ['content/docs', 'generated']) rmSync(dir, { recursive: true, force: true });
const write = (file, data) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
};

const manifest = [];
const indexed = [];
for (const page of pages.filter((p) => p.tree)) {
  let { site, markdown } = render(page);
  if (page.mdx) [site, markdown] = [await prepare(site, page.path), plain(markdown)];
  const meta = {
    title: page.title,
    nav: page.name,
    description: page.about.replaceAll('`', ''),
    group: page.group,
    release,
    sourceUrl: page.file ? `${REPO}/blob/${TAG}/${page.path}` : undefined,
    editUrl: page.file ? `${REPO}/edit/main/${page.path}` : `https://github.com/rattle-foundation/docs/edit/main/${page.path}`,
    upstream: Boolean(page.file),
  };
  // "~" stands for "/" in a file name, so that the folder has no subfolders and the menu keeps the order of docs.toml.
  write(join('content/docs', `${page.url.replaceAll('/', '~')}.${page.mdx ? 'mdx' : 'md'}`), `---\n${Object.entries(meta).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---\n\n${site}`);
  const origin = page.file ? `Source: ${meta.sourceUrl} (Apache-2.0), ${release}.\n\n` : '';
  write(join('generated/md', `${page.url}.md`), `# ${page.title}\n\n${origin}${markdown.trimEnd()}\n`);
  const entry = { url: page.url, title: page.title, name: page.name, about: meta.description, group: page.group };
  manifest.push(entry);
  indexed.push({ ...entry, body: markdown });
}
// One index, built here, for the search of the pages and of the MCP server.
const index = JSON.stringify(buildIndex(indexed));
write('generated/index.json', index);
write('public/search-index.json', index);
write(
  'content/docs/meta.json',
  JSON.stringify({ pages: toml.group.flatMap((g) => [`---${g.name}---`, ...g.pages.map((p) => p.url.replaceAll('/', '~'))]) }, null, 2),
);

// The start page shows one function, the numbers that break its first body, and the proof of its second.
const lines = (name) => exampleFile(name).split('\n');
const contract = (name) => lines(name).slice(0, lines(name).indexOf('}') + 1).join('\n');
const answer = (name, show) => pick(exampleOutput(name), show);
// The one line in which the two programs differ is marked in both.
const other = lines('mid/overflow.rt').findIndex((l, i) => l !== lines('mid/fixed.rt')[i]);
const marked = async (name) => {
  let line = 0;
  return (await highlight(contract(name), 'rattle')).replace(/class="line"/g, (m) => (line++ === other ? 'class="line changed"' : m));
};
const home = {
  broken: await marked('mid/overflow.rt'),
  brokenAnswer: await highlight(answer('mid/refused', '^error: `midpoint|values at|goal overflow'), 'console'),
  fixed: await marked('mid/fixed.rt'),
  fixedAnswer: await highlight(answer('mid/proved', '^ +Proved'), 'console'),
};

write('generated/site.json', JSON.stringify({ tag: TAG, release, repo: REPO, pages: manifest, groups: toml.group.map(({ name, folded = false, about = '' }) => ({ name, folded, about })), home }, null, 1));

if (errors.length) {
  console.error(errors.map((e) => `content: ${e}`).join('\n'));
  process.exit(1);
}
console.log(`content: ${manifest.length} pages at ${TAG}`);
