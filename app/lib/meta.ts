import { SITE_URL } from '../../site.config.mjs';

/** Title, description, canonical address and the preview of a shared link. */
export function meta(title: string, description: string, path: string) {
  const url = SITE_URL + path;
  return [
    { title },
    { name: 'description', content: description },
    { tagName: 'link', rel: 'canonical', href: url },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: 'Rattle documentation' },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { property: 'og:image', content: `${SITE_URL}/social.png` },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: 'The Rattle logo, a coiled rattlesnake' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ];
}
