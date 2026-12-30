// Settings core: loads the saved settings and applies them to the page.
//
// This is plain (non-module) JS that Layout.astro inlines at the end of <body>, so it runs
// before the first paint and the page never flashes unstyled. The settings panel
// (panel.js) builds on `window.__site`.
//
// Layout.astro defines `window.__siteConfig` = { base, images, defaultImage, ttFonts } first.
(function () {
	if (window.__site) return;
	const cfg = window.__siteConfig;
	const images = cfg.images;
	const fonts = cfg.ttFonts;
	const imageBase = cfg.base + '/images/background/';

	const defaults = {
		image: cfg.defaultImage, size: 'cover', zoom: 100, x: 17, y: 7,
		repeat: 'no-repeat', shade: 9, title: 145, logo: 72, ui: 105, nav: 140, anchor: 'bottom-left', boxx: 3, boxy: 3, boxtext: 120, box: 780, font: 'Georgia', color: '#222222', flipx: true, hidelogo: true, flipy: false, titleanchor: 'right', titlecolor: 'green', titlecustom: '#2b3f33', wholebar: false, contentopacity: 80, cardopacity: 60, textcolor: '#dcdcdc', headingcolor: '#ffffff', noanim: true, modalityheader: '#000000', modalityheaderopacity: 30, modalityradius: 16, headingfont: 'Palatino', textfont: 'Garamond', navfont: 'Palatino', contenttextsize: 120, boldheadings: false
	};
	const systemFonts = {
		'Arial': 'Arial, sans-serif', 'Helvetica': 'Helvetica, Arial, sans-serif', 'Verdana': 'Verdana, sans-serif',
		'Tahoma': 'Tahoma, sans-serif', 'Trebuchet MS': '"Trebuchet MS", sans-serif', 'Segoe UI': '"Segoe UI", sans-serif',
		'Calibri': 'Calibri, sans-serif', 'Georgia': 'Georgia, serif', 'Times New Roman': '"Times New Roman", Times, serif',
		'Palatino': '"Palatino Linotype", Palatino, serif', 'Garamond': 'Garamond, serif', 'Courier New': '"Courier New", monospace',
		'Impact': 'Impact, sans-serif', 'Comic Sans MS': '"Comic Sans MS", cursive',
		'Generic Sans-serif': 'sans-serif', 'Generic Serif': 'serif', 'Generic Monospace': 'monospace', 'Generic Cursive': 'cursive'
	};

	const $ = (id) => document.getElementById(id);
	let state = { ...defaults };
	// With the settings panel disabled (PUBLIC_SETTINGS=false) everyone gets the defaults and nothing is read from or saved to localStorage
	if (cfg.settings) {
		try { state = { ...defaults, ...JSON.parse(localStorage.getItem('bgState') || '{}') }; } catch (e) {}
	}
	if (!images.includes(state.image)) state.image = defaults.image;
	const validFont = (f) => f === 'default' || fonts.includes(f) || f in systemFonts;
	const fontCss = (f) => systemFonts[f] || `"TTC ${f}", Arial, sans-serif`;
	if (!validFont(state.font) || state.font === 'default') state.font = defaults.font;
	if (!validFont(state.headingfont)) state.headingfont = defaults.headingfont;
	if (!validFont(state.textfont)) state.textfont = defaults.textfont;
	if (!validFont(state.navfont)) state.navfont = defaults.navfont;

	// Callbacks run at the end of every apply() (the settings panel uses one to enable/disable controls)
	const hooks = [];

	function apply() {
		// Looked up each time (not cached) because the page navigation can swap these elements
		const bg = $('bg');
		const shade = $('bgshade');
		const root = document.documentElement;
		root.classList.toggle('no-anim', state.noanim);
		bg.style.backgroundImage = `url("${imageBase}${state.image}")`;
		bg.style.backgroundSize = state.size === 'zoom' ? `${state.zoom}% auto` : state.size;
		bg.style.backgroundPosition = `${state.x}% ${state.y}%`;
		bg.style.backgroundRepeat = state.repeat;
		bg.style.backgroundColor = state.color;
		bg.style.transform = `scale(${state.flipx ? -1 : 1}, ${state.flipy ? -1 : 1})`;
		shade.style.background = `rgba(0, 0, 0, ${state.shade / 100})`;
		root.style.setProperty('--title-font', fontCss(state.font));
		const [av, ah] = state.anchor.split('-');
		const heroEl = $('hero');
		if (heroEl) {
			const hero = heroEl.style;
			hero.left = hero.right = hero.top = hero.bottom = 'auto';
			let tx = 0, ty = 0;
			if (ah === 'left') hero.left = state.boxx + 'vw';
			else if (ah === 'right') hero.right = state.boxx + 'vw';
			else { hero.left = `calc(50% + ${state.boxx}vw)`; tx = -50; }
			if (av === 'top') hero.top = state.boxy + 'vw';
			else if (av === 'bottom') hero.bottom = state.boxy + 'vw';
			else { hero.top = `calc(50% + ${state.boxy}vw)`; ty = -50; }
			hero.transform = `translate(${tx}%, ${ty}%)`;
		}
		$('landingnav').classList.toggle('hidelogo', state.hidelogo);
		$('landingnav').classList.toggle('wholebar', state.wholebar);
		$('landingnav').dataset.title = state.titleanchor;
		root.style.setProperty('--title-color', state.titlecolor === 'white' ? '#ffffff' : state.titlecolor === 'custom' ? state.titlecustom : '#2b3f33');
		root.style.setProperty('--content-opacity', state.contentopacity / 100);
		root.style.setProperty('--card-opacity', state.cardopacity / 100);
		root.style.setProperty('--content-text', state.textcolor);
		root.style.setProperty('--content-heading', state.headingcolor);
		root.style.setProperty('--modality-radius', state.modalityradius + 'px');
		root.style.setProperty('--content-text-scale', state.contenttextsize / 100);
		root.style.setProperty('--content-heading-weight', state.boldheadings ? 700 : 400);
		for (const [prop, key] of [['--content-heading-font', 'headingfont'], ['--content-text-font', 'textfont'], ['--nav-font', 'navfont']]) {
			if (state[key] === 'default') root.style.removeProperty(prop);
			else root.style.setProperty(prop, fontCss(state[key]));
		}
		const mh = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(state.modalityheader);
		root.style.setProperty('--modality-header-bg', mh
			? `rgba(${parseInt(mh[1], 16)}, ${parseInt(mh[2], 16)}, ${parseInt(mh[3], 16)}, ${state.modalityheaderopacity / 100})`
			: state.modalityheader);
		root.style.setProperty('--nav-scale', state.nav / 100);
		root.style.setProperty('--ui', state.ui / 100);
		root.style.setProperty('--boxtext-scale', state.boxtext / 100);
		root.style.setProperty('--title-scale', state.title / 100);
		root.style.setProperty('--logo-size', state.logo);
		root.style.setProperty('--box-width', state.box);
		hooks.forEach((fn) => fn(state));
		if (cfg.settings) {
			try { localStorage.setItem('bgState', JSON.stringify(state)); } catch (e) {}
		}
	}

	// Below 1750px (but not mobile, which uses the hamburger menu) the navbar scales down with the viewport width.
	function fitNav() {
		const w = document.documentElement.clientWidth;
		document.documentElement.style.setProperty('--nav-fit', w < 1750 && w > 700 ? w / 1750 : 1);
	}
	window.addEventListener('resize', fitNav);

	window.__site = { state, defaults, fonts, systemFonts, images, apply, hooks };
	apply();
	fitNav();

	// Navigating between pages swaps the <html> element's attributes, which wipes the theme
	// variables set above. Re-apply right after the swap, before the new page is painted.
	document.addEventListener('astro:after-swap', () => { apply(); fitNav(); });
})();
