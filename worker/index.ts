// The only code that runs for a request. Pages are static files that Cloudflare serves without it
// (run_worker_first in wrangler.jsonc names /mcp alone).
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import index from '../generated/index.json';
import { search, type Index } from '../search/search';
import { SITE_URL } from '../site.config.mjs';
import { pageText } from './page';

const { pages } = index as Index;

interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const searchInput = z.object({
  query: z.string().min(1).max(200).describe('Words to look for, such as "loop invariant"'),
  limit: z.number().int().min(1).max(10).optional().describe('How many sections to return; 5 if left out'),
});
const pageInput = z.object({
  page: z.string().min(1).max(200).describe('Address of the page under /docs/, as list_pages gives it, such as "language/loops"'),
  section: z.string().max(200).optional().describe('Name of one section, as search gives it'),
});

const text = (value: string, isError = false) => ({ content: [{ type: 'text' as const, text: value }], ...(isError && { isError }) });

function server(env: Env) {
  const mcp = new McpServer(
    { name: 'rattle-docs', title: 'Rattle documentation', version: '1.0.0' },
    { instructions: 'The documentation of Rattle, a Rust-like language with contracts and proofs, and of AnTT, its proof language. Search first, then read a page or one section.' },
  );
  mcp.registerTool('list_pages', { title: 'List pages', description: 'Every page of the Rattle documentation with its address and one line about it.', annotations: readOnly }, async () =>
    text(pages.map((p) => `${p.url} — ${p.title} (${p.group}). ${p.about}`).join('\n')),
  );
  mcp.registerTool('search', { title: 'Search the docs', description: 'Finds the sections of the Rattle documentation that match best.', inputSchema: searchInput, annotations: readOnly }, async ({ query, limit }) => {
    const found = search(index as Index, query, limit ?? 5).map((hit) => ({
      ...hit,
      url: `${SITE_URL}/docs/${hit.page}${hit.section ? `#${hit.section}` : ''}`,
    }));
    return text(found.length ? JSON.stringify(found, null, 1) : 'Nothing matches. Try other words, or list_pages.');
  });
  mcp.registerTool('get_page', { title: 'Read a page', description: 'One page of the Rattle documentation, or one of its sections, as Markdown.', inputSchema: pageInput, annotations: readOnly }, async ({ page, section }) => {
    const name = page.replace(SITE_URL, '').replace(/^\/?docs\//, '').replace(/(\.md|\/)$/, '').replace(/^\//, '');
    // Only a listed page is ever read, so the input cannot choose a file.
    if (!pages.some((p) => p.url === name)) return text(`There is no page "${name.slice(0, 100)}". Use list_pages for the addresses.`, true);
    const file = await env.ASSETS.fetch(new Request(`${SITE_URL}/docs/${name}.md`));
    if (!file.ok) return text('This page cannot be read at the moment.', true);
    const result = pageText(await file.text(), section);
    return 'error' in result ? text(result.error!, true) : text(result.text);
  });
  return mcp;
}

type Handler = ReturnType<typeof createMcpHandler>;
let handler: Handler | undefined;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname !== '/mcp') return env.ASSETS.fetch(request);
    // One handler for the isolate, a new server for each request: no session, no stream that stays open,
    // and no body larger than a question needs.
    handler ??= createMcpHandler(() => server(env), { maxRequestBodySize: 16 * 1024, maxSubscriptions: 0 });
    const response = await handler.fetch(request);
    const headers = new Headers(response.headers);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Cache-Control', 'no-store');
    return new Response(response.body, { status: response.status, headers });
  },
};
