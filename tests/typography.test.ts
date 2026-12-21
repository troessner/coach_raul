import { describe, expect, it } from 'vitest';
import { FONT_STACKS, fontStack, SIZE_SCALES, sizeScale, typographyStyle } from '../src/lib/typography';

describe('fontStack', () => {
	it('maps a stored choice to a real font stack', () => {
		expect(fontStack('serif')).toBe(FONT_STACKS.serif);
	});

	it('falls back to the brand face for anything it does not know', () => {
		// The values come from a CMS, which means they outlive the list they were
		// chosen from: a renamed option, a hand-edited document, a field absent
		// from an older draft. The alternative is `undefined` interpolated into a
		// style attribute, which is a broken declaration rather than a default.
		for (const choice of ['helvetica', '', null, undefined]) {
			expect(fontStack(choice)).toBe(FONT_STACKS.brand);
		}
	});
});

describe('sizeScale', () => {
	it('maps a stored choice to a multiplier', () => {
		expect(sizeScale('large')).toBe(SIZE_SCALES.large);
	});

	it('falls back to 1, which leaves the stylesheet as written', () => {
		expect(sizeScale('enormous')).toBe('1');
		expect(sizeScale(null)).toBe('1');
	});

	it('scales in both directions around medium', () => {
		// A guard against an edit that makes every step larger than the default
		// and quietly grows the page.
		expect(Number(SIZE_SCALES.small)).toBeLessThan(1);
		expect(Number(SIZE_SCALES.medium)).toBe(1);
		expect(Number(SIZE_SCALES.large)).toBeGreaterThan(1);
	});
});

describe('typographyStyle', () => {
	it('emits the four properties the stylesheet reads', () => {
		const style = typographyStyle({
			headingFont: 'serif',
			headingSize: 'large',
			bodyFont: 'mono',
			bodySize: 'small',
		});

		expect(style).toContain(`--font-heading: ${FONT_STACKS.serif}`);
		expect(style).toContain(`--heading-scale: ${SIZE_SCALES.large}`);
		expect(style).toContain(`--font-body: ${FONT_STACKS.mono}`);
		expect(style).toContain(`--body-scale: ${SIZE_SCALES.small}`);
	});

	it('emits usable declarations for a document that has none of it', () => {
		// An older document, or a draft written before these fields existed. The
		// failure this prevents is `--font-body: undefined`, which is not a
		// fallback — it is a declaration the browser drops, leaving whichever
		// face the element would have inherited.
		const style = typographyStyle({ headingFont: null, headingSize: null, bodyFont: null, bodySize: null });

		expect(style).not.toContain('undefined');
		expect(style).toContain(`--font-body: ${FONT_STACKS.brand}`);
		expect(style).toContain('--body-scale: 1');
	});
});
