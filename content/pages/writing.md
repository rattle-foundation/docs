# Add a page

The pages under "Start" to "What a proof means" are Markdown files of the [Rattle repository](https://github.com/rattle-foundation/rattle), shown as they are at a release. Change their text there. New pages that belong only to these docs live in the [docs repository](https://github.com/rattle-foundation/docs).

## Write the file

Create a `.md` file in `content/pages/`. Start it with one title:

```text
# Prove a loop

The first paragraph says what the reader can do after this page.

## First step
```

Name the language of each code block: `rattle`, `antt`, `console`, `sh`, `toml` or `json`.

## List it

Add one line to `docs.toml`, in the group where a reader looks for it:

```toml
{ url = "prove-a-loop", local = "content/pages/prove-a-loop.md", name = "Prove a loop", about = "One line for the start page and search engines." },
```

`url` is the address under `/docs/`. Link to other pages by that address, as in `/docs/language/loops`.

## Check it

```sh
npm ci
npm run dev
```

Before you open a pull request, run `npm run build` and `npm test`. A dead link or a missing section stops the build.
