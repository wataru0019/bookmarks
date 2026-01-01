<script lang="ts">
	import '../app.css';
	import { page } from '$app/stores';

	const navItems = [
		{ href: '/', label: '新着', icon: '📰' },
		{ href: '/read-later', label: '後で読む', icon: '📌' },
		{ href: '/favorites', label: 'お気に入り', icon: '⭐' },
		{ href: '/archived', label: 'アーカイブ', icon: '🗑️' },
		{ href: '/sites', label: 'サイト', icon: '⚙️' }
	];
</script>

<div class="min-h-screen flex flex-col">
	<!-- メインコンテンツ -->
	<main class="flex-1 pb-20">
		<slot />
	</main>

	<!-- ボトムナビゲーション -->
	<nav class="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg">
		<div class="flex justify-around items-center h-16">
			{#each navItems as item}
				<a
					href={item.href}
					class="flex flex-col items-center justify-center flex-1 h-full {$page.url.pathname === item.href ? 'text-blue-500' : 'text-gray-600'} hover:text-blue-500 transition-colors"
				>
					<span class="text-xl mb-1">{item.icon}</span>
					<span class="text-xs">{item.label}</span>
				</a>
			{/each}
		</div>
	</nav>
</div>
