import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import type { RequestHandler } from './$types';

// GET /api/articles - 記事一覧取得（クエリパラメータでフィルタリング）
export const GET: RequestHandler = async ({ url }) => {
	const readLater = url.searchParams.get('read_later');
	const isFavorite = url.searchParams.get('is_favorite');
	const isRead = url.searchParams.get('is_read');

	let query = supabase
		.from('articles')
		.select(`
			*,
			sites(name),
			article_categories(
				categories(*)
			)
		`)
		.order('crawled_at', { ascending: false });

	if (readLater === 'true') {
		query = query.eq('read_later', true);
	}
	if (isFavorite === 'true') {
		query = query.eq('is_favorite', true);
	}
	if (isRead === 'false') {
		query = query.eq('is_read', false);
	}

	const { data, error } = await query;

	if (error) {
		return json({ error: error.message }, { status: 500 });
	}

	// データを整形：article_categories.categories を categories に変換
	const articles = data?.map((article: any) => ({
		...article,
		categories: article.article_categories?.map((ac: any) => ac.categories).filter(Boolean) || []
	}));

	return json(articles);
};
