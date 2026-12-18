import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { eq } from 'drizzle-orm';
import { getDb } from '$lib/server/db/client';
import { games } from '$lib/server/db/schema';
import {
	deleteGuideForUser,
	deletePlaythroughForUser,
	getGuideForUser,
	listItemsForGuide,
	listPlaythroughsForGuide,
	listSectionsForGuide
} from '$lib/server/guides/queries';
import { createPlaythrough, renamePlaythrough } from '$lib/server/progress/service';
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
	},
	deleteGuide: async ({ locals, params }) => {
		const userId = locals.user?.id ?? '';
		const guide = getGuideForUser(userId, params.guide);
		if (guide === undefined) {
			return fail(404, { message: 'Guide not found' });
		}
		const game = getDb().select().from(games).where(eq(games.id, guide.gameId)).get();
		deleteGuideForUser(userId, guide.id);
		throw redirect(303, game === undefined ? '/' : `/games/${game.slug}`);
	},
	renamePlaythrough: async ({ request, locals }) => {
		const userId = locals.user?.id ?? '';
		const form = await request.formData();
		const playthroughId = String(form.get('playthroughId') ?? '');
		const name = String(form.get('name') ?? '').trim();
		if (name.length === 0 || name.length > 100) {
			return fail(400, {
				renameError: 'Name must be between 1 and 100 characters',
				renameId: playthroughId
			});
		}
		if (!renamePlaythrough(userId, playthroughId, name)) {
			return fail(404, { renameError: 'Playthrough not found', renameId: playthroughId });
		}
		return { renamed: true };
	},
	deletePlaythrough: async ({ request, locals }) => {
		const userId = locals.user?.id ?? '';
		const form = await request.formData();
		const playthroughId = String(form.get('playthroughId') ?? '');
		if (!deletePlaythroughForUser(userId, playthroughId)) {
			return fail(404, { message: 'Playthrough not found' });
		}
		return { deleted: true };
	}
};
