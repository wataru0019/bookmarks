<script lang="ts">
	import { goto } from '$app/navigation';

	let url = $state('');
	let name = $state('');
	let description = $state('');
	let loading = $state(false);
	let error = $state('');

	async function handleSubmit() {
		loading = true;
		error = '';

		try {
			const response = await fetch('/api/sites', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ url, name, description })
			});

			if (response.ok) {
				goto('/sites');
			} else {
				const data = await response.json();
				error = data.error || 'サイトの登録に失敗しました';
			}
		} catch (e) {
			error = 'ネットワークエラーが発生しました';
		} finally {
			loading = false;
		}
	}
</script>

<div class="container mx-auto p-4">
	<h1 class="text-2xl font-bold mb-6">新しいサイトを登録</h1>

	{#if error}
		<div class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
			{error}
		</div>
	{/if}

	<form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }} class="max-w-lg">
		<div class="mb-4">
			<label for="url" class="block text-sm font-medium mb-2">URL *</label>
			<input
				type="url"
				id="url"
				bind:value={url}
				required
				disabled={loading}
				class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
				placeholder="https://example.com"
			/>
			<p class="text-xs text-gray-500 mt-1">
				クローリング対象のWebサイトのURL
			</p>
		</div>

		<div class="mb-4">
			<label for="name" class="block text-sm font-medium mb-2">サイト名 *</label>
			<input
				type="text"
				id="name"
				bind:value={name}
				required
				disabled={loading}
				class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
				placeholder="Example Tech Blog"
			/>
		</div>

		<div class="mb-6">
			<label for="description" class="block text-sm font-medium mb-2">説明（任意）</label>
			<textarea
				id="description"
				bind:value={description}
				rows="3"
				disabled={loading}
				class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
				placeholder="サイトの説明やメモ..."
			></textarea>
		</div>

		<div class="flex gap-2">
			<button
				type="submit"
				disabled={loading}
				class="bg-blue-500 text-white px-6 py-2 rounded hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
			>
				{loading ? '登録中...' : '登録'}
			</button>
			<a
				href="/sites"
				class="bg-gray-300 text-gray-700 px-6 py-2 rounded hover:bg-gray-400 transition-colors inline-block text-center"
			>
				キャンセル
			</a>
		</div>
	</form>
</div>
