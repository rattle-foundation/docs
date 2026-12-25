import site from '../../generated/site.json';

/** Where the docs begin: the first page of docs.toml. `/` leads there too (scripts/finish.mjs). */
export const START = `/docs/${site.pages[0].url}`;
