import { useFumadocsLoader } from 'fumadocs-core/source/client';
import { DocsLayout } from 'fumadocs-ui/layouts/notebook';
import { DocsBody, DocsPage, DocsTitle, MarkdownCopyButton } from 'fumadocs-ui/layouts/notebook/page';
import { use } from 'react';
import { mdxComponents } from '@/components/mdx';
import { layoutOptions } from '@/lib/layout';
import { meta as pageMeta } from '@/lib/meta';
import { docsClient, source } from '@/lib/source';
import type { Route } from './+types/docs';

export async function loader({ request }: Route.LoaderArgs) {
  // While the site is built the address may end in "/" or ".data".
  const slugs = new URL(request.url).pathname.replace(/(\/_)?\.data$/, '').split('/').filter(Boolean).slice(1);
  const page = source.getPage(slugs);
  if (!page) throw new Response('Not found', { status: 404 });
  const { title, description, group, release, upstream, sourceUrl, editUrl } = page.data;
  return {
    path: page.path,
    url: page.url,
    markdownUrl: `/docs/${slugs.join('/')}.md`,
    title,
    description: description ?? '',
    group,
    release,
    upstream,
    sourceUrl: sourceUrl ?? null,
    editUrl,
    pageTree: await source.serializePageTree(source.getPageTree()),
  };
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [];
  const { title, description, release, url } = loaderData;
  return pageMeta(`${title} · Rattle docs`, `${description} Rattle documentation for ${release}.`, url);
}

function Article({ data }: { data: Omit<Route.ComponentProps['loaderData'], 'pageTree'> }) {
  const page = docsClient.getPage(data.path);
  if (!page) throw new Error(`unknown page: ${data.path}`);
  const { toc } = use(page.load());
  const Mdx = page.body;
  return (
    <DocsPage toc={toc} tableOfContent={{ style: 'clerk' }} breadcrumb={{ enabled: false }} className={data.upstream ? 'reference' : 'learn'}>
      <p className="crumb">{data.group}</p>
      <DocsTitle>{data.title}</DocsTitle>
      {data.upstream && (
        <p className="release">
          Reference text from the Rattle repository, {data.release}. It is written for people who already know the basics.
        </p>
      )}
      <DocsBody>
        <Mdx components={mdxComponents} />
      </DocsBody>
      <div className="page-tools">
        <MarkdownCopyButton markdownUrl={data.markdownUrl}>Copy as Markdown</MarkdownCopyButton>
        <a href={data.markdownUrl}>View as Markdown</a>
        {data.sourceUrl && <a href={data.sourceUrl}>Source file</a>}
        <a href={data.editUrl}>Edit this page</a>
      </div>
    </DocsPage>
  );
}

export default function Page({ loaderData }: Route.ComponentProps) {
  const { pageTree, ...data } = useFumadocsLoader(loaderData);
  return (
    <DocsLayout {...layoutOptions()} tree={pageTree}>
      <link rel="alternate" type="text/markdown" href={data.markdownUrl} />
      <Article data={data} />
    </DocsLayout>
  );
}
