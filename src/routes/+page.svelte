<script lang="ts">
	import type { PageData } from './$types';
	import ArticleCard from '$lib/components/ArticleCard.svelte';
	import SearchBar from '$lib/components/SearchBar.svelte';
	import { goto } from '$app/navigation';

	let { data }: { data: PageData } = $props();
	let showUnreadOnly = $state(false);
	let selectedCategory = $state<string | null>(null);

	$effect(() => {
		showUnreadOnly = data.showUnreadOnly || false;
	});

	function toggleUnreadFilter() {
		showUnreadOnly = !showUnreadOnly;
		goto(showUnreadOnly ? '/?unread=true' : '/');
	}

	const filteredArticles = $derived(
		selectedCategory
			? data.articles.filter((a) =>
					a.categories?.some((c) => c.name === selectedCategory)
				)
			: data.articles
	);
</script>

<div class="container mx-auto p-4">
	<h1 class="text-2xl font-bold mb-4">AI News Collector</h1>
	<p class="text-gray-600 mb-4">最新のAI関連ニュースを収集・管理</p>

	<!-- 検索バー -->
	<div class="mb-6">
		<SearchBar />
	</div>

	<!-- カテゴリフィルター -->
	{#if data.categories && data.categories.length > 0}
		<div class="mb-4">
			<p class="text-sm font-semibold mb-2">カテゴリ</p>
			<div class="flex gap-2 overflow-x-auto pb-2">
				<button
					onclick={() => (selectedCategory = null)}
					class="px-4 py-2 rounded-full whitespace-nowrap transition-colors {!selectedCategory
						? 'bg-blue-500 text-white'
						: 'bg-gray-200 text-gray-700 hover:bg-gray-300'}"
				>
					すべて
				</button>
				{#each data.categories as category}
					<button
						onclick={() => (selectedCategory = category.name)}
						class="px-4 py-2 rounded-full whitespace-nowrap transition-colors"
						style={selectedCategory === category.name
							? `background-color: ${category.color}; color: white;`
							: 'background-color: #E5E7EB; color: #374151;'}
					>
						{category.name}
					</button>
				{/each}
			</div>
		</div>
	{/if}

	<div class="mb-4">
		<label class="flex items-center gap-2 cursor-pointer">
			<input
				type="checkbox"
				class="rounded"
				checked={showUnreadOnly}
				onchange={toggleUnreadFilter}
			/>
			<span class="text-sm">未読のみ表示</span>
		</label>
	</div>

	<div class="space-y-4">
		{#if filteredArticles.length === 0}
			<div class="text-center py-12">
				<p class="text-gray-500 mb-4">
					{#if data.articles.length === 0}
						{showUnreadOnly ? '未読の記事がありません' : 'まだ記事が収集されていません'}
					{:else if selectedCategory}
						「{selectedCategory}」カテゴリの記事がありません
					{:else}
						記事が見つかりませんでした
					{/if}
				</p>
				{#if data.articles.length === 0}
					<a href="/sites/new" class="text-blue-500 hover:text-blue-600">
						サイトを登録してクローリングを開始
					</a>
				{/if}
			</div>
		{:else}
			{#each filteredArticles as article (article.id)}
				<ArticleCard {article} />
			{/each}
		{/if}
	</div>
</div>
