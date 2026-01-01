<script lang="ts">
	import type { Article } from '$lib/supabase';

	interface Props {
		article: Article & { sites?: { name: string } };
		showUnarchiveButton?: boolean;
	}

	let { article, showUnarchiveButton = false }: Props = $props();

	// ローカル状態管理（リアクティブ）
	let readLater = $state(article.read_later);
	let isFavorite = $state(article.is_favorite);
	let isArchived = $state(article.is_archived);
	let isUpdating = $state(false);

	async function toggleReadLater() {
		if (isUpdating) return;
		isUpdating = true;

		const newValue = !readLater;

		try {
			const response = await fetch(`/api/articles/${article.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ read_later: newValue })
			});

			if (response.ok) {
				readLater = newValue;
				article.read_later = newValue;
			} else {
				throw new Error('Failed to update');
			}
		} catch (error) {
			console.error('Failed to toggle read later:', error);
			alert('更新に失敗しました');
		} finally {
			isUpdating = false;
		}
	}

	async function toggleFavorite() {
		if (isUpdating) return;
		isUpdating = true;

		const newValue = !isFavorite;

		try {
			const response = await fetch(`/api/articles/${article.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ is_favorite: newValue })
			});

			if (response.ok) {
				isFavorite = newValue;
				article.is_favorite = newValue;
			} else {
				throw new Error('Failed to update');
			}
		} catch (error) {
			console.error('Failed to toggle favorite:', error);
			alert('更新に失敗しました');
		} finally {
			isUpdating = false;
		}
	}

	async function markAsRead() {
		const response = await fetch(`/api/articles/${article.id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ is_read: true })
		});
		if (response.ok) {
			article.is_read = true;
		}
	}

	async function archiveArticle() {
		if (!confirm('この記事をアーカイブしますか？')) return;
		if (isUpdating) return;
		isUpdating = true;

		try {
			const response = await fetch(`/api/articles/${article.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ is_archived: true })
			});

			if (response.ok) {
				isArchived = true;
				article.is_archived = true;
			} else {
				throw new Error('Failed to archive');
			}
		} catch (error) {
			console.error('Failed to archive article:', error);
			alert('アーカイブに失敗しました');
		} finally {
			isUpdating = false;
		}
	}

	async function unarchiveArticle() {
		if (isUpdating) return;
		isUpdating = true;

		try {
			const response = await fetch(`/api/articles/${article.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ is_archived: false })
			});

			if (response.ok) {
				isArchived = false;
				article.is_archived = false;
			} else {
				throw new Error('Failed to unarchive');
			}
		} catch (error) {
			console.error('Failed to unarchive article:', error);
			alert('復元に失敗しました');
		} finally {
			isUpdating = false;
		}
	}
</script>

<div class="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
	<div class="flex justify-between items-start mb-2">
		<a
			href={article.url}
			target="_blank"
			rel="noopener noreferrer"
			class="text-lg font-semibold text-blue-600 hover:text-blue-800 flex-1"
			onclick={() => markAsRead()}
		>
			{article.title}
		</a>
	</div>

	{#if article.description}
		<p class="text-gray-600 text-sm mb-3 line-clamp-2">{article.description}</p>
	{/if}

	<!-- カテゴリバッジ -->
	{#if article.categories && article.categories.length > 0}
		<div class="flex gap-2 mb-3">
			{#each article.categories as category}
				<span
					class="text-xs px-2 py-1 rounded font-medium"
					style="background-color: {category.color}20; color: {category.color}"
				>
					{category.name}
				</span>
			{/each}
		</div>
	{/if}

	<div class="flex items-center justify-between text-xs text-gray-500 mb-3">
		<div class="flex items-center gap-2">
			{#if article.sites}
				<span class="bg-gray-100 px-2 py-1 rounded">{article.sites.name}</span>
			{/if}
			<span>{new Date(article.crawled_at).toLocaleDateString('ja-JP')}</span>
		</div>
		{#if article.matched_keywords && article.matched_keywords.length > 0}
			<div class="flex gap-1">
				{#each article.matched_keywords.slice(0, 3) as keyword}
					<span class="bg-blue-100 text-blue-700 px-2 py-1 rounded">{keyword}</span>
				{/each}
			</div>
		{/if}
	</div>

	<div class="flex gap-2">
		<button
			onclick={() => toggleReadLater()}
			disabled={isUpdating}
			class="text-sm px-3 py-1 rounded transition-colors duration-200 {readLater
				? 'bg-yellow-500 text-white'
				: 'bg-gray-200 text-gray-700'} {isUpdating
				? 'opacity-50 cursor-not-allowed'
				: 'hover:opacity-80'}"
		>
			{readLater ? '📌 保存済み' : '後で読む'}
		</button>
		<button
			onclick={() => toggleFavorite()}
			disabled={isUpdating}
			class="text-sm px-3 py-1 rounded transition-colors duration-200 {isFavorite
				? 'bg-red-500 text-white'
				: 'bg-gray-200 text-gray-700'} {isUpdating
				? 'opacity-50 cursor-not-allowed'
				: 'hover:opacity-80'}"
		>
			{isFavorite ? '⭐ お気に入り' : 'お気に入り'}
		</button>
		{#if showUnarchiveButton}
			<button
				onclick={() => unarchiveArticle()}
				disabled={isUpdating}
				class="text-sm px-3 py-1 rounded transition-colors duration-200 bg-green-200 text-green-700 {isUpdating
					? 'opacity-50 cursor-not-allowed'
					: 'hover:bg-green-300'}"
			>
				📤 復元
			</button>
		{:else if !isArchived}
			<button
				onclick={() => archiveArticle()}
				disabled={isUpdating}
				class="text-sm px-3 py-1 rounded transition-colors duration-200 bg-gray-200 text-gray-700 {isUpdating
					? 'opacity-50 cursor-not-allowed'
					: 'hover:bg-red-100 hover:text-red-700'}"
			>
				🗑️ アーカイブ
			</button>
		{/if}
	</div>
</div>
