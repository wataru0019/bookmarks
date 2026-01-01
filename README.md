# AI News Collector

複数のWebサイトから自動的にAI関連記事を収集し、効率的に情報収集できるパーソナルアプリケーション

## 技術スタック

- **フロントエンド**: SvelteKit + TypeScript
- **データベース**: Supabase (PostgreSQL)
- **デプロイ**: Cloudflare Pages
- **パッケージマネージャー**: pnpm

## 主な機能

### 基本機能

- 📰 **ニュース一覧表示**: 最新のAI関連記事を一覧表示
- 🔖 **後で読む**: 気になる記事を保存
- ⭐ **お気に入り**: 重要な記事をお気に入り登録
- 🗄️ **アーカイブ**: 読み終わった記事をアーカイブ
- 🌐 **サイト管理**: クローリング対象サイトの登録・管理

### 新機能（2026年1月実装）

#### 1. リアルタイムボタン状態更新 ✨
- ページをリロードせずに「後で読む」「お気に入り」の状態を即座に更新
- スムーズなアニメーション
- 連続クリック防止機能
- エラーハンドリング

#### 2. 記事検索機能 🔍
- キーワードで記事を高速検索
- PostgreSQL 全文検索インデックス使用
- デバウンス処理で快適な検索体験
- リアルタイム検索結果表示

#### 3. トピックごとのカテゴリ機能 🏷️
- 記事を自動的にカテゴリ分類
  - LLM（大規模言語モデル）
  - 機械学習
  - CV（コンピュータビジョン）
  - NLP（自然言語処理）
  - その他
- カテゴリフィルターで記事を絞り込み
- カラフルなカテゴリバッジ表示

#### 4. ニュースクローリングのバッチ処理 ⏰
- 毎日夜間に自動でニュースを収集
- Cron エンドポイント実装
- Supabase pg_cron または外部Cronサービスに対応

## セットアップ

### 1. 前提条件

- Node.js v18以上
- pnpm
- Supabase アカウント
- Cloudflare アカウント

### 2. プロジェクトのクローン

```bash
git clone <repository-url>
cd bookmarks
```

### 3. 依存関係のインストール

```bash
pnpm install
```

### 4. 環境変数の設定

`.env` ファイルを作成：

```bash
PUBLIC_SUPABASE_URL=your-supabase-url
PUBLIC_SUPABASE_ANON_KEY=your-anon-key
CRON_SECRET=your-secure-random-string
```

### 5. データベースのマイグレーション

Supabaseプロジェクトに以下のマイグレーションを適用：

1. `001_create_sites_table.sql` - サイトテーブル
2. `002_create_articles_table.sql` - 記事テーブル
3. `003_add_search_index.sql` - 全文検索インデックス
4. `004_create_categories.sql` - カテゴリテーブル
5. `005_setup_cron.sql` - Cron設定（手動設定が必要）

### 6. 開発サーバーの起動

```bash
pnpm run dev
```

http://localhost:5173 でアプリケーションが起動します。

## ビルドとデプロイ

### ビルド

```bash
pnpm run build
```

### Cloudflare Pages へデプロイ

```bash
pnpm run deploy
```

または Cloudflare Dashboard から GitHub連携でデプロイ

## Cron設定（バッチ処理）

デプロイ後、以下のいずれかの方法でCronを設定：

### 方法1: Supabase pg_cron

1. Supabase Dashboard で pg_cron 拡張機能を有効化
2. SQL Editor で以下を実行：

```sql
SELECT cron.schedule(
  'daily-crawl',
  '0 12 * * *',  -- 毎日12:00 UTC (21:00 JST)
  $$
  SELECT net.http_post(
    url := 'https://your-app.pages.dev/api/cron/crawl',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer YOUR_CRON_SECRET"}'::jsonb
  );
  $$
);
```

### 方法2: 外部Cronサービス

