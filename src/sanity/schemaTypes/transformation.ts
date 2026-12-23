import { defineField, defineType } from 'sanity';

/**
 * One person's before-and-after pair for the 90-day challenge section.
 *
 * A document type rather than four image fields on siteSettings: the challenge
 * is the service Raul says draws most of his clients, and a result gallery for
 * it gains a person every time someone finishes. Two fixed slots would mean a
 * schema change for the third.
 */
export const transformation = defineType({
	name: 'transformation',
	title: 'Before and after',
	type: 'document',
	fields: [
		defineField({
			name: 'name',
			title: 'Name',
			description: 'Shown under the two photos.',
			type: 'string',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'before',
			title: 'Before photo',
			type: 'image',
			options: { hotspot: true },
			fields: [
				defineField({
					name: 'alt',
					title: 'Alt text',
					description: 'Describes the photo for screen readers, e.g. "Mani before the challenge".',
					type: 'string',
					validation: (rule) => rule.required(),
				}),
			],
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'after',
			title: 'After photo',
			description:
				'Shoot it from the same distance and angle as the before photo if you can — the pair reads as a result rather than two unrelated pictures.',
			type: 'image',
			options: { hotspot: true },
			fields: [
				defineField({
					name: 'alt',
					title: 'Alt text',
					description: 'Describes the photo for screen readers, e.g. "Mani after 90 days".',
					type: 'string',
					validation: (rule) => rule.required(),
				}),
			],
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'order',
			title: 'Position on the page',
			type: 'number',
			validation: (rule) => rule.required().integer(),
		}),
	],
	orderings: [{ title: 'Page order', name: 'pageOrder', by: [{ field: 'order', direction: 'asc' }] }],
	preview: { select: { title: 'name', media: 'after' } },
});
