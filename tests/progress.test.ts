import fs from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { importGuide } from '../src/lib/server/guides/import';
import { upsertUser } from '../src/lib/server/auth/users';
import { migrate } from '../src/lib/server/db/migrate';
import { closeDb } from '../src/lib/server/db/client';
import { resetEnvCache } from '../src/lib/server/env';
import {
	deleteGuideForUser,
	deletePlaythroughForUser,
	getGuideForUser,
	getPlaythroughForUser
} from '../src/lib/server/guides/queries';
import {
	createPlaythrough,
	getCompletionForPlaythrough,
	renamePlaythrough,
	setItemChecked,
	undoLastEvent
} from '../src/lib/server/progress/service';

const dbPath = './data/test-progress.db';

beforeEach(() => {
	closeDb();
	resetEnvCache();
	if (fs.existsSync(dbPath)) {
		fs.unlinkSync(dbPath);
	}
	process.env.DATABASE_PATH = dbPath;
	process.env.AUTH_MODE = 'dev';
	process.env.NODE_ENV = 'test';
	migrate();
});

afterEach(() => {
	closeDb();
	if (fs.existsSync(dbPath)) {
		fs.unlinkSync(dbPath);
	}
});

describe('progress service', () => {
	it('tracks completion and undo', () => {
		const userId = upsertUser({
			issuer: 'dev://localhost',
			sub: 'progress@local',
			email: 'progress@local',
			name: 'Progress'
		});
		const yaml = `game: { slug: g, title: G }
guide: { slug: guide, title: Guide }
sections:
  - id: sec
    items:
      - id: item-1
        text: one
      - id: item-2
        text: two`;
		const imported = importGuide(userId, yaml);
		expect(imported.ok).toBe(true);
		if (imported.ok) {
			const playthroughId = createPlaythrough(userId, imported.guideId, 'Run 1');
			setItemChecked(playthroughId, imported.guideId, 'item-1', true);
			let stats = getCompletionForPlaythrough(playthroughId, imported.guideId);
			expect(stats.checked).toBe(1);
			expect(stats.percent).toBe(50);
			undoLastEvent(playthroughId);
			stats = getCompletionForPlaythrough(playthroughId, imported.guideId);
			expect(stats.checked).toBe(0);
		}
	});

	it('renames only playthroughs owned by the user', () => {
		const owner = upsertUser({ issuer: 'dev://localhost', sub: 'a@local', email: 'a@local', name: 'A' });
		const other = upsertUser({ issuer: 'dev://localhost', sub: 'b@local', email: 'b@local', name: 'B' });
		const imported = importGuide(
			owner,
			`game: { slug: g, title: G }
guide: { slug: guide, title: Guide }
sections:
  - id: sec
    items:
      - id: item-1
        text: one`
		);
		expect(imported.ok).toBe(true);
		if (imported.ok) {
			const id = createPlaythrough(owner, imported.guideId, 'Run 1');
			expect(renamePlaythrough(other, id, 'Hijacked')).toBe(false);
			expect(renamePlaythrough(owner, id, 'Hard mode')).toBe(true);
		}
	});

	it('deletes playthroughs and guides only for their owner', () => {
		const mk = (sub: string) =>
			upsertUser({ issuer: 'dev://localhost', sub, email: sub, name: sub });
		const userId = mk('owner@local');
		const otherId = mk('other@local');
		const imported = importGuide(
			userId,
			`game: { slug: g, title: G }
guide: { slug: guide, title: Guide }
sections:
  - id: sec
    items:
      - id: item-1
        text: one`
		);
		if (!imported.ok) throw new Error('import failed');
		const playthroughId = createPlaythrough(userId, imported.guideId, 'Run 1');
		setItemChecked(playthroughId, imported.guideId, 'item-1', true);

		expect(deletePlaythroughForUser(otherId, playthroughId)).toBe(false);
		expect(deletePlaythroughForUser(userId, playthroughId)).toBe(true);
		expect(getPlaythroughForUser(userId, playthroughId)).toBeUndefined();

		const second = createPlaythrough(userId, imported.guideId, 'Run 2');
		expect(deleteGuideForUser(otherId, imported.guideId)).toBe(false);
		expect(deleteGuideForUser(userId, imported.guideId)).toBe(true);
		expect(getGuideForUser(userId, imported.guideId)).toBeUndefined();
		expect(getPlaythroughForUser(userId, second)).toBeUndefined();
	});
});
