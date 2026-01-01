# 機能改善実装計画

## 概要

このドキュメントは `.claude/.plan/improvement.md` に記載された4つの改善要望に対する実装計画です。

---

## 改善要望一覧

1. **トピックごとのカテゴリ機能**
2. **ニュースクローリングのバッチ処理（毎日夜間実行）**
3. **リアルタイムボタン状態更新**
4. **記事検索機能**

---

## 1. トピックごとのカテゴリ機能

### 1.1 目的
ニュース一覧ページで記事をトピック別に分類・表示し、ユーザーが興味のあるカテゴリの記事を見つけやすくする。

### 1.2 データベース変更

#### `categories` テーブル作成
```sql
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  color TEXT, -- UIでの表示色（例: #FF6B6B）
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- デフォルトカテゴリを挿入
INSERT INTO categories (name, description, color) VALUES
  ('LLM', '大規模言語モデル関連', '#3B82F6'),
  ('機械学習', '機械学習・ディープラーニング', '#10B981'),
  ('CV', 'コンピュータビジョン', '#F59E0B'),
  ('NLP', '自然言語処理', '#8B5CF6'),
  ('その他', 'その他のAI関連トピック', '#6B7280');
```

#### `article_categories` 中間テーブル（多対多リレーション）
```sql
CREATE TABLE article_categories (
  article_id UUID REFERENCES articles(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (article_id, category_id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_article_categories_article_id ON article_categories(article_id);
CREATE INDEX idx_article_categories_category_id ON article_categories(category_id);
```

### 1.3 自動カテゴリ分類ロジック

クローリング時にキーワードマッチングでカテゴリを自動付与：

```typescript
// src/lib/server/categorizer.ts
interface CategoryRule {
  categoryName: string;
  keywords: string[];
}

const CATEGORY_RULES: CategoryRule[] = [
  {
    categoryName: 'LLM',
    keywords: ['GPT', 'Claude', 'LLM', '大規模言語モデル', 'ChatGPT', 'Gemini']
  },
  {
    categoryName: '機械学習',
    keywords: ['機械学習', 'ディープラーニング', 'ニューラルネット', '深層学習']
  },
  {
    categoryName: 'CV',
    keywords: ['画像認識', 'コンピュータビジョン', '物体検出', 'Stable Diffusion']
  },
  {
    categoryName: 'NLP',
    keywords: ['自然言語処理', 'NLP', 'テキスト生成', '感情分析']
  }
];

export async function assignCategories(article: {
  title: string;
  description: string;
}): Promise<string[]> {
  const text = `${article.title} ${article.description}`.toLowerCase();
  const matchedCategories: string[] = [];

  for (const rule of CATEGORY_RULES) {
    const matched = rule.keywords.some(keyword =>
      text.includes(keyword.toLowerCase())
    );
    if (matched) {
      matchedCategories.push(rule.categoryName);
    }
  }

  // マッチしなかった場合は「その他」
  if (matchedCategories.length === 0) {
    matchedCategories.push('その他');
  }

  return matchedCategories;
}
```

### 1.4 フロントエンド実装

#### カテゴリフィルター追加（`src/routes/+page.svelte`）
```svelte
<script lang="ts">
  import type { PageData } from './$types';
  import ArticleCard from '$lib/components/ArticleCard.svelte';

  let { data }: { data: PageData } = $props();
  let selectedCategory = $state<string | null>(null);

  const filteredArticles = $derived(
    selectedCategory
      ? data.articles.filter(a =>
          a.categories?.some(c => c.name === selectedCategory)
        )
      : data.articles
  );
</script>

<div class="container mx-auto p-4">
  <!-- カテゴリフィルター -->
  <div class="flex gap-2 mb-6 overflow-x-auto">
    <button
      onclick={() => selectedCategory = null}
      class="px-4 py-2 rounded-full {!selectedCategory ? 'bg-blue-500 text-white' : 'bg-gray-200'}"
    >
      すべて
    </button>
    {#each data.categories as category}
      <button
        onclick={() => selectedCategory = category.name}
        class="px-4 py-2 rounded-full {selectedCategory === category.name ? 'bg-blue-500 text-white' : 'bg-gray-200'}"
        style="background-color: {selectedCategory === category.name ? category.color : ''}"
      >
        {category.name}
      </button>
    {/each}
  </div>

  <!-- 記事一覧 -->
  <div class="space-y-4">
    {#each filteredArticles as article}
      <ArticleCard {article} />
    {/each}
  </div>
</div>
```

