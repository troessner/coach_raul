/**
 * The contact links the footer builds from the operator's phone number.
 *
 * The operator's details themselves live in the CMS — see the `operator`
 * singleton in src/sanity/schemaTypes/operator.ts — so that the Impressum, the
 * Datenschutzerklärung and the footer all read one document and cannot drift
 * apart. Only the two transforms stay here: they are pure, and they are what a
 * wrong number silently breaks.
 */

/**
 * `tel:` wants the number without spaces; `wa.me` wants bare digits, no `+`.
 * Both only work if the number is stored in international format (+49 …), so a
 * German number written as `030 …` produces a dead WhatsApp link. The operator
 * schema rejects a number that does not start with `+` for that reason.
 *
 * The `(0)` in the common German `+49 (0)30 …` form is a trunk prefix that is
 * only dialled domestically — keeping it would send the call to the wrong
 * number, so it is dropped before the digits are collected.
 *
 * These assume Raul's WhatsApp sits on the same number as his phone. Split the
 * operator's `phone` into two fields if that turns out not to be true.
 */
export const telHref = (phone: string) => `tel:${phone.replace(/\(0\)/, '').replace(/\s/g, '')}`;

export const whatsAppHref = (phone: string) => `https://wa.me/${phone.replace(/\(0\)/, '').replace(/\D/g, '')}`;

/**
 * Whether these two are worth turning into links at all.
 *
 * The operator document is seeded with loud `TODO:` placeholders and the
 * Studio refuses to publish a real value over them until it validates — so
 * between seeding and launch the footer holds strings that are not an email
 * and not a number. `mailto:TODO: E-Mail-Adresse` opens a compose window
 * addressed to nothing, and `whatsAppHref` strips every non-digit, which turns
 * a placeholder into `https://wa.me/` — WhatsApp's homepage. That one is the
 * reason this exists: it does not fail visibly, it just quietly goes somewhere
 * else, so it reads as working to anyone checking the page.
 *
 * The same shape as the schema's own rules, deliberately. The schema stops a
 * bad value being published; this stops one that is already stored from
 * rendering as a link. A label typed in front of the value — "Phone: +49…" —
 * fails both.
 */
export const isEmailAddress = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export const isDiallable = (phone: string) => phone.trim().startsWith('+') && phone.replace(/\D/g, '').length >= 9;
