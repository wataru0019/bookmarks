import type { PageLoad } from './$types';
import type { Article } from '$lib/supabase';

export const load: PageLoad = async ({ fetch }) => {
	const response = await fetch('/api/articles?is_favorite=true');
	const articles: Article[] = await response.json();

	// アーカイブ済みを除外
	const filteredArticles = articles.filter((a) => !a.is_archived);

	return {
		articles: filteredArticles
	};
};
