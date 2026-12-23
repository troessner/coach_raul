import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import reactRenderer from '@astrojs/react/server.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { PageContent } from '../src/lib/sanity';
import { vercelStegaCombine } from '@vercel/stega';
import { whatsAppHref } from '../src/legal';

/**
 * The home page renders per request now, so there is no dist/index.html to read.
 * It is rendered here instead, against a fixture that stands in for Sanity —
 * which also means these assertions never touch the network or need credentials.
 *
 * The fixture deliberately uses the same example.com placeholders the seed
 * script writes, so the launch gate below describes the real current state.
 */
const content: PageContent = {
	settings: {
		heroTitleLines: ['Get stronger', 'Get healthier'],
		heroSubLines: ['I offer personal & group training', 'designed to help you get'],
		heroImage: {
			_type: 'image',
			asset: { _ref: 'image-hero-2000x1200-png' },
			alt: 'Coach Raul Payares training with a client',
		},
		portraitImage: {
			_type: 'image',
			asset: { _ref: 'image-portrait-908x1210-png' },
			alt: 'Raul Payares with a slam ball on the Spree',
		},
		bioParagraphs: ['Hi,', "I'm Raul Payares, originally from Colombia and now based in Berlin."],
		aboutHeadingLines: ['Meet', 'Coach Raul Payares'],
		headingFont: 'brand',
		headingSize: 'medium',
		bodyFont: 'brand',
		bodySize: 'medium',
		// The common case: no section backgrounds, so every section stays on --bg.
		aboutBackground: null,
		servicesBackground: null,
		storiesBackground: null,
		servicesHeading: 'Service',
		// Deliberately not the query's fallback: a label left hardcoded in the
		// markup would match that and pass.
		servicesCtaLabel: 'Start now',
		// Off, as it is on the live site: the challenge copy, photos and pricing
		// link are Raul's to supply, and the section waits for them.
		challengeHeading: null,
		challengeBody: null,
		challengeCtaLabel: 'Get started',
		challengeUrl: null,
		storiesHeading: 'Success stories',
		connectHeading: 'Stay connected',
	},
	operator: {
		name: 'Raul Payares',
		street: 'Beispielstraße 1',
		city: '10115 Berlin',
		country: 'Deutschland',
		footerLocation: 'Berlin, Deutschland',
		phone: '+49 30 1234567',
		email: 'raul@example.com',
		vatId: null,
	},
	services: [
		{ title: 'Personal Training', body: 'One-on-one sessions.', href: 'https://example.com/pending-stripe' },
		{ title: 'Nutrition Coaching', body: 'Personalized guidance.', href: 'https://example.com/pending-stripe' },
	],
	testimonials: [
		{
			quote: 'It worked.',
			name: 'Client name',
			// Enough of a Sanity image reference for the URL builder to accept it.
			photo: { _type: 'image', asset: { _ref: 'image-abc-800x1200-png' }, alt: 'Client name' },
		},
	],
	transformations: [],
	socials: [{ network: 'instagram', label: 'Instagram', href: 'https://example.com/pending-instagram' }],
};

/**
 * What getPageContent returns for the next render. Swapped in beforeAll so the
 * sparse case below can be rendered by the same mock.
 */
let current: PageContent = content;

vi.mock('../src/lib/sanity', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../src/lib/sanity')>().catch(() => null);

	return {
		// Re-exported so the page's own imports resolve; the queries are replaced.
		DRAFT_COOKIE: 'sanity-draft-mode',
		// Mirrors the real null-for-missing-source contract, which is the whole
		// point of the sparse render below.
		imageUrl: (source: unknown, width: number) =>
			source ? `https://cdn.sanity.io/images/p/production/abc.png?w=${width}` : null,
		getPageContent: async () => current,
		...(actual ? {} : {}),
	};
});

let html = '';
let previewHtml = '';
let sparseHtml = '';
let backgroundHtml = '';
let typographyHtml = '';
let challengeHtml = '';
let withoutUrl = '';
let placeholderContact = '';
let stegaHtml = '';
let response: Response;

