import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import type { RequestHandler } from './$types';

// GET /api/categories - カテゴリ一覧取得
export const GET: RequestHandler = async () => {
	const { data, error } = await supabase
		.from('categories')
		.select('*')
		.order('name');

	if (error) {
		return json({ error: error.message }, { status: 500 });
	}

	return json(data);
};
