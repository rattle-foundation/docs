import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { Link } from 'react-router';
import { layoutOptions } from '@/lib/layout';

export function meta() {
  return [{ title: 'Page not found · Rattle docs' }, { name: 'robots', content: 'noindex' }];
}

export default function NotFound() {
  return (
    <HomeLayout {...layoutOptions()}>
      <div className="missing">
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
      </div>
    </HomeLayout>
  );
}
