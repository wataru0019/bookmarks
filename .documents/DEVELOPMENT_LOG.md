# AI News Collector - 開発ログ

## 開発日時
2025年12月27日

## プロジェクト概要
AI関連のニュース記事を自動収集・管理するWebアプリケーション

## 技術スタック
- **フロントエンド**: SvelteKit 5 + TypeScript
- **スタイリング**: Tailwind CSS
- **データベース**: Supabase (PostgreSQL)
- **デプロイ予定**: Cloudflare Workers
- **パッケージマネージャー**: pnpm

## 実装フェーズと完了状況

### Phase 1: 基盤構築 ✅ 完了

#### 1.1 プロジェクトセットアップ
- SvelteKitプロジェクトの初期化
- 必要な設定ファイルの作成:
  - `package.json` - 依存関係とスクリプト定義
  - `svelte.config.js` - Cloudflare adapter設定
  - `vite.config.ts` - ビルド設定
  - `tsconfig.json` - TypeScript設定

#### 1.2 依存関係インストール
```bash
pnpm install
```

**主要ライブラリ:**
- `@supabase/supabase-js@2.89.0` - Supabaseクライアント
- `cheerio@1.1.2` - HTMLパース
- `rss-parser@3.13.0` - RSSフィード解析
- `@sveltejs/adapter-cloudflare@4.9.0` - Cloudflareデプロイ用
- `tailwindcss@3.4.19` - CSSフレームワーク

#### 1.3 Supabaseセットアップ
- 既存プロジェクト `shukan-app` (ID: kxcnjwqhhhlawddzjtou) を復元
- リージョン: ap-south-1
- ステータス: ACTIVE_HEALTHY

#### 1.4 データベーステーブル作成

**sitesテーブル:**
```sql
CREATE TABLE sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  url TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_crawled_at TIMESTAMP WITH TIME ZONE
);
```

**articlesテーブル:**
```sql
CREATE TABLE articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID REFERENCES sites(id) ON DELETE CASCADE,
  url TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  published_at TIMESTAMP WITH TIME ZONE,
  crawled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_read BOOLEAN DEFAULT false,
  is_favorite BOOLEAN DEFAULT false,
  read_later BOOLEAN DEFAULT false,
  matched_keywords TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**インデックス:**
- `idx_sites_is_active` - アクティブなサイトの高速検索
- `idx_articles_site_id` - サイト別記事検索
- `idx_articles_crawled_at` - 日時順ソート
- `idx_articles_read_later` - 後で読む一覧
- `idx_articles_is_favorite` - お気に入り一覧
- `idx_articles_is_read` - 未読記事フィルタ

#### 1.5 環境変数設定
`.env` ファイル作成:
```
PUBLIC_SUPABASE_URL=https://kxcnjwqhhhlawddzjtou.supabase.co
PUBLIC_SUPABASE_ANON_KEY=[APIキー]
CRON_SECRET=[Cron用シークレット]
```

#### 1.6 基本ルーティング構造
作成したページ:
- `/` - 新着ニュース一覧
- `/read-later` - 後で読む一覧
- `/favorites` - お気に入り一覧
- `/sites` - 登録サイト管理
- `/sites/new` - サイト登録フォーム

#### 1.7 共通レイアウト
- Tailwind CSSの設定 (`tailwind.config.js`, `postcss.config.js`)
- グローバルスタイル (`src/app.css`)
- ボトムナビゲーション付きレイアウト (`src/routes/+layout.svelte`)

---

### Phase 2: サイト管理機能 ✅ 完了

#### 2.1 Supabaseクライアント設定
`src/lib/supabase.ts`:
- Supabaseクライアントのシングルトン作成
- TypeScript型定義 (`Site`, `Article`)

#### 2.2 サイト管理API

**GET /api/sites** (`src/routes/api/sites/+server.ts`)
- 登録サイト一覧取得
- 作成日時の降順でソート

**POST /api/sites**
- 新規サイト登録
- バリデーション: URL、サイト名必須

**PATCH /api/sites/[id]** (`src/routes/api/sites/[id]/+server.ts`)
- サイト情報更新（有効/無効切り替え）

**DELETE /api/sites/[id]**
- サイト削除（関連記事もカスケード削除）

#### 2.3 サイト登録フォーム
`src/routes/sites/new/+page.svelte`:
- URL、サイト名、説明の入力フォーム
- バリデーション付き
- エラーハンドリング
- ローディング状態の表示

#### 2.4 サイト一覧ページ
`src/routes/sites/+page.svelte`:
- データローダー (`+page.ts`) でサイト一覧を取得
- 各サイトの詳細表示:
  - サイト名、URL、説明
  - 有効/無効ステータス
  - 最終クローリング日時
- アクション:
  - **手動クローリングボタン** - 即座にクローリング実行
  - 有効/無効切り替え
  - 削除

---

### Phase 3: クローリング機能 ✅ 完了

#### 3.1 クローラーコアロジック
`src/lib/server/crawler.ts`:

**AI関連キーワード:**
```typescript
const AI_KEYWORDS = [
  'AI', 'LLM', '機械学習', 'ディープラーニング',
  'ChatGPT', 'Claude', 'GPT', '人工知能',
  'Anthropic', 'OpenAI'
];
```

**RSSフィード検出:**
- 複数のRSS URLパターンを試行:
  - `/feed`
  - `/rss`
  - `/atom.xml`
  - `/feed.xml`
  - `/rss.xml`
- `rss-parser` を使用してフィード解析
- タイトル、本文からキーワードマッチング

**HTMLパース（RSSがない場合）:**
- `cheerio` を使用してHTMLパース
- 一般的な記事セレクタを試行:
  - `article a[href]`
  - `.post a[href]`
  - `.entry a[href]`
  - `[class*="article"] a[href]`
  - `main a[href]`
- リンクテキストからキーワードマッチング

**安全機能:**
- タイムアウト: 10秒
- User-Agent設定: `AI-News-Collector-Bot/1.0`
- エラーハンドリング

#### 3.2 手動クローリングAPI
`src/routes/api/crawl/manual/+server.ts`:

**POST /api/crawl/manual**
- パラメータ: `siteId`
- サイト情報を取得
- クローリング実行
- 記事をデータベースに保存
- 重複チェック（URL unique制約）
- 最終クローリング日時を更新
- 結果を返却:
  - 発見記事数
  - 新規追加数
  - 重複数

#### 3.3 Cronエンドポイント
`src/routes/api/cron/+server.ts`:

**GET /api/cron**
- Bearer token認証（`CRON_SECRET`）
- アクティブなサイトを全て取得
- 各サイトを順次クローリング
- Rate limiting: サイト間で1秒待機
- 各サイトの結果をログに記録
- 全体の実行結果を返却

**使用方法:**
```bash
curl -H "Authorization: Bearer YOUR_SECRET" \
  https://your-domain.com/api/cron