beforeAll(async () => {
	// Layout.astro derives the canonical URL from Astro.site, which the
	// container does not inherit from astro.config.mjs.
	const container = await AstroContainer.create({ astroConfig: { site: 'https://coach-raul.test' } });
	// The preview overlay is a `client:only="react"` island. The container
	// resolves that directive against its registered renderers, so without these
	// two the preview render throws NoMatchingRenderer instead of asserting.
	container.addServerRenderer({ name: '@astrojs/react', renderer: reactRenderer });
	container.addClientRenderer({ name: '@astrojs/react', entrypoint: '@astrojs/react/client.js' });
	const { default: Index } = await import('../src/pages/index.astro');

	html = await container.renderToString(Index, { request: new Request('https://coach-raul.test/') });
	response = await container.renderToResponse(Index, { request: new Request('https://coach-raul.test/') });
	// index.astro reads this cookie directly, so setting it is all preview mode
	// needs here — /api/draft/enable's secret check is a separate route's job.
	previewHtml = await container.renderToString(Index, {
		request: new Request('https://coach-raul.test/', { headers: { cookie: 'sanity-draft-mode=true' } }),
	});

	// Every optional field absent, exactly as a document written before those
	// fields existed comes back — including a draft that shadows a complete
	// published document in preview. The arrays are empty rather than
	// undefined because the GROQ query coalesces them.
	current = {
		...content,
		settings: {
			...content.settings,
			heroTitleLines: [],
			heroSubLines: [],
			heroImage: null,
			portraitImage: null,
			bioParagraphs: [],
			aboutHeadingLines: [],
		},
		operator: { ...content.operator, footerLocation: null },
		testimonials: [{ ...content.testimonials[0], photo: null }],
	};
	sparseHtml = await container.renderToString(Index, { request: new Request('https://coach-raul.test/') });

	// One section given a background, the rest left without one.
	current = {
		...content,
		settings: {
			...content.settings,
			aboutBackground: { _type: 'image', asset: { _ref: 'image-bg-2000x1200-png' } },
		},
	};
	backgroundHtml = await container.renderToString(Index, { request: new Request('https://coach-raul.test/') });

	// Typography other than the fixture's, so the assertion below fails if any
	// of it is spelled into the stylesheet rather than read from the setting.
	current = {
		...content,
		settings: { ...content.settings, bodySize: 'small', bodyFont: 'serif', headingSize: 'large' },
	};
	typographyHtml = await container.renderToString(Index, { request: new Request('https://coach-raul.test/') });

	// The challenge section once Raul has filled it in: copy, a pricing link and
	// two people — one of whom has only half a before-and-after.
	current = {
		...content,
		settings: {
			...content.settings,
			challengeHeading: '90-Day Transformation Challenge',
			challengeBody: 'Ninety days, start to finish.',
			challengeCtaLabel: 'See the plan',
			challengeUrl: 'https://example.com/pending-challenge-plan',
		},
		transformations: [
			{
				name: 'Mani',
				before: { _type: 'image', asset: { _ref: 'image-m1-800x1000-png' }, alt: 'Mani before' },
				after: { _type: 'image', asset: { _ref: 'image-m2-800x1000-png' }, alt: 'Mani after' },
			},
			{
				name: 'Half a pair',
				before: { _type: 'image', asset: { _ref: 'image-h1-800x1000-png' }, alt: 'Before' },
				after: null,
			},
		],
	};
	challengeHtml = await container.renderToString(Index, { request: new Request('https://coach-raul.test/') });

	// Heading written, pricing link not yet — the state between "I have the
	// copy" and "I have somewhere to send them".
	current = {
		...content,
		settings: { ...content.settings, challengeHeading: '90-Day Transformation Challenge', challengeUrl: null },
	};
	withoutUrl = await container.renderToString(Index, { request: new Request('https://coach-raul.test/') });

	// The operator document exactly as the live dataset holds it: seeded
	// placeholders published, and the values Raul typed sitting in a draft the
	// schema will not let him publish because he put the field labels in front
	// of them. Both shapes reach the page; neither makes a usable link.
	current = {
		...content,
		operator: { ...content.operator, email: 'E-Mail: raul@example.com', phone: 'TODO: Telefonnummer' },
	};
	placeholderContact = await container.renderToString(Index, { request: new Request('https://coach-raul.test/') });

	// What the draft client actually returns in preview: every string carries an
	// invisible document and field id. The page has to survive it — and a value
	// it uses as a key has to be cleaned before the lookup.
	const encoded = (value: string) => vercelStegaCombine(value, { origin: 'sanity.io', href: '/studio' });

	current = {
		...content,
		settings: { ...content.settings, bodyFont: encoded('serif'), bodySize: encoded('large') },
		socials: [
			{ ...content.socials[0], network: encoded('instagram') },
			{ ...content.socials[0], network: 'myspace', label: 'MySpace' },
		],
	};
	stegaHtml = await container.renderToString(Index, { request: new Request('https://coach-raul.test/') });
	current = content;
});

