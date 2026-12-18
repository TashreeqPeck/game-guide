<script lang="ts">
	import { enhance } from '$app/forms';

	let {
		open = $bindable(false),
		title,
		description,
		action,
		fields = {}
	}: {
		open: boolean;
		title: string;
		description: string;
		action: string;
		fields?: Record<string, string>;
	} = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let pending = $state(false);
	let error = $state('');

	$effect(() => {
		if (!dialog) {
			return;
		}
		if (open && !dialog.open) {
			error = '';
			dialog.showModal();
		} else if (!open && dialog.open) {
			dialog.close();
		}
	});
</script>

<dialog
	bind:this={dialog}
	aria-labelledby="confirm-delete-title"
	aria-describedby="confirm-delete-desc"
	onclose={() => (open = false)}
	onclick={(event) => {
		if (event.target === dialog && !pending) {
			open = false;
		}
	}}
	class="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-0 text-zinc-200 backdrop:bg-black/70"
>
	<form
		method="POST"
		{action}
		use:enhance={() => {
			pending = true;
			error = '';
			return async ({ result, update }) => {
				pending = false;
				if (result.type === 'failure') {
					error = (result.data?.message as string | undefined) ?? 'Could not delete';
					return;
				}
				open = false;
				await update();
			};
		}}
		class="space-y-4 p-5"
	>
		{#each Object.entries(fields) as [name, value] (name)}
			<input type="hidden" {name} {value} />
		{/each}
		<div>
			<h2 id="confirm-delete-title" class="text-lg font-semibold text-white">{title}</h2>
			<p id="confirm-delete-desc" class="mt-2 text-sm text-zinc-400">{description}</p>
			{#if error}
				<p class="mt-2 text-sm text-red-400" role="alert">{error}</p>
			{/if}
		</div>
		<div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
			<button
				type="button"
				disabled={pending}
				onclick={() => (open = false)}
				class="min-h-11 rounded-xl border border-zinc-700 px-4 text-sm text-zinc-300 hover:bg-zinc-800"
			>
				Cancel
			</button>
			<button
				type="submit"
				disabled={pending}
				class="min-h-11 rounded-xl bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
			>
				{pending ? 'Deleting…' : 'Delete'}
			</button>
		</div>
	</form>
</dialog>
