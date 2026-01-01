import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import type { RequestHandler } from './$types';

// PATCH /api/articles/[id] - 記事ステータス更新（後で読む、お気に入り、既読）
export const PATCH: RequestHandler = async ({ params, request }) => {
	const { id } = params;
	const body = await request.json();

	const { data, error } = await supabase
		.from('articles')
		.update(body)
		.eq('id', id)
		.select()
		.single();

	if (error) {
		return json({ error: error.message }, { status: 500 });
	}

	return json(data);
};
