import { url } from './url';

// TT Chocolates weights, in the order they appear in the settings panel.
// Files live in public/fonts/tt-chocolates/tt-chocolates-<name, lowercase, dashed>.otf
export const ttFonts = [
	'Extralight', 'Extralight Italic', 'Light', 'Light Italic', 'Regular', 'Italic', 'Medium', 'Medium Italic',
	'Demibold', 'Demibold Italic', 'Bold', 'Bold Italic', 'Extrabold', 'Extrabold Italic',
];

export const ttFontFaceCss = () =>
	ttFonts
		.map((f) => {
			const file = `tt-chocolates-${f.toLowerCase().replace(' ', '-')}.otf`;
			return `@font-face { font-family: "TTC ${f}"; src: url("${url('/fonts/tt-chocolates/' + file)}"); font-display: swap; }`;
		})
		.join('\n');