describe('rendered home page', () => {
	it('has exactly one h1', () => {
		expect(html.match(/<h1[\s>]/g) ?? []).toHaveLength(1);
	});

	it('gives every image an alt attribute', () => {
		// A decorative image is emitted as a bare `alt`, which is valid and still passes.
		const withoutAlt = (html.match(/<img\b[^>]*>/g) ?? []).filter((tag) => !/\salt[=\s>]/.test(tag));
		expect(withoutAlt).toEqual([]);
	});

	it('leaves no anchor without an href', () => {
		const hrefless = (html.match(/<a\b[^>]*>/g) ?? []).filter((tag) => !/\shref=/.test(tag));
		expect(hrefless).toEqual([]);
	});

	it('links to the Impressum and the Datenschutzerklärung', () => {
		// Both have to be reachable from the home page — § 5 DDG, Art. 13 DSGVO.
		// The trailing slash matters: without it the host answers 307, not 200.
		expect(html).toContain('href="/impressum/"');
		expect(html).toContain('href="/datenschutz/"');
	});

	it('offers a reachable way to make contact', () => {
		expect(html).toContain('href="mailto:');
		expect(html).toContain('href="tel:');
		expect(html).toContain('href="https://wa.me/');
	});

	it('takes every section heading from the CMS', () => {
		// Hardcoding one of these would render identically today and then ignore
		// every edit Raul makes, which is the failure the whole change exists to
		// prevent — so the assertion is that each heading is inside its section,
		// not merely somewhere on the page.
		const section = (id: string) => html.slice(html.indexOf(`id="${id}"`));

		expect(section('about')).toContain(content.settings.aboutHeadingLines[1]);
		expect(section('services')).toContain(content.settings.servicesHeading);
		expect(section('reviews')).toContain(content.settings.storiesHeading);
		expect(section('contact')).toContain(content.settings.connectHeading);
	});

	it('takes the typography from the CMS, on the element everything inherits from', () => {
		// The stylesheet can only act on custom properties that actually reach
		// the page, and <html> is what makes them reach every section at once
		// rather than the one block they were set on.
		expect(html).toContain("--font-body: 'Archivo Variable'");
		expect(html).toContain('--body-scale: 1');

		expect(typographyHtml).toMatch(/<html[^>]*--font-body: Georgia/);
		expect(typographyHtml).toMatch(/<html[^>]*--body-scale: 0\.85/);
		expect(typographyHtml).toMatch(/<html[^>]*--heading-scale: 1\.2/);
	});

	it('renders the CMS content it was given', () => {
		// Proves the page is actually reading the query result rather than
		// anything left hardcoded behind it.
		expect(html).toContain('Personal Training');
		expect(html).toContain('Get stronger');
	});

	it('leaves the 90-day challenge section off the page until it has a heading', () => {
		// The copy, the photos and the pricing link are Raul's. Rendering an
		// empty band in the meantime puts a hole in the page he cannot see the
		// cause of; the heading is the one switch that controls all of it.
		expect(html).not.toContain('id="challenge"');
		expect(html).not.toContain('class="transformation-grid"');
	});

	it('renders the 90-day challenge from the CMS once the heading is set', () => {
		const section = challengeHtml.slice(challengeHtml.indexOf('id="challenge"'), challengeHtml.indexOf('id="reviews"'));

		expect(section).toContain('90-Day Transformation Challenge');
		expect(section).toContain('Ninety days, start to finish.');
		// Data flow, not configuration: a label or URL left in the markup would
		// render perfectly and ignore every edit made in the Studio.
		expect(section).toContain('href="https://example.com/pending-challenge-plan"');
		expect(section).toContain('See the plan');
		// Below the services it describes, above the reviews.
		expect(challengeHtml.indexOf('id="services"')).toBeLessThan(challengeHtml.indexOf('id="challenge"'));
	});

	it('drops a before-and-after that is missing one of its two photos', () => {
		// Half a pair is a photo of someone, not a result. It says "before"
		// beside nothing and implies the rest.
		const section = challengeHtml.slice(challengeHtml.indexOf('id="challenge"'), challengeHtml.indexOf('id="reviews"'));

		expect(section).toContain('Mani');
		expect(section).not.toContain('Half a pair');
		expect(section.match(/>Before</g) ?? []).toHaveLength(1);
		expect(section.match(/>After</g) ?? []).toHaveLength(1);
	});

	it('hides the challenge button rather than pointing it nowhere', () => {
		// The heading can be filled in before the pricing page exists.
		expect(withoutUrl).toContain('id="challenge"');
		expect(withoutUrl).not.toContain('See the plan');
	});

	it('embeds no third-party frame', () => {
		// An embedded iframe fetches on page load and hands every visitor's IP to
		// a third party before they chose to go there — the same exposure the
		// self-hosted font exists to avoid. If the intro video lands as a bare
		// iframe, this is meant to fail.
		expect(html).not.toMatch(/<iframe/);
	});

	it('labels every service button from the CMS', () => {
		// One setting, four cards: the loop has to pass it down rather than each
		// card carrying the word in its own markup.
		const section = html.slice(html.indexOf('id="services"'), html.indexOf('id="reviews"'));
		const labels = [...section.matchAll(/<a\b[^>]*class="cta"[^>]*>([^<]*)</g)].map((m) => m[1].trim());

		expect(labels.length).toBe(content.services.length);
		expect(new Set(labels)).toEqual(new Set([content.settings.servicesCtaLabel]));
	});

	it('survives the invisible ids the draft client adds to every string', () => {
		// The failure this exists for: `icons[network]` missed on a key carrying a
		// stega payload, reading `.box` off the miss threw, and the whole draft
		// render died — a blank Presentation pane and "unable to connect to
		// visual editing" for a document that was perfectly fine.
		expect(stegaHtml).toContain('</html>');

		const socials = stegaHtml.slice(stegaHtml.indexOf('<ul class="socials"'));
		// The Instagram glyph as the ordinary render draws it: the fixture has one
		// profile, so it is the first path in that list.
		const instagramPath = html.slice(html.indexOf('<ul class="socials"')).match(/<path d="([^"]+)"/)?.[1];

		// The encoded network still finds its glyph; the unknown one is skipped
		// rather than rendered as an empty circle or thrown on.
		expect(instagramPath).toBeTruthy();
		expect(socials).toContain(instagramPath);
		expect(socials.slice(0, socials.indexOf('</ul>')).match(/<svg/g) ?? []).toHaveLength(3);
	});

	it('reads a stega-encoded typography choice as the choice it encodes', () => {
		// Not merely "does not crash": an uncleaned key falls through to the
		// brand face, so preview would silently show a different font from the
		// published page it is previewing.
		expect(stegaHtml).toMatch(/<html[^>]*--font-body: Georgia/);
		expect(stegaHtml).toMatch(/<html[^>]*--body-scale: 1\.2/);
	});

	it('builds the footer mail and WhatsApp icons from the operator document', () => {
		// Not `social` documents: a wa.me URL re-typed in the Studio is free to
		// drift from the number in the Impressum, which is the mistake legal.ts
		// exists to prevent. Both icons therefore have to be derived here.
		const socials = html.slice(html.indexOf('<ul class="socials"'));

		expect(socials).toContain(`href="mailto:${content.operator.email}"`);
		expect(socials).toContain(`href="${whatsAppHref(content.operator.phone)}"`);
		// Icon-only links: without these they are announced as "link".
		expect(socials).toContain('aria-label="E-Mail"');
		expect(socials).toContain('aria-label="WhatsApp"');
	});

	it('withholds the mail and WhatsApp icons when there is nothing to link to', () => {
		// The WhatsApp one is why this exists: whatsAppHref keeps only digits, so
		// a placeholder number produces `https://wa.me/`, which opens WhatsApp's
		// own homepage instead of failing. It reads as working.
		const socials = placeholderContact.slice(placeholderContact.indexOf('<ul class="socials"'));

		expect(socials).not.toContain('href="https://wa.me/"');
		expect(socials).not.toContain('aria-label="WhatsApp"');
		expect(socials).not.toContain('aria-label="E-Mail"');
		// The profiles beside them are unaffected.
		expect(socials).toContain('aria-label="Instagram"');
	});

	it('keeps the placeholder visible as text while withholding the link', () => {
		// Raul has to be able to see the field is still unfilled. Dropping the
		// line would hide the one thing that tells him.
		const footer = placeholderContact.slice(placeholderContact.indexOf('id="contact"'));

		expect(footer).toContain('TODO: Telefonnummer');
		expect(footer).not.toContain('href="tel:TODO');
		expect(footer).not.toContain('href="mailto:E-Mail:');
	});

	it('shows the footer location, and nothing where there is none', () => {
		// She wants the place without the street. An operator document written
		// before the field existed has to leave the line out rather than print
		// an empty one.
		const footer = html.slice(html.indexOf('id="contact"'));

		expect(footer).toContain(content.operator.footerLocation);
		expect(sparseHtml).not.toContain(content.operator.footerLocation);
	});

	it('ships no visual editing overlay outside preview', () => {
		// The overlay carries stega-encoded document ids. On a public page view
		// that would leak the content model to every visitor.
		expect(html).not.toMatch(/visual-editing/i);
	});

	it('mounts the visual editing overlay in preview', () => {
		// The counterpart to the test above, and the one that was missing: the
		// component renders null unless it is handed `enabled`, so gating it from
		// the outside with `{preview && <VisualEditing />}` emitted no island at
		// all. Draft mode, stega and the cookie all worked; the Studio's
		// Presentation pane just had nothing to talk to and said only
		// "Unable to connect" in a console it is easy not to open.
		expect(previewHtml).toContain('astro-island');
	});

	// Launch gates — unskip each one as the real content lands. See README.
	it.todo('replaces every example.com placeholder link with a real URL');
	it.todo('ships real client testimonials instead of the Canva placeholder copy');
});

