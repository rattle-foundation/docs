# Add a page

The "Start", "Learn", "How do I" and "What a proof means" pages are written in the [docs repository](https://github.com/rattle-foundation/docs). The reference pages are Markdown files of the [Rattle repository](https://github.com/rattle-foundation/rattle), shown as they are at a release, so change their text there.

## Write the file

Create a `.mdx` file in `content/pages/`, or `.md` if it needs no drawings. Start it with one title, then a paragraph that says what the reader can do after this page.

One page holds one idea: one small example, one thing to try, and a link to the next page.

## Show code that has run

Do not type a program or an output into a page. Put the program in `examples/`, add a step to `examples/steps.toml`, run it, and let the page fetch it:

````md
```rattle file=mid/fixed.rt title="src/main.rt" lines="1-9"
```

```console output=mid/proved show="Proved"
```
````

`lines` picks lines of a program. `show` picks the lines of an output that match, with `...` for the rest. See `examples/README.md`.

## List it

Add one line to `docs.toml`, in the group where a reader looks for it. `url` is the address under `/docs/`.

## Check it

```sh
npm ci
npm run dev
```

Before you open a pull request, run `npm run build` and `npm test`. A dead link, a missing example or a missing section stops the build.
