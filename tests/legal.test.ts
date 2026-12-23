import { describe, expect, it } from 'vitest';
import { isDiallable, isEmailAddress, telHref, whatsAppHref } from '../src/legal';

/**
 * A wrong number here produces a link that looks fine and silently goes
 * nowhere, so the two transforms are worth pinning down.
 */
describe('contact links', () => {
	const berlin = '+49 30 1234567';

	it('strips spaces for tel: but keeps the leading plus', () => {
		expect(telHref(berlin)).toBe('tel:+49301234567');
	});

	it('reduces the number to bare digits for wa.me', () => {
		// wa.me rejects a "+" and anything else that is not a digit.
		expect(whatsAppHref(berlin)).toBe('https://wa.me/49301234567');
	});

	it('survives the punctuation people actually write numbers with', () => {
		// The "(0)" is a domestic trunk prefix — dialling it internationally fails.
		expect(telHref('+49 (0)30 123-4567')).toBe('tel:+4930123-4567');
		expect(whatsAppHref('+49 (0)30 / 123-4567')).toBe('https://wa.me/49301234567');
	});
});

/**
 * The values these guard against are not hypothetical: the live footer has
 * been serving `mailto:TODO: E-Mail-Adresse` and `https://wa.me/` since the
 * dataset was seeded.
 */
describe('values worth linking', () => {
	it('rejects the seeded placeholders', () => {
		expect(isEmailAddress('TODO: E-Mail-Adresse')).toBe(false);
		expect(isDiallable('TODO: Telefonnummer')).toBe(false);
	});

	it('rejects a value with its own field label typed in front of it', () => {
		// What Raul actually typed into the Studio, and what the schema then
		// refused to publish — so both forms can be in the dataset at once.
		expect(isEmailAddress('E-Mail: coachraulpayares@gmail.com')).toBe(false);
		expect(isDiallable('Phone: +491777980694')).toBe(false);
	});

	it('rejects a number that is not in international format', () => {
		// wa.me would read "030 1234567" as a number in some other country.
		expect(isDiallable('030 1234567')).toBe(false);
	});

	it('rejects a number too short to be one', () => {
		expect(isDiallable('+49 30')).toBe(false);
	});

	it('accepts what the schema accepts', () => {
		expect(isEmailAddress('coachraulpayares@gmail.com')).toBe(true);
		expect(isDiallable('+49 177 7980694')).toBe(true);
		expect(isDiallable('+49 (0)30 123-4567')).toBe(true);
	});
});
