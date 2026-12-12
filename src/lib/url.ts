// Links and asset URLs that respect the configured base path (see astro.config.mjs).
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

// Appended to image URLs as ?v=<id> so browsers refetch them after each build.
const BUILD_ID = Date.now();

export const url = (path: string) => base + path;
export const asset = (path: string) => `${base}${path}?v=${BUILD_ID}`;