describe('response headers', () => {
	// public/_headers covers static assets only. This page is rendered by the
	// Worker, so it never sees that file — these assertions are the only thing
	// standing between a placeholder page and Google's index.
	it('is not indexable while the content is still placeholder', () => {
		expect(response.headers.get('X-Robots-Tag')).toBe('noindex');
	});

	it('allows same-origin framing so the Studio preview pane renders', () => {
		// DENY here blanks the Presentation pane with only a console error.
		expect(response.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
	});

	it('keys the edge cache on the draft cookie', () => {
		// The published body is cached at Cloudflare for 60s. Without Vary that
		// one body is served to previewing editors too, so the hero flips between
		// draft and published depending on whether the request reached the Worker.
		expect(response.headers.get('Cache-Control')).toContain('s-maxage=60');
		expect(response.headers.get('Vary')).toBe('Cookie');
	});
});

describe('preview bar', () => {
	it('warns that a preview session is not the live site, with a way out', () => {
		// The draft cookie is httpOnly and covers the whole origin for an hour,
		// so without this a draft reads as published and gets acted on as such.
		expect(previewHtml).toContain('preview-bar');
		expect(previewHtml).toContain('/api/draft/disable');
	});

	it('shows no preview bar to ordinary visitors', () => {
		expect(html).not.toContain('preview-bar');
	});
});

describe('hero photo', () => {
	// Moved out of src/assets and into the CMS so Raul can swap it himself.
	it('is served from Sanity rather than bundled at build time', () => {
		expect(html).toContain('cdn.sanity.io');
		expect(html).toContain('w=1600');
	});

	it('carries the alt text from the CMS', () => {
		expect(html).toContain('alt="Coach Raul Payares training with a client"');
	});

	it('no longer emits an astro:assets build of hero.png', () => {
		// If the local import ever comes back, the optimised filename shows up
		// here and the two pipelines are both running again.
		expect(html).not.toMatch(/hero\.[A-Za-z0-9_-]+\.(png|webp|avif)/);
	});
});

describe('bio portrait', () => {
	// Moved out of src/assets and into the CMS for the same reason as the hero.
	it('carries the alt text from the CMS', () => {
		expect(html).toContain('alt="Raul Payares with a slam ball on the Spree"');
	});

	it('no longer emits an astro:assets build of raul-portrait.png', () => {
		expect(html).not.toMatch(/raul-portrait\.[A-Za-z0-9_-]+\.(png|webp|avif)/);
	});
});

describe('footer contact details', () => {
	// They come from the same `operator` document the Impressum reads. A
	// hardcoded copy here is the Abmahnung risk the single source exists to
	// remove, so these assert the rendered links carry the CMS values.
	it('builds the mailto, tel and WhatsApp links from the operator document', () => {
		const footer = html.slice(html.indexOf('id="contact"'));

		expect(footer).toContain(`href="mailto:${content.operator.email}"`);
		expect(footer).toContain('href="tel:+49301234567"');
		expect(footer).toContain('href="https://wa.me/49301234567"');
	});

	it('prints the email and phone as the operator document spells them', () => {
		const footer = html.slice(html.indexOf('id="contact"'));

		expect(footer).toContain(content.operator.email);
		expect(footer).toContain(content.operator.phone);
	});
});

describe('a document missing the fields a later schema added', () => {
	/**
	 * This is the regression that took the live site down twice. A field added
	 * to the schema does not exist on documents written before it, and both
	 * failure modes killed the whole response while the page was still
	 * assembling its frontmatter: `.map` of undefined for an array, and
	 * "Unable to resolve image URL from source (null)" for an image. The result
	 * was a 500 with an empty body for content nobody had filled in yet.
	 *
	 * The legal details are deliberately not covered by this: getOperator still
	 * throws, because an Impressum rendering without an address is a missing
	 * Pflichtangabe, which is worse than an error page.
	 */
	it('still renders the page', () => {
		expect(sparseHtml).toContain('</html>');
		expect(sparseHtml.match(/<h1[\s>]/g) ?? []).toHaveLength(1);
	});

	it('omits the images rather than emitting a broken src', () => {
		// `src="null"` would be a request to /null on every page view.
		expect(sparseHtml).not.toMatch(/src="null"/);
		expect(sparseHtml).not.toMatch(/srcset="[^"]*null/);
		expect(sparseHtml).not.toContain('class="hero-photo"');
		expect(sparseHtml).not.toContain('class="portrait"');
	});

	it('keeps the parts that do not depend on the missing fields', () => {
		// The point of degrading rather than failing: everything else still works.
		expect(sparseHtml).toContain('Personal Training');
		expect(sparseHtml).toContain('href="/impressum/"');
	});

	it('keeps a story that lost its photo', () => {
		// The quote is the content; the photo is decoration around it.
		expect(sparseHtml).toContain('It worked.');
	});

	it('leaves every surviving image with an alt attribute', () => {
		const withoutAlt = (sparseHtml.match(/<img\b[^>]*>/g) ?? []).filter((tag) => !/\salt[=\s>]/.test(tag));
		expect(withoutAlt).toEqual([]);
	});
});

