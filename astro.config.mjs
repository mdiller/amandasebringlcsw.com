import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Deploying under a sub-path? Build with e.g. SITE_BASE=/data/amandatemp/ (see ship.sh).
const base = process.env.SITE_BASE || '/';

export default defineConfig({
	// The real domain: used for canonical URLs, og:url and the sitemap
	site: 'https://amandasebringlcsw.com',
	base,
	integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
	// Same output folder the old Eleventy build used, so deploy tooling doesn't change.
	outDir: '_site',
	trailingSlash: 'always',
	build: { format: 'directory' },
	devToolbar: { enabled: false },
	// Listen on all interfaces so the dev server is reachable over the LAN.
	server: { host: true },
	// In dev, /api/* goes to the Python server (server/app.py) running on :8080
	vite: { server: { proxy: { '/api': 'http://127.0.0.1:8080' } } },
});
