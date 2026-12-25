import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import Header from '../components/header';
import site from '../../generated/site.json';
import { START } from './start';
import { CHAT_URL, MAIN_SITE } from '../../site.config.mjs';

export function layoutOptions() {
  return {
    nav: {
      mode: 'top' as const,
      url: START,
      title: <span className="brand-docs">Rattle Docs</span>,
    },
    // The bar at the top is our own; these show in the menu of a phone.
    links: [
      { text: 'Rattle website', url: MAIN_SITE, external: true },
      { text: 'GitHub', url: site.repo, external: true },
      { text: 'Discord', url: CHAT_URL, external: true },
    ] satisfies BaseLayoutProps['links'],
    slots: { header: Header },
    sidebar: { collapsible: false },
  };
}
