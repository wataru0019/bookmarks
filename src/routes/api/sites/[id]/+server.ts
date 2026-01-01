import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import type { RequestHandler } from './$types';

// PATCH /api/sites/[id] - サイト更新（有効/無効切り替え）
export const PATCH: RequestHandler = async ({ params, request }) => {
	const { id } = params;
	const body = await request.json();

	const { data, error } = await supabase
		.from('sites')
		.update(body)
		.eq('id', id)
		.select()
		.single();

	if (error) {
		return json({ error: error.message }, { status: 500 });
	}

	return json(data);
};

// DELETE /api/sites/[id] - サイト削除
export const DELETE: RequestHandler = async ({ params }) => {
	const { id } = params;

	const { error } = await supabase.from('sites').delete().eq('id', id);

	if (error) {
		return json({ error: error.message }, { status: 500 });
	}

	return json({ success: true });
};
