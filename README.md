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

To build for a sub-path, set `SITE_BASE`, e.g. `SITE_BASE=/data/amandatemp/ npm run build`.
`ship.sh` does this and uploads `_site/`. Deploy by uploading the contents of `_site/` to any
static host - there's no server-side runtime required.
