ニュース記事削除/アーカイブ機能 実装計画
📋 概要
ニュース一覧ページで読み終わった記事を削除またはアーカイブする機能を追加します。
🎯 実装方針の選択
2つのアプローチがあります：
方針A: 削除（DELETE）

記事を完全にDBから削除
シンプルで分かりやすい
一度削除すると復元不可

方針B: アーカイブ（論理削除）

is_archived カラムを追加し、フラグで管理
アーカイブ済み記事の閲覧・復元が可能
より柔軟な運用

推奨: 方針B（アーカイブ）
理由: 誤操作時の復元可能性、データ分析への活用、将来的な拡張性

📝 実装タスク
1. データベース変更
1-1. マイグレーションファイル作成
ファイル: supabase/migrations/003_add_archived_to_articles.sql
sql-- Add is_archived column to articles table
ALTER TABLE articles ADD COLUMN is_archived BOOLEAN DEFAULT false;

-- Add index for archived articles
CREATE INDEX idx_articles_is_archived ON articles(is_archived) WHERE is_archived = false;

-- Add comment
COMMENT ON COLUMN articles.is_archived IS 'アーカイブ済みフラグ';
1-2. TypeScript型定義更新
ファイル: src/lib/supabase.ts
typescriptexport interface Article {
  id: string;
  site_id: string;
  url: string;
  title: string;
  description: string | null;
  published_at: string | null;
  crawled_at: string;
  is_read: boolean;
  is_favorite: boolean;
  read_later: boolean;
  is_archived: boolean;  // ← 追加
  matched_keywords: string[] | null;
  created_at: string;
}