#### ArticleCard にカテゴリバッジ追加
```svelte
<!-- src/lib/components/ArticleCard.svelte -->
<div class="flex gap-2 mb-2">
  {#if article.categories}
    {#each article.categories as category}
      <span
        class="text-xs px-2 py-1 rounded"
        style="background-color: {category.color}20; color: {category.color}"
      >
        {category.name}
      </span>
    {/each}
  {/if}
</div>
```

### 1.5 実装タスク
- [ ] マイグレーション作成（categories, article_categories テーブル）
- [ ] カテゴリ自動分類ロジック実装
- [ ] クローリング処理にカテゴリ付与を追加
- [ ] カテゴリフィルターUI実装
- [ ] ArticleCard にカテゴリバッジ表示

---

## 2. ニュースクローリングのバッチ処理（毎日夜間実行）

### 2.1 目的
手動でクローリングを実行する必要をなくし、毎日夜間に自動でニュースを取得する。

### 2.2 実装方法

既存の `Implementation.md` では Cloudflare Workers の Cron Trigger を使用する計画がありますが、より詳細に設計します。

#### Cloudflare Workers Cron設定

**wrangler.toml**
```toml
name = "ai-news-collector"
main = "build/index.js"
compatibility_date = "2024-12-27"

[triggers]
crons = ["0 21 * * *"] # 毎日21時（日本時間）に実行
```

#### Cronエンドポイント実装

**src/routes/api/cron/crawl/+server.ts**
```typescript
import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import { crawlSite } from '$lib/server/crawler';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request, platform }) => {
  // Cloudflare Cron からのリクエストか検証
  const cronSecret = platform?.env?.CRON_SECRET;
  const authHeader = request.headers.get('Authorization');

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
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

    // 各サイトをクローリング（直列実行で負荷を分散）
    for (const site of sites) {
      try {
        const articles = await crawlSite(site.url);

        // 記事をDBに保存
        for (const article of articles) {
          const { data, error } = await supabase
            .from('articles')
            .upsert({
              site_id: site.id,
              url: article.url,
              title: article.title,
              description: article.description,
              published_at: article.publishedAt,
              matched_keywords: article.matchedKeywords
            }, {
              onConflict: 'url', // 重複は無視
              ignoreDuplicates: true
            });

          if (!error && data) {
            results.push(data);
          }
        }

        // 最終クローリング日時を更新
        await supabase
          .from('sites')
          .update({ last_crawled_at: new Date().toISOString() })
          .eq('id', site.id);

      } catch (error) {
        console.error(`Failed to crawl ${site.url}:`, error);
      }

      // Rate limiting: サイト間で1秒待機
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    return json({
      success: true,
      crawled_sites: sites.length,
      new_articles: results.length
    });

  } catch (error) {
    console.error('Cron job failed:', error);
    return json({ error: 'Internal server error' }, { status: 500 });
  }
};
```

### 2.3 環境変数設定

**.env**
```bash
CRON_SECRET=your-secure-random-string-here
```

**Cloudflare Workers でも同様に設定**
```bash
wrangler secret put CRON_SECRET
```

### 2.4 手動実行エンドポイント（開発・テスト用）

**src/routes/api/crawl/manual/+server.ts**
```typescript
export const POST: RequestHandler = async ({ request }) => {
  // 開発環境のみ許可
  if (import.meta.env.PROD) {
    return json({ error: 'Not available in production' }, { status: 403 });
  }

  // Cronと同じロジックを実行
  // ... (上記と同じクローリング処理)
};
```

### 2.5 実装タスク
- [ ] Cron エンドポイント実装
- [ ] wrangler.toml に Cron 設定追加
- [ ] 環境変数（CRON_SECRET）設定
- [ ] 手動実行エンドポイント実装（開発用）
- [ ] Cloudflare Workers へデプロイ
- [ ] Cron 動作確認

---

## 3. リアルタイムボタン状態更新

### 3.1 目的
「後で読む」「お気に入り」ボタンをクリックした際、ページをリロードせずにUIを即座に更新する。

### 3.2 現状の問題
現在の実装では、ボタンクリック後に `window.location.reload()` を実行しているため、ページ全体が再読み込みされてUXが悪い。

### 3.3 解決方法

#### Svelte のリアクティビティを活用

**src/lib/components/ArticleCard.svelte** を修正：

