import type { PageLoad } from './$types';
import type { Article, Category } from '$lib/supabase';

export const load: PageLoad = async ({ fetch, url }) => {
	const showUnreadOnly = url.searchParams.get('unread') === 'true';

	let apiUrl = '/api/articles';
	if (showUnreadOnly) {
		apiUrl += '?is_read=false';
	}

	// 記事とカテゴリを並行取得
	const [articlesResponse, categoriesResponse] = await Promise.all([
		fetch(apiUrl),
		fetch('/api/categories')
	]);

	const articles: Article[] = await articlesResponse.json();
	const categories: Category[] = await categoriesResponse.json();

	// アーカイブ済みを除外
	const filteredArticles = articles.filter((a) => !a.is_archived);

	return {
		articles: filteredArticles,
		categories,
		showUnreadOnly
	};
};
