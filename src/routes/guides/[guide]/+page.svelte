<script lang="ts">
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import ConfirmDeleteDialog from '$lib/components/ConfirmDeleteDialog.svelte';
	import SectionTree from '$lib/components/SectionTree.svelte';

	let { data, form } = $props();

	let editingId: string | null = $state(null);
	let saving = $state(false);
	let draft = $state('');
	let originalName = '';
	let nameInput: HTMLInputElement | undefined = $state();
	let renameForm: HTMLFormElement | undefined = $state();

	async function startEdit(id: string, name: string) {
		draft = name;
		originalName = name;
		editingId = id;
		await tick();
		nameInput?.focus();
		nameInput?.select();
	}

	function submitOnBlur() {
		if (editingId === null || saving) {
			return;
		}
		const trimmed = draft.trim();
		if (trimmed === originalName || trimmed.length === 0) {
			editingId = null;
			return;
		}
		renameForm?.requestSubmit();
	}

	type DeleteTarget = { kind: 'guide' } | { kind: 'playthrough'; id: string; name: string };
	let target: DeleteTarget | null = $state(null);
	let dialogOpen = $state(false);

	function askDelete(next: DeleteTarget) {
		target = next;
		dialogOpen = true;
	}
</script>

<div class="space-y-6">
	<div>
		<div class="flex items-start justify-between gap-2">
			<h1 class="text-2xl font-bold text-white">{data.guide.title}</h1>
			<button
				type="button"
				class="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-900 hover:text-red-400"
				aria-label="Delete guide"
				onclick={() => askDelete({ kind: 'guide' })}
			>
				<svg viewBox="0 0 20 20" fill="currentColor" class="size-5" aria-hidden="true">
					<path
						fill-rule="evenodd"
						d="M8.75 1A2.75 2.75 0 0 0 6 3.75v.44c-.8.07-1.6.17-2.38.3a.75.75 0 0 0 .26 1.48l.12-.02.7 9.54A2.75 2.75 0 0 0 7.44 18h5.12a2.75 2.75 0 0 0 2.74-2.51l.7-9.54.12.02a.75.75 0 0 0 .26-1.48A32 32 0 0 0 14 4.19v-.44A2.75 2.75 0 0 0 11.25 1h-2.5ZM7.5 3.75c0-.69.56-1.25 1.25-1.25h2.5c.69 0 1.25.56 1.25 1.25v.3a32 32 0 0 0-5 0v-.3Z"
						clip-rule="evenodd"
					/>
				</svg>
			</button>
		</div>
		{#if data.guide.author}
			<p class="mt-1 text-sm text-zinc-400">By {data.guide.author}</p>
		{/if}
		{#if data.guide.source}
			<p class="mt-1 text-sm">
				<a href={data.guide.source} class="text-blue-400 hover:underline" rel="noreferrer" target="_blank"
					>Source guide</a
				>
			</p>
		{/if}
		<p class="mt-2 text-sm text-zinc-500">{data.itemCount} checklist items</p>
	</div>

	<form method="POST" action="?/createPlaythrough" class="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
		<h2 class="text-lg font-semibold text-white">New playthrough</h2>
		{#if form?.message}
			<p class="mt-2 text-sm text-red-400">{form.message}</p>
		{/if}
		<div class="mt-3 space-y-3">
			<input
				name="name"
				type="text"
				required
				placeholder="Playthrough name"
				class="min-h-11 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-white"
			/>
			<button
				type="submit"
				class="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-blue-600 text-sm font-medium text-white"
			>
				Start tracking
			</button>
		</div>
	</form>

	{#if data.playthroughs.length > 0}
		<div>
			<h2 class="text-lg font-semibold text-white">Your playthroughs</h2>
			<ul class="mt-3 space-y-2">
				{#each data.playthroughs as pt (pt.id)}
					<li>
						{#if editingId === pt.id}
							<form
								method="POST"
								action="?/renamePlaythrough"
								bind:this={renameForm}
								use:enhance={() => {
									saving = true;
									return async ({ result, update }) => {
										saving = false;
										if (result.type === 'success') {
											editingId = null;
										}
										await update({ reset: false });
									};
								}}
								class="flex items-center gap-2"
							>
								<input type="hidden" name="playthroughId" value={pt.id} />
								<input
									name="name"
									required
									maxlength="100"
									bind:this={nameInput}
									bind:value={draft}
									disabled={saving}
									aria-label="Playthrough name"
									aria-invalid={draft.trim().length === 0 || form?.renameId === pt.id
										? 'true'
										: undefined}
									class="min-h-11 min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-white focus:border-blue-500 focus:outline-none"
									onkeydown={(event) => {
										if (event.key === 'Escape') {
											editingId = null;
										}
									}}
									onblur={submitOnBlur}
								/>
								<button
									type="submit"
									disabled={saving || draft.trim().length === 0}
									aria-label="Save name"
									class="min-h-11 min-w-11 rounded-xl bg-blue-600 px-3 text-white disabled:opacity-50"
									onmousedown={(event) => event.preventDefault()}
								>
									✓
								</button>
								<button
									type="button"
									aria-label="Cancel rename"
									class="min-h-11 min-w-11 rounded-xl border border-zinc-700 px-3 text-zinc-300"
									onmousedown={(event) => event.preventDefault()}
									onclick={() => (editingId = null)}
								>
									✕
								</button>
							</form>
							{#if form?.renameError && form.renameId === pt.id}
								<p class="mt-1 text-sm text-red-400" role="alert">{form.renameError}</p>
							{/if}
						{:else}
							<div class="flex items-center gap-2">
								<a
									href={`/play/${pt.id}`}
									class="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 hover:bg-zinc-900"
								>
									<span class="truncate">{pt.name}</span>
									<span class="shrink-0 text-sm text-zinc-500">Resume</span>
								</a>
								<button
									type="button"
									class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-900 hover:text-zinc-300"
									aria-label={`Rename ${pt.name}`}
									onclick={() => startEdit(pt.id, pt.name)}
								>
									<span aria-hidden="true">✎</span>
								</button>
								<button
									type="button"
									class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-900 hover:text-red-400"
									aria-label={`Delete ${pt.name}`}
									onclick={() => askDelete({ kind: 'playthrough', id: pt.id, name: pt.name })}
								>
									<svg viewBox="0 0 20 20" fill="currentColor" class="size-5" aria-hidden="true">
										<path
											fill-rule="evenodd"
											d="M8.75 1A2.75 2.75 0 0 0 6 3.75v.44c-.8.07-1.6.17-2.38.3a.75.75 0 0 0 .26 1.48l.12-.02.7 9.54A2.75 2.75 0 0 0 7.44 18h5.12a2.75 2.75 0 0 0 2.74-2.51l.7-9.54.12.02a.75.75 0 0 0 .26-1.48A32 32 0 0 0 14 4.19v-.44A2.75 2.75 0 0 0 11.25 1h-2.5ZM7.5 3.75c0-.69.56-1.25 1.25-1.25h2.5c.69 0 1.25.56 1.25 1.25v.3a32 32 0 0 0-5 0v-.3Z"
											clip-rule="evenodd"
										/>
									</svg>
								</button>
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	<div>
		<h2 class="text-lg font-semibold text-white">Details</h2>
		<div class="mt-3">
			<SectionTree sections={data.sectionTree} />
		</div>
	</div>

	<ConfirmDeleteDialog
		bind:open={dialogOpen}
		title={target?.kind === 'playthrough'
			? `Delete “${target.name}”?`
			: `Delete “${data.guide.title}”?`}
		description={target?.kind === 'playthrough'
			? 'This permanently removes the playthrough and all of its progress and history.'
			: 'This permanently removes the guide and all of its playthroughs.'}
		action={target?.kind === 'playthrough' ? '?/deletePlaythrough' : '?/deleteGuide'}
		fields={target?.kind === 'playthrough' ? { playthroughId: target.id } : {}}
	/>
</div>