import type { SectionNode } from '$lib/components/section-types';

type SectionRow = {
	id: string;
	parentId: string | null;
	title: string | null;
	bodyMd: string | null;
	order: number;
	retired: boolean;
};

type ItemRow = { sectionId: string };

/**
 * Reference content is every section tree that holds no checklist items.
 * Trees containing items are the walkthrough (month/day hierarchy) and are
 * excluded entirely, including any notes attached to their sections.
 */
export function buildReferenceSections(
	sections: SectionRow[],
	items: ItemRow[],
	renderBody: (md: string | null) => string
): SectionNode[] {
	const active = sections.filter((s) => !s.retired);
	const childrenOf = new Map<string | null, SectionRow[]>();
	for (const s of active) {
		const siblings = childrenOf.get(s.parentId) ?? [];
		siblings.push(s);
		childrenOf.set(s.parentId, siblings);
	}
	for (const siblings of childrenOf.values()) {
		siblings.sort((a, b) => a.order - b.order);
	}
	const sectionsWithItems = new Set(items.map((i) => i.sectionId));

	const hasItems = (s: SectionRow): boolean =>
		sectionsWithItems.has(s.id) || (childrenOf.get(s.id) ?? []).some(hasItems);

	const flatten = (s: SectionRow): SectionNode[] => {
		const bodyHtml = renderBody(s.bodyMd);
		return [
			...(bodyHtml ? [{ id: s.id, title: s.title, bodyHtml, children: [] }] : []),
			...(childrenOf.get(s.id) ?? []).flatMap(flatten)
		];
	};

	return (childrenOf.get(null) ?? []).filter((s) => !hasItems(s)).flatMap(flatten);
}
