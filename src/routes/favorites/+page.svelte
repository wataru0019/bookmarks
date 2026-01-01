<script lang="ts">
	import type { PageData } from './$types';
	import ArticleCard from '$lib/components/ArticleCard.svelte';

	let { data }: { data: PageData } = $props();
</script>

<div class="container mx-auto p-4">
	<h1 class="text-2xl font-bold mb-4">お気に入り</h1>

	<div class="space-y-4">
		{#if data.articles.length === 0}
			<div class="text-center py-12">
				<p class="text-gray-500">お気に入りの記事はありません</p>
			</div>
		{:else}
			{#each data.articles as article (article.id)}
				<ArticleCard {article} />
			{/each}
		{/if}
	</div>
</div>
