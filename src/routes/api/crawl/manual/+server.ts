import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { CRON_SECRET } from '$env/static/private';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';

/**
 * 手動クローリングエンドポイント
 * Supabase Edge Functionを呼び出す
 */
export const POST: RequestHandler = async () => {
	try {
		// デバッグ: 環境変数の確認
		console.log('CRON_SECRET exists:', !!CRON_SECRET);
		console.log('PUBLIC_SUPABASE_URL:', PUBLIC_SUPABASE_URL);

		// Supabase Edge Functionを呼び出す
		const response = await fetch(`${PUBLIC_SUPABASE_URL}/functions/v1/crawl-sites`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'Authorization': `Bearer ${CRON_SECRET || ''}`
			}
		});

		if (!response.ok) {
			const error = await response.json();
			return json({ error: error.error || 'クローリングに失敗しました' }, { status: 500 });
		}

		const result = await response.json();

		// 結果を整形して返す
		if (result.results && result.results.length > 0) {
			const firstResult = result.results[0];
			return json({
				site: firstResult.site,
				total: firstResult.total,
				inserted: firstResult.inserted,
				duplicates: firstResult.duplicates
			});
		}

		return json(result);
	} catch (error) {
		console.error('Failed to call Edge Function:', error);
		return json({ error: 'クローリング中にエラーが発生しました' }, { status: 500 });
	}
};
