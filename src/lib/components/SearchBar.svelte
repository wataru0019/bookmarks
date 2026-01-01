<script lang="ts">
	import type { Article } from '$lib/supabase';

	let searchQuery = $state('');
	let searchResults = $state<(Article & { sites?: { name: string } })[]>([]);
	let isSearching = $state(false);
	let showResults = $state(false);

	async function handleSearch() {
		if (searchQuery.trim().length < 2) {
			searchResults = [];
			return;
		}

		isSearching = true;

		try {
			const response = await fetch(
				`/api/articles/search?q=${encodeURIComponent(searchQuery)}`
			);
			const data = await response.json();

			if (Array.isArray(data)) {
				searchResults = data;
				showResults = true;
			} else {
				searchResults = [];
			}
		} catch (error) {
			console.error('Search failed:', error);
			searchResults = [];
		} finally {
			isSearching = false;
		}
	}

	// デバウンス処理（500ms）
	let debounceTimer: ReturnType<typeof setTimeout>;
	function debouncedSearch() {
		clearTimeout(debounceTimer);
		debounceTimer = setTimeout(handleSearch, 500);
	}

	function closeResults() {
		setTimeout(() => {
			showResults = false;
		}, 200);
	}
</script>

<div class="relative">
	<div class="flex gap-2 items-center">
		<div class="relative flex-1">
			<input
				type="text"
				bind:value={searchQuery}
				oninput={debouncedSearch}
				onfocus={() => {
					if (searchQuery.length >= 2) showResults = true;
				}}
				onblur={closeResults}
				placeholder="記事を検索..."
				class="w-full px-4 py-2 pl-10 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
			/>
			<span class="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
				🔍
			</span>
		</div>
		{#if isSearching}
			<div class="animate-spin text-2xl">⏳</div>
		{/if}
	</div>

	{#if showResults && searchQuery.length >= 2}
		<div
			class="absolute z-10 w-full mt-2 bg-white rounded-lg shadow-lg max-h-96 overflow-y-auto border border-gray-200"
		>
			{#if searchResults.length === 0 && !isSearching}
				<div class="p-4 text-gray-500 text-center">検索結果が見つかりませんでした</div>
			{:else}
				{#each searchResults as article}
					<a
						href={article.url}
						target="_blank"
						rel="noopener noreferrer"
						class="block p-4 hover:bg-gray-100 border-b last:border-b-0"
					>
						<h4 class="font-semibold text-blue-600 hover:text-blue-800 mb-1">
							{article.title}
						</h4>
						{#if article.description}
							<p class="text-sm text-gray-600 line-clamp-2 mb-2">{article.description}</p>
						{/if}
						<div class="flex items-center gap-2 text-xs text-gray-500">
							{#if article.sites}
								<span class="bg-gray-100 px-2 py-1 rounded">{article.sites.name}</span>
							{/if}
							<span>{new Date(article.crawled_at).toLocaleDateString('ja-JP')}</span>
						</div>
					</a>
				{/each}
			{/if}
		</div>
	{/if}
</div>
