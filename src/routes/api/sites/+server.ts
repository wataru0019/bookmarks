import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import type { RequestHandler } from './$types';

// GET /api/sites - サイト一覧取得
export const GET: RequestHandler = async () => {
	const { data, error } = await supabase
		.from('sites')
		.select('*')
		.order('created_at', { ascending: false });

	if (error) {
		return json({ error: error.message }, { status: 500 });
	}

	return json(data);
};

// POST /api/sites - サイト登録
export const POST: RequestHandler = async ({ request }) => {
	const body = await request.json();
	const { url, name, description } = body;

	// バリデーション
	if (!url || !name) {
		return json({ error: 'URL and name are required' }, { status: 400 });
	}

	const { data, error } = await supabase
		.from('sites')
		.insert([{ url, name, description }])
		.select()
		.single();

	if (error) {
		return json({ error: error.message }, { status: 500 });
	}

	return json(data, { status: 201 });
};
