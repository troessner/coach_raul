import { defineField, defineType } from 'sanity';

/**
 * Shared by every typeface field. The values are the keys of FONT_STACKS in
 * src/lib/typography.ts — adding one here without adding it there renders the
 * brand face, which is the fallback.
 */
const FONT_OPTIONS = {
	layout: 'radio' as const,
	list: [
		{ title: 'Brand (Archivo)', value: 'brand' },
		{ title: 'System sans', value: 'system' },
		{ title: 'Serif', value: 'serif' },
		{ title: 'Monospace', value: 'mono' },
	],
};

const SIZE_OPTIONS = {
	layout: 'radio' as const,
	list: [
		{ title: 'Small', value: 'small' },
		{ title: 'Medium', value: 'medium' },
		{ title: 'Large', value: 'large' },
	],
};

/**
 * The one-off copy on the home page. A singleton: sanity.config.ts pins it to
 * the document id "siteSettings" so there can only ever be one.
 *
 * Hero and bio copy are arrays of lines rather than one rich-text field. The
 * design breaks those lines deliberately ("Get stronger" / "Get healthier"),
 * and an array keeps that control in the CMS without putting raw HTML in it —
 * which is also why there is no Portable Text anywhere in this schema and so
 * no renderer dependency on the site.
 */
export const siteSettings = defineType({
	name: 'siteSettings',
	title: 'Site settings',
	type: 'document',
	fields: [
		defineField({
			name: 'heroTitleLines',
			title: 'Hero headline (one entry per line)',
			type: 'array',
			of: [{ type: 'string' }],
			validation: (rule) => rule.required().min(1).max(3),
		}),
		defineField({
			name: 'heroSubLines',
			title: 'Hero subline (one entry per line)',
			type: 'array',
			of: [{ type: 'string' }],
			validation: (rule) => rule.required().min(1).max(4),
		}),
		defineField({
			name: 'heroImage',
			title: 'Hero photo',
			description:
				'The full-bleed photo behind the headline. At least 1280px on the long edge. It is cropped to fill the viewport at any aspect ratio, so keep faces near the centre — portrait and landscape both work.',
			type: 'image',
			options: { hotspot: true },
			fields: [
				defineField({
					name: 'alt',
					title: 'Alt text',
					description: 'Describes the photo for screen readers.',
					type: 'string',
					validation: (rule) => rule.required(),
				}),
			],
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'heroCtaLabel',
			title: 'Hero button label',
			type: 'string',
			validation: (rule) => rule.required().max(24),
		}),
		defineField({
			name: 'portraitImage',
			title: 'Portrait photo',
			description:
				'The photo beside the "Meet Coach Raul Payares" bio. Shown in a 3:4 portrait frame and cropped to fill it, so leave room around the edges.',
			type: 'image',
			options: { hotspot: true },
			fields: [
				defineField({
					name: 'alt',
					title: 'Alt text',
					description: 'Describes the photo for screen readers.',
					type: 'string',
					validation: (rule) => rule.required(),
				}),
			],
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'bioParagraphs',
			title: 'Bio',
			description: 'Select a word to make it bold, italic, highlighted (white, since the bio is green) or a link.',
			// Still named bioParagraphs: renaming it would mean reading two field
			// names for the sake of a tidier one, and the paragraphs are now blocks
			// inside this array rather than entries of it.
			type: 'richText',
			validation: (rule) => rule.required().min(1),
		}),
		defineField({
			name: 'aboutHeadingLines',
			title: 'Bio section heading (one entry per line)',
			description: 'Sits beside the portrait. The design breaks it across two lines.',
			type: 'array',
			of: [{ type: 'string' }],
			validation: (rule) => rule.required().min(1).max(3),
		}),
		defineField({
			name: 'servicesHeading',
			title: 'Services section heading',
			type: 'string',
			validation: (rule) => rule.required().max(40),
		}),
		defineField({
			name: 'classesHeading',
			title: 'Group classes section heading',
			type: 'string',
			validation: (rule) => rule.required().max(40),
		}),
		defineField({
			name: 'servicesCtaLabel',
			title: 'Service card button label',
			description:
				'One label for all four cards — the link behind it is per service. Leave it empty and the buttons read "Get started".',
			type: 'string',
			validation: (rule) => rule.max(30),
		}),
		defineField({
			name: 'classesBody',
			title: 'Group classes description',
			description:
				'The paragraph under the heading, above the button. Leave it empty and the sentence that is on the site today stays.',
			type: 'text',
			rows: 3,
		}),
		defineField({
			name: 'classesCtaLabel',
			title: 'Group classes button label',
			description: 'Leave it empty and the button reads "Book a class".',
			type: 'string',
			validation: (rule) => rule.max(30),
		}),
		defineField({
			name: 'storiesHeading',
			title: 'Reviews section heading',
			type: 'string',
			validation: (rule) => rule.required().max(40),
		}),
		defineField({
			name: 'connectHeading',
			title: 'Footer heading',
			description: 'Above the contact links in the footer.',
			type: 'string',
			validation: (rule) => rule.required().max(40),
		}),
		defineField({
			name: 'headingFont',
			title: 'Heading typeface',
			description:
				"Every heading on the page, from the hero down to the footer. The four are the brand face and three the visitor's computer already has, so none of them has to be downloaded. Ask for a different one and it is a two-line change.",
			type: 'string',
			initialValue: 'brand',
			options: FONT_OPTIONS,
		}),
		defineField({
			name: 'headingSize',
			title: 'Heading size',
			description: 'Scales every heading together. They keep shrinking on narrow screens whichever step you pick.',
			type: 'string',
			initialValue: 'medium',
			options: SIZE_OPTIONS,
		}),
		defineField({
			name: 'bodyFont',
			title: 'Body typeface',
			description: 'Everything that is not a heading: the bio, the service cards, the reviews, the footer.',
			type: 'string',
			initialValue: 'brand',
			options: FONT_OPTIONS,
		}),
		defineField({
			name: 'bodySize',
			title: 'Body text size',
			description:
				'Scales the reading text. Buttons and the menu keep their size — theirs is layout rather than reading comfort, and a menu a fifth larger wraps onto two lines over the hero.',
			type: 'string',
			initialValue: 'medium',
			options: SIZE_OPTIONS,
		}),
		defineField({
			name: 'aboutBackground',
			title: 'Bio section background',
			description:
				'Optional — behind the portrait and bio. Leave it empty and the section stays plain black. The photo is darkened heavily so the text over it stays readable, so pick something with shape rather than detail. At least 1600px on the long edge; it is cropped to fill, so keep the subject near the centre.',
			type: 'image',
			options: { hotspot: true },
		}),
		defineField({
			name: 'servicesBackground',
			title: 'Services section background',
			description:
				'Optional — behind the four service cards. Leave it empty and the section stays plain black. The photo is darkened heavily so the text over it stays readable, so pick something with shape rather than detail. At least 1600px on the long edge; it is cropped to fill, so keep the subject near the centre.',
			type: 'image',
			options: { hotspot: true },
		}),
		defineField({
			name: 'classesBackground',
			title: 'Group classes section background',
			description:
				'Optional — behind the booking link. Leave it empty and the section stays plain black. The photo is darkened heavily so the text over it stays readable, so pick something with shape rather than detail. At least 1600px on the long edge; it is cropped to fill, so keep the subject near the centre.',
			type: 'image',
			options: { hotspot: true },
		}),
		defineField({
			name: 'storiesBackground',
			title: 'Reviews section background',
			description:
				'Optional — behind the client reviews. Leave it empty and the section stays plain black. The photo is darkened heavily so the text over it stays readable, so pick something with shape rather than detail. At least 1600px on the long edge; it is cropped to fill, so keep the subject near the centre.',
			type: 'image',
			options: { hotspot: true },
		}),
		defineField({
			name: 'bookingUrl',
			title: 'Cal.com booking link for group classes',
			description:
				'The public Cal.com event URL, e.g. https://cal.com/raul/group-class. Use that public link, NOT the app.cal.com/event-types/... address from the dashboard — that one is behind a login and visitors would hit a sign-in wall. Opens in a new tab: it is deliberately not embedded, because an embedded frame would send every visitor to Cal.com before they clicked anything.',
			type: 'url',
			validation: (rule) => rule.required().uri({ scheme: ['https'] }),
		}),
	],
	preview: {
		prepare: () => ({ title: 'Site settings' }),
	},
});
