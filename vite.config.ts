import { reactRouter } from '@react-router/dev/vite';
import tailwindcss from '@tailwindcss/vite';
import { createShikiHighlighter } from 'fumadocs-core/highlight/shiki';
import { rehypeCodeFromHighlighter } from 'fumadocs-core/mdx-plugins/rehype-code.core';
import { fumadocsMdx } from 'fumadocs-mdx/vite';
import { createHighlighter } from 'shiki';
import { defineConfig } from 'vite';
import { languages, themes, transformers } from './syntaxes/languages.mjs';

// Shiki, because Rattle and AnTT come as TextMate grammars.
const highlighter = createShikiHighlighter(() => createHighlighter({ themes: Object.values(themes), langs: languages }), {
  themes,
  defaultColor: false,
});

export default defineConfig({
  plugins: [
    fumadocsMdx({
      globalOptions: {
        mdxOptions: {
          rehypeCodeOptions: false,
          rehypePlugins: (rest) => [
            () => rehypeCodeFromHighlighter((options) => highlighter.override({ transformers: [...(options.transformers ?? []), ...transformers] })),
            ...rest,
          ],
        },
      },
    }),
    tailwindcss(),
    reactRouter(),
  ],
  resolve: { tsconfigPaths: true },
});
