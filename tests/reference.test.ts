import { describe, expect, it } from 'vitest';
import { buildReferenceSections } from '../src/lib/server/guides/reference';

const section = (
	id: string,
	parentId: string | null,
	order: number,
	bodyMd: string | null = null
) => ({ id, parentId, title: id, bodyMd, order, retired: false });

describe('buildReferenceSections', () => {
	it('shows only item-free trees and hides the walkthrough hierarchy', () => {
		const sections = [
			section('april', null, 0, 'month note'),
			section('apr-11', 'april', 0, 'day note'),
			section('reference', null, 1),
			section('notes', 'reference', 0, 'timeline intro')
		];
		const items = [{ sectionId: 'apr-11' }];

		const result = buildReferenceSections(sections, items, (md) => md ?? '');

		expect(result).toEqual([
			{ id: 'notes', title: 'notes', bodyHtml: 'timeline intro', children: [] }
		]);
	});

	it('skips retired sections', () => {
		const sections = [{ ...section('reference', null, 0, 'old'), retired: true }];
		expect(buildReferenceSections(sections, [], (md) => md ?? '')).toEqual([]);
	});
});
