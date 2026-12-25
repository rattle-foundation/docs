import { Link } from 'react-router';
import { HeaderBar } from '@/components/header';

export function meta() {
  return [{ title: 'Page not found · Rattle docs' }, { name: 'robots', content: 'noindex' }];
}

export default function NotFound() {
  return (
    <>
      <HeaderBar />
      <main className="missing">
        <h1>Page not found</h1>
        <p>There is no page at this address. It may have moved with a release.</p>
        <div className="actions">
          <Link className="button primary" to="/">
            See all pages
          </Link>
          <Link className="button" to="/docs/first-proof">
            Write your first proof
          </Link>
        </div>
      </main>
    </>
  );
}
