// The bar at the top, with the same measures and the same links as rattlefoundation.org.
import { useNotebookLayout } from 'fumadocs-ui/layouts/notebook';
import { Link, useLocation } from 'react-router';
import { Star } from './star';
import { START } from '@/lib/start';
import site from '../../generated/site.json';
import { MAIN_SITE } from '../../site.config.mjs';

/** The bar of a page with a menu: search, theme and, on a phone, the button that opens the menu. */
export default function Header() {
  const { slots } = useNotebookLayout();
  const Search = slots.searchTrigger;
  const Theme = slots.themeSwitch;
  const Sidebar = slots.sidebar;
  const tools = (
    <>
      {Search && <Search.full hideIfDisabled className="search-wide" />}
      {Search && <Search.sm hideIfDisabled className="search-small" />}
      {Theme && <Theme />}
    </>
  );
  const menu = Sidebar && (
    <Sidebar.trigger className="menu-button" aria-label="Menu">
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </Sidebar.trigger>
  );
  return <HeaderBar menu={menu}>{tools}</HeaderBar>;
}

export function HeaderBar({ children, menu }: { children?: React.ReactNode; menu?: React.ReactNode }) {
  const { pathname } = useLocation();
  return (
    <header id="nd-subnav" className="site-header sticky [grid-area:header] top-(--fd-docs-row-1) z-30 layout:[--fd-header-height:--spacing(14)]">
      <div className="site-header-row">
        <a href={MAIN_SITE} className="logo">
          <img className="brand-light" src="/logo.svg" alt="Rattle website" width="1228" height="330" />
          <img className="brand-dark" src="/logo-dark.svg" alt="Rattle website" width="1228" height="330" />
        </a>
        <nav aria-label="Rattle" className="nav-wide">
          <a href={`${MAIN_SITE}/install/`}>Install</a>
          <a href={`${MAIN_SITE}/examples/`}>Examples</a>
          <Link to={START} aria-current={pathname.startsWith('/docs') ? 'page' : undefined}>
            Docs
          </Link>
          <a href={`${MAIN_SITE}/check/`}>Try</a>
        </nav>
        <div className="nav-tools">{children}</div>
        <a className="github starry" href={site.repo} aria-label="Star us on GitHub">
          {/* GitHub's mark, from its Octicons (MIT). */}
          <svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor" aria-hidden="true">
            <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
          </svg>
          <span>Star us</span>
          <Star />
        </a>
        {menu}
      </div>
    </header>
  );
}
