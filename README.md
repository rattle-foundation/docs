# Rattle documentation

The documentation site of Rattle, at https://docs.rattlefoundation.org. The language's own site is https://rattlefoundation.org.

It is built with [Fumadocs](https://fumadocs.dev) and React Router. Every page is a static file; one small Cloudflare Worker answers `/mcp`.

## Build and run

Needs Node 24 and Git.

```sh
npm ci
npm run dev        # http://localhost:5173, for writing
npm run build      # the site in build/client
npm test           # links, a real MCP client and the headers, against the Worker run locally
npm run preview    # the built site and /mcp, as Cloudflare serves them
```

The build fetches the Markdown files of the main repository at the tag into `.cache/`. `DOCS_REPO=/path/to/rattle` uses a repository you already have instead.

## Where things are

| Path | What it is |
| --- | --- |
| `docs.toml` | Which pages, in which order, and the release tag |
| `content/pages/` | Pages written here, as MDX |
| `examples/` | The programs and recorded outputs that the pages show (`examples/README.md`) |
| `app/components/learn.tsx` | The drawings that pages use; `scripts/pages.mjs` gives each a plain Markdown form |
| `scripts/content.mjs` | Fetches the files, turns links between them into links between pages, builds the search index |
| `scripts/finish.mjs` | Markdown files, `llms.txt`, sitemap, headers and the content security policy |
| `search/` | The search that the pages and the MCP server share |
| `worker/` | The MCP server |
| `syntaxes/` | Highlighting of Rattle and AnTT |

## A new release

Change `tag` in `docs.toml`, then run the examples with the new package (`examples/README.md`). The build stops if a listed file is gone or a link no longer leads anywhere.

## Deploy

After a merge into `main`, a maintainer runs `npm run build`, `npm test` and `npx wrangler deploy`, signed in to Cloudflare. No token or secret is stored on GitHub.

The Worker's name in the dashboard is `rattle-docs`, as in `wrangler.jsonc`.

## Security

Pages load nothing from other servers and send no analytics. Each page carries a content security policy with the hashes of its inline scripts. Styles allow `'unsafe-inline'`, which the interface library and the highlighter need.

Install scripts of dependencies are off (`allowScripts` in `package.json`); the build works without them.

## License

Apache-2.0 for the code here (`LICENSE`). `NOTICE` names the files that come from other places.
