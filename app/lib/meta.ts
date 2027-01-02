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
    { property: 'og:image', content: `${SITE_URL}/social-2.png` },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: 'Proved. Rattle: write it like Rust, prove that it works.' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ];
}
