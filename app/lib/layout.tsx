import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { CHAT_URL, DOCS_REPO, MAIN_SITE } from '../../site.config.mjs';

export function layoutOptions(): BaseLayoutProps {
  return {
    nav: {
      url: '/',
      title: (
        <span className="brand">
          <img className="brand-light" src="/logo.svg" alt="Rattle" width="112" height="31" />
          <img className="brand-dark" src="/logo-dark.svg" alt="Rattle" width="112" height="31" />
          <span className="brand-docs">Docs</span>
        </span>
      ),
    },
    links: [
      { text: 'Rattle website', url: MAIN_SITE, external: true },
      { text: 'Discord', url: CHAT_URL, external: true },
    ],
    githubUrl: DOCS_REPO,
  };
}
