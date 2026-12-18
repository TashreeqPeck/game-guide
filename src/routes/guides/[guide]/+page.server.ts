import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	getGuideForUser,
	listItemsForGuide,
	listPlaythroughsForGuide,
	listSectionsForGuide
} from '$lib/server/guides/queries';
import { createPlaythrough } from '$lib/server/progress/service';
import { buildReferenceSections } from '$lib/server/guides/reference';
import { renderMarkdown } from '$lib/server/markdown';

export const load: PageServerLoad = async ({ params, locals }) => {
	const userId = locals.user?.id ?? '';
	const guide = getGuideForUser(userId, params.guide);
	if (guide === undefined) {
		error(404, 'Guide not found');
	}
	const sections = listSectionsForGuide(guide.id);
	const items = listItemsForGuide(guide.id);
	const playthroughs = listPlaythroughsForGuide(userId, guide.id);
	return {
		guide,
		sectionTree: buildReferenceSections(sections, items, renderMarkdown),
		itemCount: items.length,
		playthroughs
	};
};

export const actions: Actions = {
	createPlaythrough: async ({ request, locals, params }) => {
		const userId = locals.user?.id ?? '';
		const guide = getGuideForUser(userId, params.guide);
		if (guide === undefined) {
			return fail(404, { message: 'Guide not found' });
		}
		const form = await request.formData();
		const name = String(form.get('name') ?? '').trim();
		if (name.length === 0) {
			return fail(400, { message: 'Playthrough name is required' });
		}
		const playthroughId = createPlaythrough(userId, guide.id, name);
		throw redirect(303, `/play/${playthroughId}`);
	}
};
