import { useFumadocsLoader } from 'fumadocs-core/source/client';
import { DocsLayout } from 'fumadocs-ui/layouts/notebook';
import { DocsPage } from 'fumadocs-ui/layouts/notebook/page';
import { Link } from 'react-router';
import { layoutOptions } from '@/lib/layout';
import { meta as pageMeta } from '@/lib/meta';
import { source } from '@/lib/source';
import site from '../../generated/site.json';
import type { Route } from './+types/home';

export async function loader() {
  return { pageTree: await source.serializePageTree(source.getPageTree()) };
}

export function meta() {
  return pageMeta(
    'Rattle documentation: learn it from your first proof',
    `Rattle looks like Rust and checks what your functions promise, for every input. The documentation for ${site.release}.`,
    '/',
  );
}

/** `code` in a line of docs.toml becomes a code element. */
const inline = (text: string) => text.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));
const of = (group: string) => site.pages.filter((p) => p.group === group);
const Code = ({ html }: { html: string }) => <div dangerouslySetInnerHTML={{ __html: html }} />;

export default function Home({ loaderData }: Route.ComponentProps) {
  const { pageTree } = useFumadocsLoader(loaderData);
  const { home } = site;
  return (
    <DocsLayout {...layoutOptions()} tree={pageTree}>
      <DocsPage full breadcrumb={{ enabled: false }} footer={{ enabled: false }} className="home">
        <div className="opening">
          <h1>Say what your code should do. Have it checked for every input.</h1>
          <p className="lede">
            Rattle looks like Rust. Write a short promise above a function, and the checker proves it.
          </p>
          <div className="actions">
            <Link className="button primary" to="/docs/first-proof">
              Write your first proof
            </Link>
            <Link className="button" to="/docs/what-is-rattle">
              What is Rattle?
            </Link>
          </div>
          <p className="preview">
            {site.release}, an early research preview that nobody has audited. Proofs run on Linux x86-64.
          </p>
        </div>

        <section aria-labelledby="see" className="not-prose">
          <h2 id="see">A test would miss this</h2>
          <p className="section-lede">The number halfway between two others. Every small test passes.</p>
          <div className="pair">
            <figure>
              <figcaption data-kind="refused">The checker refuses it</figcaption>
              <Code html={home.broken} />
              <Code html={home.brokenAnswer} />
            </figure>
            <figure>
              <figcaption data-kind="proved">One line changed, and it is proved</figcaption>
              <Code html={home.fixed} />
              <Code html={home.fixedAnswer} />
            </figure>
          </div>
          <p className="after">
            With two numbers near 2 billion, <code>a + b</code> no longer fits in a <code>u32</code>.{' '}
            <Link to="/docs/first-proof">Run this yourself</Link>
          </p>
        </section>

        <section aria-labelledby="learn">
          <h2 id="learn">One idea at a time</h2>
          <ol className="path-list not-prose">
            {of('Learn').map((p) => (
              <li key={p.url}>
                <Link to={`/docs/${p.url}`}>
                  <span className="path-name">{p.name}</span>
                  <span className="path-about">{inline(p.about)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="more" className="not-prose">
          <h2 id="more">When you have a question</h2>
          <ul className="cards">
            {[...of('How do I'), ...site.pages.filter((p) => p.url === 'when-a-proof-fails' || p.url === 'what-a-proof-means')].map((p) => (
              <li key={p.url}>
                <Link to={`/docs/${p.url}`}>
                  <span className="path-name">{p.name}</span>
                  <span className="path-about">{inline(p.about)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="reference" className="not-prose">
          <h2 id="reference">Reference</h2>
          <p className="section-lede">The full rules, as the Rattle repository has them at {site.release}.</p>
          <div className="reference-groups">
            {site.groups
              .filter((g) => g.folded)
              .map((g) => (
                <details key={g.name}>
                  <summary>
                    <span className="path-name">{g.name}</span>
                    <span className="path-about">{g.about}</span>
                  </summary>
                  <ul>
                    {of(g.name).map((p) => (
                      <li key={p.url}>
                        <Link to={`/docs/${p.url}`}>{p.name}</Link>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
          </div>
        </section>

        <p className="independent">
          An independent project by volunteers. Anthropic created Rattle, and neither runs nor endorses this project.
        </p>
      </DocsPage>
    </DocsLayout>
  );
}
