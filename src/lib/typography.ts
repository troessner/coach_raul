import { stegaClean } from '@sanity/client/stega';

/**
 * The typefaces and the size steps the Studio can choose between.
 *
 * Closed lists rather than free text. A font-family field someone can type into
 * names a font the visitor's browser has to have — on a site whose own face is
 * self-hosted precisely so no request leaves for a font CDN, that reliably ends
 * in a silent fallback to something nobody picked. Every stack below either is
 * the brand face or resolves to a font the operating system already ships, so
 * nothing new is downloaded and nothing can fail to load.
 *
 * Adding a real webfont is a two-line dev change — an `@fontsource-*` import in
 * Layout.astro and an entry here — not something to leave to a text input.
 */
export const FONT_STACKS = {
	brand: "'Archivo Variable', system-ui, sans-serif",
	system: "system-ui, -apple-system, 'Segoe UI', sans-serif",
	serif: "Georgia, 'Times New Roman', Times, serif",
	mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
} as const;

export type FontChoice = keyof typeof FONT_STACKS;

/**
 * Multipliers, not sizes. Every size they scale is a `clamp()` that already
 * tracks the viewport, so a step here moves the whole responsive curve instead
 * of pinning the text to one number that is wrong on a phone.
 */
export const SIZE_SCALES = {
	small: '0.85',
	medium: '1',
	large: '1.2',
} as const;

export type SizeChoice = keyof typeof SIZE_SCALES;

/**
 * In preview the draft client encodes a document and field id into every string
 * it returns, invisibly, which is what makes the Presentation overlay able to
 * turn rendered text into a click-to-edit target. Harmless in prose; fatal to a
 * lookup, because "brand" plus 160 invisible characters is not a key of
 * FONT_STACKS. Cleaning here rather than at the call sites: these two functions
 * are the only place either value is ever used as a key.
 */
const key = (choice: string | null | undefined): string => (choice ? stegaClean(choice) : '');

/**
 * Both take whatever the CMS holds, including a value from a list entry that
 * has since been renamed or removed, and fall back rather than emitting
 * `undefined` into a style attribute.
 */
export const fontStack = (choice: string | null | undefined): string =>
	FONT_STACKS[key(choice) as FontChoice] ?? FONT_STACKS.brand;

export const sizeScale = (choice: string | null | undefined): string =>
	SIZE_SCALES[key(choice) as SizeChoice] ?? SIZE_SCALES.medium;

/**
 * The two roles the page has: the display face every heading uses, and the
 * prose under them. Not one pair per section — twenty radios in the Studio, and
 * every block free to disagree with the one above it, is a control panel for
 * making the page incoherent.
 *
 * Nav links, buttons and the wordmark take the body face along with everything
 * else, but not its size step: their size is layout, not reading comfort, and a
 * nav that grows a fifth wraps onto two lines over the hero.
 */
export interface Typography {
	headingFont: string | null;
	headingSize: string | null;
	bodyFont: string | null;
	bodySize: string | null;
}

/** The four custom properties, ready for a style attribute on <html>. */
export const typographyStyle = (t: Typography): string =>
	[
		`--font-heading: ${fontStack(t.headingFont)}`,
		`--heading-scale: ${sizeScale(t.headingSize)}`,
		`--font-body: ${fontStack(t.bodyFont)}`,
		`--body-scale: ${sizeScale(t.bodySize)}`,
	].join('; ');
