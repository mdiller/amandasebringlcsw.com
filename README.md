# Amanda Sebring, LCSW

Website designed by/for Amanda Sebring for her LCSW private practice.

Very much a WIP at the moment.

## Development

Built with [Astro](https://astro.build/). It outputs plain static HTML (one real page per URL, so
it's search-friendly), and Astro's client router swaps pages in place when you click a link: no full
reload, no flicker, and back/forward still work.

- `src/pages/` - one `.astro` file per page (the URL comes from the file name)
- `src/layouts/Layout.astro` - the shared shell: background, navbar, content box, footer, lightbox
  and the settings panel. Elements marked `transition:persist` stay mounted between pages.
- `src/scripts/core.js` - loads and applies the saved settings (inlined so the first paint is correct)
- `src/scripts/panel.js` - the Tweakpane settings panel, mobile menu, lightbox and scroll reveals
- `src/styles/global.css` - all styles
- `public/` - images and fonts, served as-is

```
npm install
npm run dev      # dev server with live reload at http://localhost:4321
npm run build    # outputs the static site to _site/
npm run preview  # serve the built _site/ locally
```

Per-page scripts have to run on every navigation, not just the first load, so hook into the
`astro:page-load` event (see the contact page for an example).

## Server, contact form and deploy

`server/app.py` (Flask) serves the built site and handles `POST /api/contact`, which emails the form to
Amanda through the Gmail API (`server/gmail_sender.py`; SMTP isn't an option because DigitalOcean blocks it).
Copy `config.example.json` to `secrets/config.json` (git-ignored) and set the from/to addresses. `from` must be
the mailbox the Gmail token belongs to (or one of its aliases). Every secret file, where it comes from and what
goes in it is listed in [docs/secrets.md](docs/secrets.md). If email isn't set up the site still runs and the
contact form says it's unavailable.

### Gmail token (one time, on your PC, in Git Bash)

You need `client_secret.json` (Google Cloud Console: enable the Gmail API, create an OAuth client of type
"Desktop app") in the repo root. Use a venv so the Google packages stay out of your global Python.

```bash
python -m venv .venv
source .venv/Scripts/activate
pip install -r scripts/requirements-gmail.txt

# 1. Sign in as the sending address; saves secrets/gmail_token.json
python scripts/generate_token.py

# 2. Test (the second command sends a real email)
python scripts/test_gmail_creds.py
python scripts/test_gmail_creds.py --to you@example.com

# 3. Copy the tested token to the server (full path, no ~), next to docker-compose.yml
python scripts/generate_token.py --copy-only --host dillerm@lethani --remote-path /home/dillerm/dev/<app-folder>/secrets/gmail_token.json
```

The token is git-ignored and docker-ignored, and docker-compose mounts it read-only at
`/run/secrets/gmail_token.json`. For local dev the server finds it at `secrets/gmail_token.json`.
Logs only ever contain the Gmail message ID or an error type and status, never names, addresses or bodies.

- Dev: `npm run dev` (client, :4321) and `python server/app.py` (server, :8080); Astro proxies `/api` to the server.
  `.claude/launch.json` has both.
- `sites.json` maps hostnames to what they get: `"serve": "site"` is the full website, `"serve": "placeholder"`
  is the "coming soon" page in `server/placeholder/`. Right now the main domain gets the placeholder and
  `wip.` gets the site. To launch, set the main entry to `"site"`. `"settings"` (top level) builds the site with
  or without the settings panel; it applies to the whole build.
  A site with `"indexable": false` (`wip.`) gets a disallow-all `robots.txt` and an `X-Robots-Tag: noindex` header.
- SEO: every page passes `title` and `description` to `Layout.astro`, which adds the canonical URL (always the
  real domain, set as `site` in `astro.config.mjs`) and the social tags. `@astrojs/sitemap` writes
  `sitemap-index.xml` at build time; the server's `robots.txt` links to it for indexable `"site"` hosts.
- Deploy: `sudo docker-compose up -d --build` on the server (lethani has the old v1 `docker-compose`, not
  `docker compose`). It publishes `127.0.0.1:8090` and mounts `secrets/` read-only. The host's nginx
  proxies to it, see `deploy/nginx.example.conf`.

To build for a sub-path, set `SITE_BASE`, e.g. `SITE_BASE=/data/amandatemp/ npm run build`.
`ship.sh` does this and uploads `_site/`. Deploy by uploading the contents of `_site/` to any
static host - there's no server-side runtime required.