- [cron-job.org](https://cron-job.org)
- [EasyCron](https://www.easycron.com)

などを使用して、`/api/cron/crawl` エンドポイントを定期的に呼び出す

## プロジェクト構造

```
bookmarks/
├── src/
│   ├── lib/
│   │   ├── components/
│   │   │   ├── ArticleCard.svelte      # 記事カード（リアルタイム更新対応）
│   │   │   ├── SearchBar.svelte        # 検索バー
│   │   │   ├── ErrorMessage.svelte
│   │   │   └── LoadingSpinner.svelte
│   │   ├── server/
│   │   │   └── categorizer.ts          # カテゴリ自動分類ロジック
│   │   └── supabase.ts                 # Supabase クライアント
│   ├── routes/
│   │   ├── api/
│   │   │   ├── articles/
│   │   │   │   ├── [id]/+server.ts
│   │   │   │   ├── search/+server.ts   # 検索API
│   │   │   │   └── +server.ts
│   │   │   ├── categories/+server.ts   # カテゴリAPI
│   │   │   ├── cron/
│   │   │   │   └── crawl/+server.ts    # Cronエンドポイント
│   │   │   ├── crawl/
│   │   │   │   └── manual/+server.ts
│   │   │   └── sites/
│   │   ├── archived/                   # アーカイブページ
│   │   ├── favorites/                  # お気に入りページ
│   │   ├── read-later/                 # 後で読むページ
│   │   ├── sites/                      # サイト管理ページ
│   │   ├── +page.svelte                # メインページ（検索・カテゴリフィルター付き）
│   │   ├── +page.ts
│   │   └── +layout.svelte
│   └── app.html
├── supabase/
│   └── migrations/                     # データベースマイグレーション
├── .documents/                         # プロジェクトドキュメント
│   ├── Implementation.md
│   ├── ImprovementPlan.md
│   ├── FeatureRequest.md
│   ├── DEPLOYMENT.md
│   └── DEVELOPMENT_LOG.md
├── wrangler.toml
├── package.json
└── README.md
```

## 使い方

### 1. サイトの登録

1. 「サイト管理」ページへ移動
2. 「新規サイト登録」をクリック
3. URL、サイト名、説明を入力して保存

### 2. 手動クローリング

- 「サイト管理」ページで各サイトの「クローリング」ボタンをクリック

### 3. 記事の管理

- **後で読む**: 記事カードの「後で読む」ボタンをクリック
- **お気に入り**: 記事カードの「お気に入り」ボタンをクリック
- **アーカイブ**: 記事カードの「アーカイブ」ボタンをクリック

### 4. 記事の検索

- トップページの検索バーにキーワードを入力
- リアルタイムで検索結果が表示されます

### 5. カテゴリフィルター

- トップページのカテゴリボタンをクリックして絞り込み

## データベーススキーマ

### sites テーブル
```sql
- id: UUID (PK)
- url: TEXT
- name: TEXT
- description: TEXT
- is_active: BOOLEAN
- created_at: TIMESTAMP
- last_crawled_at: TIMESTAMP
```

### articles テーブル
```sql
- id: UUID (PK)
- site_id: UUID (FK)
- url: TEXT (UNIQUE)
- title: TEXT
- description: TEXT
- published_at: TIMESTAMP
- crawled_at: TIMESTAMP
- is_read: BOOLEAN
- is_favorite: BOOLEAN
- read_later: BOOLEAN
- is_archived: BOOLEAN
- matched_keywords: TEXT[]
- created_at: TIMESTAMP
```

### categories テーブル
```sql
- id: UUID (PK)
- name: TEXT (UNIQUE)
- description: TEXT
- color: TEXT
- created_at: TIMESTAMP
```

### article_categories テーブル
```sql
- article_id: UUID (FK)
- category_id: UUID (FK)
- created_at: TIMESTAMP
- PRIMARY KEY: (article_id, category_id)
```

## 開発

### 型チェック

```bash
pnpm run check
```

### 開発サーバー（watch モード）

```bash
pnpm run check:watch
```

### ビルド

```bash
pnpm run build
```

### プレビュー

```bash
pnpm run preview
```

## トラブルシューティング

### ビルドエラー

環境変数が正しく設定されているか確認：
```bash
echo $PUBLIC_SUPABASE_URL
echo $PUBLIC_SUPABASE_ANON_KEY
```

### データベース接続エラー

1. Supabase プロジェクトが起動しているか確認
2. API キーが正しいか確認
3. RLS（Row Level Security）ポリシーを確認

### Cron が実行されない

1. CRON_SECRET が正しく設定されているか確認
2. エンドポイント URL が正しいか確認
3. Supabase pg_cron が有効化されているか確認

## ライセンス

MIT

## 作成者

Created with Claude Code

## 更新履歴

### v1.1.0 (2026-01-01)
- ✨ リアルタイムボタン状態更新機能を追加
- 🔍 記事検索機能を追加
- 🏷️ トピックごとのカテゴリ機能を追加
- ⏰ ニュースクローリングのバッチ処理を追加

### v1.0.0 (2024-12-27)
- 🎉 初回リリース
- 基本的なニュース収集・管理機能
