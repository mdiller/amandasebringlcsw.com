// Page behavior that lives for the whole visit: the settings panel (Tweakpane), mobile menu,
// image lightbox and scroll-in reveals. This module runs once; the per-page bits re-run on
// every `astro:page-load` (first load and after each in-page navigation).
//
// Settings state and apply() come from core.js via window.__site.
import { Pane } from 'tweakpane';

const site = window.__site;
const { state, defaults, fonts, systemFonts, images, apply, hooks } = site;
const $ = (id) => document.getElementById(id);

// ---------- Settings panel ----------
const imageOptions = {};
images.forEach((name, i) => {
	imageOptions[`Image ${i + 1}: ` + name.replace(/\.jpg$/, '').replace(/^pexels-/, '')] = name;
});
const fontOptions = {};
fonts.forEach((f) => { fontOptions['TT Chocolates ' + f] = f; });
Object.keys(systemFonts).forEach((f) => { fontOptions[f + ' (built-in)'] = f; });

let bZoom, bTitleCustom;

function buildPane() {
	const mobile = window.matchMedia('(max-width: 700px)').matches;
	const pane = new Pane({ container: $('bgcontrols'), title: 'Settings', expanded: !mobile });
	const folder = (title) => pane.addFolder({ title, expanded: false });

	const fBg = folder('Background');
	fBg.addBinding(state, 'image', { label: 'Image', options: imageOptions });
	fBg.addBinding(state, 'size', { label: 'Fit', options: {
		'Cover (fill, crop)': 'cover', 'Contain (whole image)': 'contain', 'Stretch to fit': '100% 100%',
		'Fit width': '100% auto', 'Fit height': 'auto 100%', 'Original size': 'auto', 'Custom zoom': 'zoom'
	} });
	bZoom = fBg.addBinding(state, 'zoom', { label: 'Zoom %', min: 20, max: 300, step: 5 });
	fBg.addBinding(state, 'x', { label: 'Anchor X %', min: 0, max: 100, step: 1 });
	fBg.addBinding(state, 'y', { label: 'Anchor Y %', min: 0, max: 100, step: 1 });
	fBg.addBinding(state, 'repeat', { label: 'Repeat', options: {
		'None': 'no-repeat', 'Tile': 'repeat', 'Horizontal': 'repeat-x', 'Vertical': 'repeat-y', 'Space': 'space', 'Round': 'round'
	} });
	fBg.addBinding(state, 'flipx', { label: 'Flip H' });
	fBg.addBinding(state, 'flipy', { label: 'Flip V' });
	fBg.addBinding(state, 'shade', { label: 'Darken %', min: 0, max: 90, step: 1 });
	fBg.addBinding(state, 'color', { label: 'Fill color' });

	const fTitle = folder('Title');
	fTitle.addBinding(state, 'font', { label: 'Font', options: fontOptions });
	fTitle.addBinding(state, 'title', { label: 'Size %', min: 50, max: 250, step: 5 });
	fTitle.addBinding(state, 'titleanchor', { label: 'Anchor', options: { 'Left': 'left', 'Center': 'center', 'Right': 'right' } });
	fTitle.addBinding(state, 'titlecolor', { label: 'Color', options: { 'Dark green': 'green', 'White': 'white', 'Custom': 'custom' } });
	bTitleCustom = fTitle.addBinding(state, 'titlecustom', { label: 'Custom color' });
	fTitle.addBinding(state, 'logo', { label: 'Logo size px', min: 0, max: 200, step: 2 });
	fTitle.addBinding(state, 'hidelogo', { label: 'Hide logo' });

	const fNav = folder('Navbar');
	fNav.addBinding(state, 'navfont', { label: 'Font', options: { 'Default (site font)': 'default', ...fontOptions } });
	fNav.addBinding(state, 'nav', { label: 'Links size %', min: 50, max: 250, step: 5 });
	fNav.addBinding(state, 'wholebar', { label: 'Whole bar bg' });

	const fBox = folder('Landing box');
	fBox.addBinding(state, 'anchor', { label: 'Anchor', options: {
		'Top left': 'top-left', 'Top center': 'top-center', 'Top right': 'top-right',
		'Middle left': 'middle-left', 'Center': 'middle-center', 'Middle right': 'middle-right',
		'Bottom left': 'bottom-left', 'Bottom center': 'bottom-center', 'Bottom right': 'bottom-right'
	} });
	fBox.addBinding(state, 'boxx', { label: 'X (vw)', min: -30, max: 30, step: 0.5 });
	fBox.addBinding(state, 'boxy', { label: 'Y (vw)', min: -30, max: 30, step: 0.5 });
	fBox.addBinding(state, 'box', { label: 'Width px', min: 280, max: 1000, step: 10 });
	fBox.addBinding(state, 'boxtext', { label: 'Text size %', min: 50, max: 250, step: 5 });

	const fContent = folder('Content');
	const contentFontOptions = { 'Default (site font)': 'default', ...fontOptions };
	fContent.addBinding(state, 'headingfont', { label: 'Heading font', options: contentFontOptions });
	fContent.addBinding(state, 'textfont', { label: 'Text font', options: contentFontOptions });
	fContent.addBinding(state, 'contenttextsize', { label: 'Text size %', min: 50, max: 200, step: 5 });
	fContent.addBinding(state, 'contentopacity', { label: 'Background opacity %', min: 0, max: 100, step: 1 });
	fContent.addBinding(state, 'cardopacity', { label: 'Card opacity %', min: 0, max: 100, step: 1 });
	fContent.addBinding(state, 'textcolor', { label: 'Text color' });
	fContent.addBinding(state, 'headingcolor', { label: 'Heading color' });
	fContent.addBinding(state, 'boldheadings', { label: 'Bold headings' });
	fContent.addBinding(state, 'modalityheader', { label: 'Modality header bg' });
	fContent.addBinding(state, 'modalityheaderopacity', { label: 'Modality header opacity %', min: 0, max: 100, step: 1 });
	fContent.addBinding(state, 'modalityradius', { label: 'Modality corner radius px', min: 0, max: 60, step: 1 });

	const fGlobal = folder('Global');
	fGlobal.addBinding(state, 'ui', { label: 'UI scale %', min: 50, max: 200, step: 5 });
	fGlobal.addBinding(state, 'noanim', { label: 'No slide-in anim' });
	const copyBtn = pane.addButton({ title: 'Copy settings as JSON' });
	copyBtn.on('click', async () => {
		const json = JSON.stringify(state, null, 2);
		try {
			await navigator.clipboard.writeText(json);
		} catch (e) {
			const ta = document.createElement('textarea');
			ta.value = json;
			document.body.appendChild(ta);
			ta.select();
			document.execCommand('copy');
			ta.remove();
		}
		copyBtn.title = 'Copied!';
		setTimeout(() => { copyBtn.title = 'Copy settings as JSON'; }, 1500);
	});
	pane.addButton({ title: 'Reset all to defaults' }).on('click', () => {
		if (!confirm('Reset all settings to their defaults?')) return;
		Object.assign(state, defaults);
		pane.refresh();
		apply();
	});
	pane.on('change', apply);
	return pane;
}

