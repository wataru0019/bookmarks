<script lang="ts">
	import type { PageData } from './$types';
	import type { Site } from '$lib/supabase';

	let { data }: { data: PageData } = $props();
	let sites = $state<Site[]>([]);
	let crawlingStates = $state<Record<string, boolean>>({});

	$effect(() => {
		sites = data.sites || [];
	});

	async function toggleActive(site: Site) {
		const response = await fetch(`/api/sites/${site.id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ is_active: !site.is_active })
		});

		if (response.ok) {
			site.is_active = !site.is_active;
		}
	}

	async function deleteSite(siteId: string) {
		if (!confirm('このサイトを削除しますか？関連する記事もすべて削除されます。')) {
			return;
		}

		const response = await fetch(`/api/sites/${siteId}`, {
			method: 'DELETE'
		});

		if (response.ok) {
			sites = sites.filter((s) => s.id !== siteId);
		}
	}

	async function manualCrawl(site: Site) {
		crawlingStates[site.id] = true;

		try {
			const response = await fetch('/api/crawl/manual', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ siteId: site.id })
			});

			if (response.ok) {
				const result = await response.json();
				alert(
					`クローリング完了\n\n` +
					`サイト: ${result.site}\n` +
					`発見: ${result.total}件\n` +
					`新規: ${result.inserted}件\n` +
					`重複: ${result.duplicates}件`
				);

				// 最終クローリング日時を更新
				site.last_crawled_at = new Date().toISOString();
			} else {
				const error = await response.json();
				alert(`クローリング失敗: ${error.error}`);
			}
		} catch (e) {
			alert('クローリング中にエラーが発生しました');
		} finally {
			crawlingStates[site.id] = false;
		}
	}
</script>

<div class="container mx-auto p-4">
	<div class="flex justify-between items-center mb-6">
		<h1 class="text-2xl font-bold">登録サイト管理</h1>
		<a
			href="/sites/new"
			class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors"
		>
			+ 新しいサイトを登録
		</a>
	</div>

	{#if sites.length === 0}
		<div class="text-center py-12">
			<p class="text-gray-500 mb-4">まだサイトが登録されていません</p>
			<a href="/sites/new" class="text-blue-500 hover:text-blue-600">
				最初のサイトを登録する
			</a>
		</div>
	{:else}
		<div class="space-y-4">
			{#each sites as site (site.id)}
				<div class="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
					<div class="flex justify-between items-start">
						<div class="flex-1">
							<div class="flex items-center gap-2 mb-2">
								<h3 class="text-lg font-semibold">{site.name}</h3>
								<span
									class="text-xs px-2 py-1 rounded {site.is_active
										? 'bg-green-100 text-green-700'
										: 'bg-gray-100 text-gray-600'}"
								>
									{site.is_active ? '有効' : '無効'}
								</span>
							</div>
							<a
								href={site.url}
								target="_blank"
								rel="noopener noreferrer"
								class="text-sm text-blue-600 hover:text-blue-800 block mb-2"
							>
								{site.url}
							</a>
							{#if site.description}
								<p class="text-sm text-gray-600 mb-2">{site.description}</p>
							{/if}
							{#if site.last_crawled_at}
								<p class="text-xs text-gray-500">
									最終クローリング: {new Date(site.last_crawled_at).toLocaleString('ja-JP')}
								</p>
							{:else}
								<p class="text-xs text-gray-500">まだクローリングされていません</p>
							{/if}
						</div>
						<div class="flex gap-2 ml-4">
							<button
								onclick={() => manualCrawl(site)}
								disabled={crawlingStates[site.id]}
								class="px-3 py-1 text-sm bg-purple-500 text-white rounded hover:bg-purple-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
								title="今すぐクローリング"
							>
								{crawlingStates[site.id] ? '実行中...' : 'クロール'}
							</button>
							<button
								onclick={() => toggleActive(site)}
								class="px-3 py-1 text-sm rounded {site.is_active
									? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
									: 'bg-green-500 text-white hover:bg-green-600'} transition-colors"
							>
								{site.is_active ? '無効化' : '有効化'}
							</button>
							<button
								onclick={() => deleteSite(site.id)}
								class="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
							>
								削除
							</button>
						</div>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>