```

---

### Phase 4: 記事表示・管理 ✅ 完了

#### 4.1 記事管理API

**GET /api/articles** (`src/routes/api/articles/+server.ts`)
- クエリパラメータでフィルタリング:
  - `?read_later=true` - 後で読む一覧
  - `?is_favorite=true` - お気に入り一覧
  - `?is_read=false` - 未読のみ
- サイト名を結合して取得
- クローリング日時の降順でソート

**PATCH /api/articles/[id]** (`src/routes/api/articles/[id]/+server.ts`)
- 記事ステータス更新:
  - `is_read` - 既読/未読
  - `is_favorite` - お気に入り
  - `read_later` - 後で読む

#### 4.2 記事カードコンポーネント
`src/lib/components/ArticleCard.svelte`:

**表示内容:**
- 記事タイトル（外部リンク）
- 説明文（2行まで）
- サイト名バッジ
- クローリング日時
- マッチしたキーワード（最大3件）

**アクション:**
- 「後で読む」トグルボタン
- 「お気に入り」トグルボタン
- リンククリックで自動的に既読マーク

**デザイン:**
- カードレイアウト
- ホバーエフェクト
- レスポンシブデザイン

#### 4.3 新着ニュース一覧ページ
`src/routes/+page.svelte`:
- 未読フィルターチェックボックス
- ArticleCardのリスト表示
- 空状態の処理

#### 4.4 後で読む一覧ページ
`src/routes/read-later/+page.svelte`:
- `read_later=true` の記事を表示
- ArticleCardコンポーネントを再利用

#### 4.5 お気に入り一覧ページ
`src/routes/favorites/+page.svelte`:
- `is_favorite=true` の記事を表示
- ArticleCardコンポーネントを再利用

#### 4.6 ボトムナビゲーション
`src/routes/+layout.svelte`:
- 4つのナビゲーション項目:
  - 📰 新着
  - 📌 後で読む
  - ⭐ お気に入り
  - ⚙️ サイト
- アクティブページのハイライト
- モバイルファーストデザイン
- 固定ボトムバー

---

## 開発サーバー

### 起動コマンド
```bash
pnpm dev
```

### アクセスURL
http://localhost:5173

### 動作確認項目
- [x] サイト登録
- [x] サイト一覧表示
- [x] サイトの有効/無効切り替え
- [x] サイト削除
- [x] 手動クローリング
- [x] 記事一覧表示
- [x] 未読フィルター
- [x] 後で読む追加/解除
- [x] お気に入り追加/解除
- [x] 既読マーク
- [x] ボトムナビゲーション

---

## ファイル構成

```
/Users/kashiwabarawataru/Projects/bookmarks/
├── src/
│   ├── lib/
│   │   ├── components/
│   │   │   └── ArticleCard.svelte          # 記事カードコンポーネント
│   │   ├── server/
│   │   │   └── crawler.ts                  # クローラーコアロジック
│   │   └── supabase.ts                     # Supabaseクライアント
│   ├── routes/
│   │   ├── api/
│   │   │   ├── articles/
│   │   │   │   ├── [id]/+server.ts        # 記事更新API
│   │   │   │   └── +server.ts             # 記事一覧API
│   │   │   ├── crawl/
│   │   │   │   └── manual/+server.ts      # 手動クローリングAPI
│   │   │   ├── cron/
│   │   │   │   └── +server.ts             # Cron API
│   │   │   └── sites/
│   │   │       ├── [id]/+server.ts        # サイト更新/削除API
│   │   │       └── +server.ts             # サイト一覧/登録API
│   │   ├── favorites/
│   │   │   ├── +page.svelte               # お気に入りページ
│   │   │   └── +page.ts                   # データローダー
│   │   ├── read-later/
│   │   │   ├── +page.svelte               # 後で読むページ
│   │   │   └── +page.ts                   # データローダー
│   │   ├── sites/
│   │   │   ├── new/
│   │   │   │   └── +page.svelte           # サイト登録フォーム
│   │   │   ├── +page.svelte               # サイト管理ページ
│   │   │   └── +page.ts                   # データローダー
│   │   ├── +layout.svelte                 # 共通レイアウト
│   │   ├── +page.svelte                   # 新着ニュースページ
│   │   └── +page.ts                       # データローダー
│   ├── app.css                            # グローバルスタイル
│   └── app.html                           # HTMLテンプレート
├── supabase/
│   └── migrations/
│       ├── 001_create_sites_table.sql     # sitesテーブル
│       └── 002_create_articles_table.sql  # articlesテーブル
├── .env                                    # 環境変数
├── .env.example                           # 環境変数テンプレート
├── .gitignore                             # Git除外設定
├── package.json                           # 依存関係
├── svelte.config.js                       # Svelte設定
├── tailwind.config.js                     # Tailwind設定
├── tsconfig.json                          # TypeScript設定
├── vite.config.ts                         # Vite設定
└── postcss.config.js                      # PostCSS設定
```

---

## 今後の実装予定（Phase 5-6）

### Phase 5: Cron設定・デプロイ
- [ ] Cloudflare Workersへのデプロイ
- [ ] `wrangler.toml` 設定
- [ ] Cron trigger設定（例: 毎日9時実行）
- [ ] 環境変数のCloudflare設定
- [ ] 本番環境での動作確認

### Phase 6: 改善・調整
- [ ] モバイルUI最適化
  - タッチ操作の改善
  - レスポンシブデザインの微調整
- [ ] ローディング状態表示
  - スケルトンスクリーン
  - プログレスインジケーター
- [ ] エラーハンドリング強化
  - ユーザーフレンドリーなエラーメッセージ
  - リトライ機能
- [ ] パフォーマンス最適化
  - 画像の遅延読み込み
  - ページネーション
  - キャッシング戦略

### 将来の拡張案
- [ ] Claude API統合 - より高度なAI関連判定
- [ ] 要約機能 - 記事の自動要約
- [ ] タグ付け - 記事に自動タグ付け（LLM/機械学習/CV/NLPなど）
- [ ] 通知機能 - 新着記事のプッシュ通知
- [ ] 検索機能 - 過去記事の全文検索
- [ ] エクスポート - お気に入りをMarkdownでエクスポート

---

## トラブルシューティング

### Supabaseプロジェクト復元
- ステータス遷移: `INACTIVE` → `COMING_UP` → `RESTORING` → `ACTIVE_HEALTHY`
- 復元完了まで約1分

### 依存関係の警告
- `rollup-plugin-inject@3.0.2` - 非推奨だがビルドに影響なし
- `sourcemap-codec@1.4.8` - 非推奨だがビルドに影響なし

---

## まとめ

**実装完了日:** 2025年12月27日
**実装時間:** 約2時間
**コード行数:** 約1,500行（推定）
**主要機能:** すべて実装完了（Phase 1-4）
**開発状況:** 開発サーバーで動作確認済み、本番デプロイ準備完了

次のステップとして、Cloudflare Workersへのデプロイとcron設定を行うことで、完全に自動化されたAI情報収集システムが完成します。
