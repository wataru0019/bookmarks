# デプロイメントガイド

## 概要

このアプリケーションは以下の構成で動作します:
- **フロントエンド**: SvelteKit on Cloudflare Pages
- **データベース**: Supabase PostgreSQL
- **クローリング**: Supabase Edge Functions
- **定期実行**: PostgreSQL pg_cron

## セットアップ手順

### 1. Supabaseプロジェクトのセットアップ

#### データベースマイグレーション
マイグレーションはすでに適用済みです:
- `20251227084624_create_sites_table.sql`
- `20251227084625_create_articles_table.sql`

#### Edge Functionのデプロイ
```bash
# Supabase CLIでログイン
npx supabase login

# Edge Functionをデプロイ
npx supabase functions deploy crawl-sites --project-ref kxcnjwqhhhlawddzjtou
```

#### Edge Functionの環境変数設定
```bash
# CRON_SECRETを設定（必要に応じて変更）
npx supabase secrets set CRON_SECRET=your-strong-random-secret --project-ref kxcnjwqhhhlawddzjtou
```

### 2. Cronジョブの設定

cronジョブはすでに設定済みです（毎日UTC 0時 = JST 9時に実行）。

確認方法:
```sql
-- Supabase SQL Editorで実行
SELECT * FROM cron.job;
```

cronジョブを削除する場合:
```sql
SELECT cron.unschedule('crawl-ai-news');
```

### 3. Cloudflare Pagesへのデプロイ

#### 環境変数の設定
Cloudflare Pagesのダッシュボードで以下の環境変数を設定:
- `PUBLIC_SUPABASE_URL`: https://kxcnjwqhhhlawddzjtou.supabase.co
- `PUBLIC_SUPABASE_ANON_KEY`: (Supabaseダッシュボードから取得)
- `CRON_SECRET`: (Edge Functionで設定したものと同じ値)

#### ビルドとデプロイ
```bash
# ビルド
pnpm run build

# デプロイ（初回）
npx wrangler pages deploy

# 継続的デプロイはGitHubと連携
```

### 4. 動作確認

#### 手動クローリングのテスト
1. アプリにアクセス
2. 「サイト管理」ページでサイトを登録
3. 「クロール」ボタンをクリックして手動実行

#### Cronジョブのテスト
```sql
-- Supabase SQL Editorで手動実行
SELECT
  status,
  content::text
FROM
  http((
    'POST',
    'https://kxcnjwqhhhlawddzjtou.supabase.co/functions/v1/crawl-sites',
    ARRAY[http_header('Authorization', 'Bearer YOUR_CRON_SECRET')],
    'application/json',
    '{}'
  )::http_request);
```

## トラブルシューティング

### Edge Functionが動作しない
1. Edge Functionのログを確認
```bash
npx supabase functions logs crawl-sites --project-ref kxcnjwqhhhlawddzjtou
```

2. 環境変数が設定されているか確認
```bash
npx supabase secrets list --project-ref kxcnjwqhhhlawddzjtou
```

### Cronジョブが実行されない
1. pg_cronとhttp拡張機能が有効化されているか確認
```sql
SELECT * FROM pg_extension WHERE extname IN ('pg_cron', 'http');
```

2. cronジョブの実行履歴を確認
```sql
SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;
```

## 追加設定

### RLS (Row Level Security)
現在、sitesとarticlesテーブルではRLSが無効になっています。
認証を追加する場合は、RLSポリシーを設定してください。

### カスタムドメイン
Cloudflare Pagesでカスタムドメインを設定できます。

### モニタリング
- Supabase Dashboard: データベースとEdge Functionのモニタリング
- Cloudflare Analytics: トラフィックとパフォーマンスの分析