hooks.push((s) => {
	if (bTitleCustom) bTitleCustom.hidden = s.titlecolor !== 'custom';
	if (bZoom) bZoom.disabled = s.size !== 'zoom';
});

if (window.__siteConfig.settings) buildPane();
apply();

// Tweakpane adds its stylesheet to <head>, and the page navigation replaces <head> contents
// with the new page's. Put the stylesheet back after every swap.
const tweakpaneStyle = document.head.querySelector('style[data-tp-style]');
document.addEventListener('astro:after-swap', () => {
	if (tweakpaneStyle && !tweakpaneStyle.isConnected) document.head.appendChild(tweakpaneStyle);
});

// ---------- Mobile menu ----------
function setMenu(open) {
	const nav = $('landingnav');
	const toggle = $('navtoggle');
	if (!nav || !toggle) return;
	nav.classList.toggle('open', open);
	toggle.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', (e) => {
	if (!(e.target instanceof Element)) return;
	if (e.target.closest('#navtoggle')) setMenu(!$('landingnav').classList.contains('open'));
	else if (e.target.closest('#landingnav .links a')) setMenu(false);
});

// ---------- Lightbox: click a service image to open it, wheel to zoom, click/tap/Esc to close ----------
const lightbox = $('lightbox');
const lightboxImg = lightbox.querySelector('img');
let zoom = 1, baseWidth = 0;
function closeLightbox() {
	lightbox.classList.remove('open');
	lightboxImg.classList.remove('zoomed');
	lightboxImg.style.width = '';
}
document.addEventListener('click', (e) => {
	if (!(e.target instanceof Element)) return;
	const img = e.target.closest('.service-image img');
	if (!img) return;
	lightboxImg.src = img.currentSrc || img.src;
	zoom = 1;
	lightbox.classList.add('open');
	baseWidth = lightboxImg.getBoundingClientRect().width;
});
lightboxImg.addEventListener('load', () => { baseWidth = lightboxImg.getBoundingClientRect().width; });
lightbox.addEventListener('click', closeLightbox);
lightbox.addEventListener('wheel', (e) => {
	e.preventDefault();
	zoom = Math.min(6, Math.max(0.3, zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
	lightboxImg.classList.add('zoomed');
	lightboxImg.style.width = (baseWidth * zoom) + 'px';
}, { passive: false });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });

// ---------- Scroll reveal ----------
const pending = new WeakSet();
const observer = new IntersectionObserver((entries) => {
	entries.forEach((entry) => {
		if (entry.isIntersecting) {
			entry.target.classList.add('is-visible');
			observer.unobserve(entry.target);
			pending.delete(entry.target);
		}
	});
}, { threshold: 0.2 });
function observeReveals() {
	document.querySelectorAll('.reveal').forEach((el) => {
		if (el.classList.contains('is-visible') || pending.has(el)) return;
		pending.add(el);
		observer.observe(el);
	});
}

// ---------- Per page ----------
// The navbar stays mounted across pages, so mark the current page's link ourselves.
function markActiveLink() {
	const here = location.pathname.replace(/\/?$/, '/');
	document.querySelectorAll('#landingnav .links a').forEach((a) => {
		a.classList.toggle('active', new URL(a.href).pathname.replace(/\/?$/, '/') === here);
	});
}
function initPage() {
	setMenu(false);
	closeLightbox();
	markActiveLink();
	observeReveals();
}
document.addEventListener('astro:page-load', initPage);
initPage();
