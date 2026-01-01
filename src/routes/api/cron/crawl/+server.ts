import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import { assignCategories } from '$lib/server/categorizer';
import type { RequestHandler } from './$types';
import { CRON_SECRET } from '$env/static/private';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';

/**
 * Cronエンドポイント
 * 毎日夜間に自動でクローリングを実行
 *
 * セキュリティ: CRON_SECRET で認証
 */
export const GET: RequestHandler = async ({ request }) => {
	// Cron からのリクエストか検証
	const authHeader = request.headers.get('Authorization');

	if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	try {
		// アクティブなサイト一覧を取得
		const { data: sites, error: sitesError } = await supabase
			.from('sites')
			.select('*')
			.eq('is_active', true);

		if (sitesError) throw sitesError;

		const results = [];

		// 各サイトをクローリング（Supabase Edge Functionを呼び出し）
		for (const site of sites || []) {
			try {
				// Supabase Edge Function を呼び出してクローリング実行
				const response = await fetch(`${PUBLIC_SUPABASE_URL}/functions/v1/crawl-sites`, {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						'Authorization': `Bearer ${CRON_SECRET}`
					}
				});

				if (response.ok) {
					const result = await response.json();
					results.push({
						site: site.name,
						success: true,
						result
					});
				} else {
					results.push({
						site: site.name,
						success: false,
						error: 'Failed to crawl'
					});
				}

				// Rate limiting: サイト間で1秒待機
				await new Promise((resolve) => setTimeout(resolve, 1000));
			} catch (error) {
				console.error(`Failed to crawl ${site.url}:`, error);
				results.push({
					site: site.name,
					success: false,
					error: error instanceof Error ? error.message : 'Unknown error'
				});
			}
		}

		return json({
			success: true,
			crawled_sites: sites?.length || 0,
			results
		});
	} catch (error) {
		console.error('Cron job failed:', error);
		return json(
			{ error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown' },
			{ status: 500 }
		);
	}
};
