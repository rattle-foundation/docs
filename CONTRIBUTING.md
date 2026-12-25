# Contributing

## Change the text of a page

Pages from the main repository (their "Source file" link points to `rattle-foundation/rattle`) are changed there. They show here once `tag` in `docs.toml` names a release that has the change.

## Add a page

1. Create `content/pages/NAME.mdx` (or `.md`). Start it with one `# Title`.
2. Add one line to `docs.toml`: `{ url = "NAME", local = "content/pages/NAME.md", name = "...", about = "..." }`.
3. Link other pages as `/docs/language/loops`. Name the language of every code block.
4. Programs and outputs come from `examples/`, never typed into the page (see `examples/README.md`).
5. Run `npm ci`, `npm run build` and `npm test`.

## Writing

Plain English, short sentences, one idea per page. State only what the project's docs and releases state.

Changes are sent as pull requests and are under the Apache License 2.0.
