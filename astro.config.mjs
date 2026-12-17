import { defineConfig } from 'astro/config';

// Deploying under a sub-path? Build with e.g. SITE_BASE=/data/amandatemp/ (see ship.sh).
const base = process.env.SITE_BASE || '/';

export default defineConfig({
	base,
	// Same output folder the old Eleventy build used, so deploy tooling doesn't change.
	outDir: '_site',
	trailingSlash: 'always',
	build: { format: 'directory' },
	devToolbar: { enabled: false },
	// Listen on all interfaces so the dev server is reachable over the LAN.
	server: { host: true },
});