describe('section jump links', () => {
	const navLinks = () => {
		const nav = html.slice(html.indexOf('<nav class="site-nav"'));

		return [...nav.slice(0, nav.indexOf('</nav>')).matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
	};

	it('offers a link to every section', () => {
		expect(navLinks()).toEqual(['about', 'services', 'reviews', 'contact']);
	});

	it('points every link at a target that exists on the page', () => {
		// The failure this exists for: renaming a section's id leaves a link that
		// looks fine, is keyboard reachable, and silently does nothing.
		for (const id of navLinks()) {
			expect(html).toContain(`id="${id}"`);
		}
	});

	it('names the nav for screen readers', () => {
		// Several navs on this page — this one and the legal links in the footer.
		// Without a label they are announced identically.
		expect(html).toContain('<nav class="site-nav" aria-label="Sections"');
	});
});

describe('section backgrounds', () => {
	const section = (source: string, id: string) => {
		const start = source.indexOf(`id="${id}"`);

		return source.slice(start, source.indexOf('</section>', start));
	};

	it('renders nothing extra when no background is set', () => {
		// The default, and the state every existing document is in: the section
		// falls back to the page's black background with no stray markup.
		//
		// Matched as tags, not as bare strings. Astro inlines the component's
		// scoped CSS into the page, so the class names appear in a <style> block
		// whether or not anything uses them — asserting on the string alone
		// passes here and would still pass if the markup leaked.
		expect(html).not.toMatch(/<img[^>]*class="[^"]*section-photo/);
		expect(html).not.toMatch(/<div[^>]*class="[^"]*section-scrim/);
	});

	it('renders the photo and its scrim for the section that has one', () => {
		const about = section(backgroundHtml, 'about');

		expect(about).toMatch(/<img[^>]*class="[^"]*section-photo/);
		expect(about).toMatch(/<div[^>]*class="[^"]*section-scrim/);
		expect(about).toContain('srcset=');
	});

	it('leaves the other sections untouched', () => {
		// Proves each section reads its own field rather than one shared flag.
		for (const id of ['services', 'reviews']) {
			expect(section(backgroundHtml, id)).not.toMatch(/<img[^>]*class="[^"]*section-photo/);
		}
	});

	it('hides the background from assistive technology', () => {
		// Decorative: it carries nothing the text does not already say, so it is
		// hidden rather than described. An empty alt alone still leaves the img
		// in the accessibility tree on some combinations.
		const about = section(backgroundHtml, 'about');
		const img = about.match(/<img[^>]*class="[^"]*section-photo[^>]*>/)?.[0] ?? '';

		expect(img).toContain('alt=""');
		expect(img).toContain('aria-hidden="true"');
	});
});
