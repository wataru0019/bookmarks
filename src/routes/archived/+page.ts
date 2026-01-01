import type { PageLoad } from './$types';
import type { Article } from '$lib/supabase';

export const load: PageLoad = async ({ fetch }) => {
	const response = await fetch('/api/articles');
	const articles: Article[] = await response.json();

	// アーカイブ済みのみ表示
	const archivedArticles = articles.filter((a) => a.is_archived);

	return {
		articles: archivedArticles
	};
};