2. バックエンドAPI実装
2-1. 個別記事のアーカイブ
既存ファイル修正: src/routes/api/articles/[id]/+server.ts
typescript// 既存のPATCHエンドポイントで対応可能（変更不要）
// is_archivedフィールドの更新を許可
2-2. 一括アーカイブAPIの追加（オプション）
新規ファイル: src/routes/api/articles/archive/+server.ts
typescriptimport { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import type { RequestHandler } from './$types';

// POST /api/articles/archive - 複数記事を一括アーカイブ
export const POST: RequestHandler = async ({ request }) => {
  const { ids } = await request.json();

  const { data, error } = await supabase
    .from('articles')
    .update({ is_archived: true })
    .in('id', ids)
    .select();

  if (error) {
    return json({ error: error.message }, { status: 500 });
  }

  return json({ archived_count: data.length });
};

3. フロントエンド実装
3-1. ArticleCardコンポーネント更新
ファイル: src/lib/components/ArticleCard.svelte
typescript// 以下の関数を追加
async function archiveArticle() {
  if (!confirm('この記事をアーカイブしますか？')) return;
  
  const response = await fetch(`/api/articles/${article.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ is_archived: true })
  });
  
  if (response.ok) {
    article.is_archived = true;
    // 画面から非表示にする（親コンポーネントで対応）
    window.location.reload(); // シンプルな実装の場合
  }
}
html<!-- ボタングループに追加 -->
<div class="flex gap-2">
  <!-- 既存のボタン -->
  <button
    onclick={() => toggleReadLater()}
    class="text-sm px-3 py-1 rounded {article.read_later
      ? 'bg-yellow-500 text-white'
      : 'bg-gray-200 text-gray-700'} hover:opacity-80"
  >
    {article.read_later ? '📌 保存済み' : '後で読む'}
  </button>
  
  <button
    onclick={() => toggleFavorite()}
    class="text-sm px-3 py-1 rounded {article.is_favorite
      ? 'bg-red-500 text-white'
      : 'bg-gray-200 text-gray-700'} hover:opacity-80"
  >
    {article.is_favorite ? '⭐ お気に入り' : 'お気に入り'}
  </button>
  
  <!-- 新規追加 -->
  <button
    onclick={() => archiveArticle()}
    class="text-sm px-3 py-1 rounded bg-gray-200 text-gray-700 hover:bg-red-100 hover:text-red-700"
  >
    🗑️ アーカイブ
  </button>
</div>
3-2. メインページのクエリ更新
ファイル: src/routes/+page.ts
アーカイブ済み記事を除外するようにクエリを修正:
typescriptexport const load: PageLoad = async ({ url, fetch }) => {
  const showUnreadOnly = url.searchParams.get('unread') === 'true';
  
  const response = await fetch('/api/articles');
  const articles: Article[] = await response.json();
  
  // アーカイブ済みを除外
  const filteredArticles = articles
    .filter(a => !a.is_archived)
    .filter(a => !showUnreadOnly || !a.is_read);
  
  return {
    articles: filteredArticles,
    showUnreadOnly
  };
};

4. アーカイブ閲覧ページ作成（オプション）
アーカイブした記事を確認・復元できるページを追加:
4-1. ページファイル作成
新規ファイル: src/routes/archived/+page.svelte
svelte<script lang="ts">
  import type { PageData } from './$types';
  import ArticleCard from '$lib/components/ArticleCard.svelte';

  let { data }: { data: PageData } = $props();
</script>

<div class="container mx-auto p-4">
  <h1 class="text-2xl font-bold mb-4">アーカイブ</h1>
  <p class="text-gray-600 mb-4">アーカイブした記事一覧</p>

  <div class="space-y-4">
    {#if data.articles.length === 0}
      <div class="text-center py-12">
        <p class="text-gray-500">アーカイブされた記事はありません</p>
      </div>
    {:else}
      {#each data.articles as article (article.id)}
        <ArticleCard {article} showUnarchiveButton={true} />
      {/each}
    {/if}
  </div>
</div>
4-2. ページロード処理
新規ファイル: src/routes/archived/+page.ts
typescriptimport type { PageLoad } from './$types';
import type { Article } from '$lib/supabase';

export const load: PageLoad = async ({ fetch }) => {
  const response = await fetch('/api/articles');
  const articles: Article[] = await response.json();
  
  // アーカイブ済みのみ表示
  const archivedArticles = articles.filter(a => a.is_archived);
  
  return {
    articles: archivedArticles
  };
};
4-3. ArticleCardに復元ボタン追加
typescriptinterface Props {
  article: Article & { sites?: { name: string } };
  showUnarchiveButton?: boolean;  // 追加
}

let { article, showUnarchiveButton = false }: Props = $props();

async function unarchiveArticle() {
  const response = await fetch(`/api/articles/${article.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ is_archived: false })
  });
  
  if (response.ok) {
    window.location.reload();
  }
}
html{#if showUnarchiveButton}
  <button
    onclick={() => unarchiveArticle()}
    class="text-sm px-3 py-1 rounded bg-green-200 text-green-700 hover:bg-green-300"
  >
    📤 復元
  </button>
{/if}

5. ナビゲーション更新
5-1. レイアウトにアーカイブリンク追加
ファイル: src/routes/+layout.svelte
html<nav class="bg-white shadow-sm mb-6">
  <div class="container mx-auto px-4 py-3">
    <div class="flex gap-4">
      <a href="/" class="hover:text-blue-600">ホーム</a>
      <a href="/read-later" class="hover:text-blue-600">後で読む</a>
      <a href="/favorites" class="hover:text-blue-600">お気に入り</a>
      <a href="/archived" class="hover:text-blue-600">アーカイブ</a> <!-- 追加 -->
      <a href="/sites" class="hover:text-blue-600">サイト管理</a>
    </div>
  </div>
</nav>

🚀 実装順序

データベース変更 (003マイグレーション実行)
型定義更新 (supabase.ts)
ArticleCard更新 (アーカイブボタン追加)
メインページ更新 (アーカイブ除外フィルタ)
テスト (動作確認)
オプション機能 (アーカイブページ、一括操作など)


✅ テスト項目

 アーカイブボタンクリックで記事がリストから消える
 アーカイブ済み記事が一覧に表示されない
 未読フィルタとアーカイブの組み合わせが正常動作
 アーカイブページで復元が正常動作
 既読済み記事のアーカイブが正常動作


💡 今後の拡張案

一括アーカイブ: チェックボックスで複数選択して一括アーカイブ
自動アーカイブ: 既読から30日経過した記事を自動アーカイブ
アーカイブ検索: アーカイブ内でのキーワード検索
完全削除機能: アーカイブから永久削除する機能