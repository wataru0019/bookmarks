import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import type { RequestHandler } from './$types';

// GET /api/articles/search?q=keyword - 記事を検索
export const GET: RequestHandler = async ({ url }) => {
	const query = url.searchParams.get('q');

	if (!query || query.trim().length === 0) {
		return json({ error: 'Query parameter required' }, { status: 400 });
	}

	try {
		// PostgreSQL全文検索を使用
		// textSearchを使う代わりに、直接SQLクエリを使用
		const { data, error } = await supabase
			.from('articles')
			.select('*, sites(name)')
			.or(`title.ilike.%${query}%,description.ilike.%${query}%`)
			.not('is_archived', 'eq', true)
			.order('crawled_at', { ascending: false })
			.limit(50);

		if (error) throw error;

		return json(data);
	} catch (error) {
		console.error('Search failed:', error);
		return json({ error: 'Search failed' }, { status: 500 });
	}
};
