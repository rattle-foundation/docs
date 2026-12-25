import { loader } from 'fumadocs-core/source';
import { pageSchema } from 'fumadocs-core/source/schema';
import { defineDocs } from 'fumadocs-mdx/macro';
import { z } from 'zod';

const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    schema: pageSchema.extend({
      nav: z.string(),
      group: z.string(),
      release: z.string(),
      upstream: z.boolean(),
      sourceUrl: z.string().optional(),
      editUrl: z.string(),
    }),
  },
});

export const docsClient = docs.client();

export const source = loader(docs.toFumadocsSource(), {
  baseUrl: '/docs',
  // File names use "~" where the address has "/".
  slugs: (file) => file.path.replace(/\.md$/, '').split('~'),
  pageTree: {
    transformers: [
      {
        // The menu shows the short names of docs.toml, not the titles of the pages.
        file(node, path) {
          const file = path ? this.storage.read(path) : undefined;
          return file && file.format === 'page' ? { ...node, name: (file.data as { nav: string }).nav } : node;
        },
      },
    ],
  },
});
