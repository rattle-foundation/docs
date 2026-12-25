import { index, route, type RouteConfig } from '@react-router/dev/routes';
import site from '../generated/site.json';

// One route for each page rather than "docs/*": an address without a page is then the 404 page
// for the router too, as it is for the server.
export default [
  index('routes/home.tsx'),
  ...site.pages.map((p) => route(`docs/${p.url}`, 'routes/docs.tsx', { id: `docs/${p.url}` })),
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig;
