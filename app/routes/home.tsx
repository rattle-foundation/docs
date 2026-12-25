import { useFumadocsLoader } from 'fumadocs-core/source/client';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { DocsPage } from 'fumadocs-ui/layouts/docs/page';
import { Link } from 'react-router';
import { layoutOptions } from '@/lib/layout';
import { meta as pageMeta } from '@/lib/meta';
import { source } from '@/lib/source';
import site from '../../generated/site.json';
import { MAIN_SITE } from '../../site.config.mjs';
import type { Route } from './+types/home';

export async function loader() {
  return { pageTree: await source.serializePageTree(source.getPageTree()) };
}

export function meta() {
  return pageMeta(
    'Rattle documentation: language, proofs and tools',
    `The documentation of Rattle, ${site.release}: your first proof, the language reference, the libraries, AnTT, and what a proof means.`,
    '/',
  );
}

/** `code` in a line of docs.toml becomes a code element. */
const inline = (text: string) => text.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));

export default function Home({ loaderData }: Route.ComponentProps) {
  const { pageTree } = useFumadocsLoader(loaderData);
  return (
    <DocsLayout {...layoutOptions()} tree={pageTree}>
      <DocsPage full breadcrumb={{ enabled: false }} footer={{ enabled: false }} className="home">
        <div className="opening">
          <h1>Rattle documentation</h1>
          <p className="lede">Write programs in Rattle, prove what they do, and see what such a proof means. These pages are for {site.release}.</p>
          <div className="actions">
            <Link className="button primary" to="/docs/first-proof">
              Write your first proof
            </Link>
            <a className="button" href={`${MAIN_SITE}/install/`}>
              Install Rattle
            </a>
          </div>
        </div>
        {site.example && (
          <div className="pair not-prose">
            <figure>
              <figcaption>A function and its contract</figcaption>
              <div dangerouslySetInnerHTML={{ __html: site.example.code }} />
            </figure>
            <figure>
              <figcaption>What the compiler answers</figcaption>
              <div dangerouslySetInnerHTML={{ __html: site.example.answer }} />
              <p>
                The answer rests on things you trust. <Link to="/docs/what-is-proved">What “proved” means</Link>
              </p>
            </figure>
          </div>
        )}
        {site.groups.map((group) => {
          const id = group.toLowerCase().replace(/\W+/g, '-');
          return (
            <section key={group} aria-labelledby={id}>
              <h2 id={id}>{group}</h2>
              <ul>
                {site.pages
                  .filter((p) => p.group === group)
                  .map((p) => (
                    <li key={p.url}>
                      <Link to={`/docs/${p.url}`}>{p.name}</Link>
                      <p>{inline(p.about)}</p>
                    </li>
                  ))}
              </ul>
            </section>
          );
        })}
      </DocsPage>
    </DocsLayout>
  );
}
