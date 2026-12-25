import { loader } from 'fumadocs-core/source';
import { pageSchema } from 'fumadocs-core/source/schema';
import { defineDocs } from 'fumadocs-mdx/macro';
import type { Folder, Node } from 'fumadocs-core/page-tree';
import { z } from 'zod';
import site from '../../generated/site.json';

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
  slugs: (file) => file.path.replace(/\.mdx?$/, '').split('~'),
  pageTree: {
    transformers: [
      {
        // A group that docs.toml marks as `folded` is a folder of the menu, closed until a page in it is open.
        root(root) {
          const children: Node[] = [];
          let folder: Folder | undefined;
          for (const node of root.children) {
            if (node.type === 'separator') {
              folder = site.groups.some((g) => g.folded && g.name === node.name) ? { type: 'folder', name: node.name, children: [], defaultOpen: false } : undefined;
              children.push(folder ?? node);
            } else if (folder) folder.children.push(node);
            else children.push(node);
          }
          return { ...root, children };
        },
        // The menu shows the short names of docs.toml, not the titles of the pages.
        file(node, path) {
          const file = path ? this.storage.read(path) : undefined;
          return file && file.format === 'page' ? { ...node, name: (file.data as { nav: string }).nav } : node;
        },
      },
    ],
  },
});