```svelte
<script lang="ts">
  import type { Article } from '$lib/supabase';

  interface Props {
    article: Article & { sites?: { name: string } };
  }

  let { article }: Props = $props();

  // ローカル状態管理（リアクティブ）
  let readLater = $state(article.read_later);
  let isFavorite = $state(article.is_favorite);
  let isUpdating = $state(false);

  async function toggleReadLater() {
    if (isUpdating) return;
    isUpdating = true;

    const newValue = !readLater;

    try {
      const response = await fetch(`/api/articles/${article.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ read_later: newValue })
      });

      if (response.ok) {
        // API成功したら即座にUI更新
        readLater = newValue;
      } else {
        throw new Error('Failed to update');
      }
    } catch (error) {
      console.error('Failed to toggle read later:', error);
      alert('更新に失敗しました');
    } finally {
      isUpdating = false;
    }
  }

  async function toggleFavorite() {
    if (isUpdating) return;
    isUpdating = true;

    const newValue = !isFavorite;

    try {
      const response = await fetch(`/api/articles/${article.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_favorite: newValue })
      });

      if (response.ok) {
        isFavorite = newValue;
      } else {
        throw new Error('Failed to update');
      }
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
      alert('更新に失敗しました');
    } finally {
      isUpdating = false;
    }
  }
</script>

<div class="bg-white rounded-lg shadow p-4">
  <!-- 記事情報 -->
  <h3 class="text-lg font-semibold mb-2">{article.title}</h3>

  <!-- ボタングループ -->
  <div class="flex gap-2">
    <button
      onclick={toggleReadLater}
      disabled={isUpdating}
      class="text-sm px-3 py-1 rounded transition-colors duration-200
        {readLater ? 'bg-yellow-500 text-white' : 'bg-gray-200 text-gray-700'}
        {isUpdating ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-80'}"
    >
      {readLater ? '📌 保存済み' : '後で読む'}
    </button>

    <button
      onclick={toggleFavorite}
      disabled={isUpdating}
      class="text-sm px-3 py-1 rounded transition-colors duration-200
        {isFavorite ? 'bg-red-500 text-white' : 'bg-gray-200 text-gray-700'}
        {isUpdating ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-80'}"
    >
      {isFavorite ? '⭐ お気に入り' : 'お気に入り'}
    </button>
  </div>
</div>
```

### 3.4 改善ポイント

1. **$state によるリアクティビティ**: ボタンの状態をローカルで管理し、API成功後に即座に更新
2. **isUpdating フラグ**: 連続クリック防止
3. **transition-colors**: スムーズなアニメーション
4. **エラーハンドリング**: 失敗時のフィードバック

### 3.5 実装タスク
- [ ] ArticleCard コンポーネントを修正
- [ ] ローカル状態管理実装
- [ ] エラーハンドリング追加
- [ ] 動作確認

---

## 4. 記事検索機能

### 4.1 目的
過去の記事からキーワードで検索し、目的の記事を素早く見つけられるようにする。

### 4.2 実装方法

#### 4.2.1 フルテキスト検索（PostgreSQL）

**データベース側の準備**

```sql
-- 全文検索用のGINインデックス作成
CREATE INDEX idx_articles_search
ON articles
USING gin(to_tsvector('japanese', title || ' ' || COALESCE(description, '')));
```

#### 4.2.2 検索APIエンドポイント

**src/routes/api/articles/search/+server.ts**
```typescript
import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
  const query = url.searchParams.get('q');

  if (!query || query.trim().length === 0) {
    return json({ error: 'Query parameter required' }, { status: 400 });
  }

  try {
    // PostgreSQL全文検索
    const { data, error } = await supabase
      .from('articles')
      .select('*, sites(name)')
      .not('is_archived', 'eq', true)
      .textSearch('title', query, {
        type: 'websearch',
        config: 'japanese'
      })
      .order('crawled_at', { ascending: false })
      .limit(50);

    if (error) throw error;

    return json(data);
  } catch (error) {
    console.error('Search failed:', error);
    return json({ error: 'Search failed' }, { status: 500 });
  }
};
```

#### 4.2.3 検索UIコンポーネント

**src/lib/components/SearchBar.svelte**
```svelte
<script lang="ts">
  import type { Article } from '$lib/supabase';

  let searchQuery = $state('');
  let searchResults = $state<Article[]>([]);
  let isSearching = $state(false);
  let showResults = $state(false);

  async function handleSearch() {
    if (searchQuery.trim().length < 2) {
      searchResults = [];
      return;
    }

    isSearching = true;

    try {
      const response = await fetch(`/api/articles/search?q=${encodeURIComponent(searchQuery)}`);
      const data = await response.json();

      searchResults = data;
      showResults = true;
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      isSearching = false;
    }
  }

  // デバウンス処理（500ms）
  let debounceTimer: ReturnType<typeof setTimeout>;
  function debouncedSearch() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(handleSearch, 500);
  }
</script>

<div class="relative">
  <div class="flex gap-2">
    <input
      type="text"
      bind:value={searchQuery}
      oninput={debouncedSearch}
      onfocus={() => showResults = true}
      placeholder="記事を検索..."
      class="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
    {#if isSearching}
      <div class="animate-spin h-6 w-6">⏳</div>
    {/if}
  </div>

  {#if showResults && searchQuery.length > 0}
    <div class="absolute z-10 w-full mt-2 bg-white rounded-lg shadow-lg max-h-96 overflow-y-auto">
      {#if searchResults.length === 0}
        <div class="p-4 text-gray-500 text-center">
          検索結果が見つかりませんでした
        </div>
      {:else}
        {#each searchResults as article}
          <a
            href={article.url}
            target="_blank"
            class="block p-4 hover:bg-gray-100 border-b last:border-b-0"
            onclick={() => showResults = false}
          >
            <h4 class="font-semibold">{article.title}</h4>
            <p class="text-sm text-gray-600 truncate">{article.description}</p>
          </a>
        {/each}
      {/if}
    </div>
  {/if}
</div>
```

#### 4.2.4 検索機能の統合

**src/routes/+page.svelte** にSearchBarを追加：
```svelte
<script lang="ts">
  import SearchBar from '$lib/components/SearchBar.svelte';
  // ...
</script>

<div class="container mx-auto p-4">
  <!-- 検索バー -->
  <div class="mb-6">
    <SearchBar />
  </div>

  <!-- カテゴリフィルター -->
  <!-- ... -->

  <!-- 記事一覧 -->
  <!-- ... -->
</div>
```

### 4.3 拡張オプション

**高度な検索フィルター**
- カテゴリ絞り込み
- 日付範囲指定
- サイト別フィルタ
- お気に入りのみ

**検索専用ページ作成**
- `/search` ページで詳細な検索結果表示
- ページネーション
- ソート機能

### 4.4 実装タスク
- [ ] フルテキスト検索用インデックス作成
- [ ] 検索APIエンドポイント実装
- [ ] SearchBarコンポーネント作成
- [ ] デバウンス処理実装
- [ ] メインページに検索バー追加
- [ ] 動作確認・パフォーマンステスト

---

## 実装優先順位

### Phase 1: 即効性の高い改善（1-2日）
1. **リアルタイムボタン状態更新** ← 最も簡単で効果大
2. **記事検索機能** ← ユーザビリティ向上

### Phase 2: 基盤強化（2-3日）
3. **ニュースクローリングのバッチ処理** ← 自動化で運用改善
4. **トピックごとのカテゴリ機能** ← DB設計変更が必要

---

## テスト計画

### 各機能のテスト項目

#### カテゴリ機能
- [ ] カテゴリが自動付与される
- [ ] カテゴリフィルターが正常動作
- [ ] 複数カテゴリが付与される記事が正しく表示

#### バッチ処理
- [ ] Cron が指定時刻に実行される
- [ ] 全アクティブサイトがクローリングされる
- [ ] 重複記事が登録されない
- [ ] エラー発生時も他サイトのクローリングが継続

#### リアルタイム更新
- [ ] ボタンクリックで即座にUI更新
- [ ] API失敗時に元の状態に戻る
- [ ] 連続クリックが防止される

#### 検索機能
- [ ] キーワードで記事が検索できる
- [ ] デバウンスが機能する
- [ ] 検索結果が正確

---

## まとめ

この実装計画により、以下の改善が実現されます：

1. **カテゴリ機能**: 記事の整理・発見が容易に
2. **自動バッチ処理**: 手動操作不要で毎日最新ニュース取得
3. **リアルタイム更新**: スムーズなUX提供
4. **検索機能**: 過去記事の再発見が可能

実装は Phase 1 から順次進め、各フェーズ完了後にテスト・動作確認を行います。
