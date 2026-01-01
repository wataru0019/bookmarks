import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import Parser from "npm:rss-parser@3.13.0";
import * as cheerio from "npm:cheerio@1.0.0-rc.12";

interface CrawlResult {
  url: string;
  title: string;
  description: string;
  publishedAt?: Date;
  matchedKeywords: string[];
}

const AI_KEYWORDS = [
  'AI', 'LLM', '機械学習', 'ディープラーニング', 'ChatGPT',
  'Claude', 'GPT', '人工知能', 'Anthropic', 'OpenAI'
];

const rssParser = new Parser({
  timeout: 10000,
  headers: {
    'User-Agent': 'AI-News-Collector-Bot/1.0'
  }
});

/**
 * テキスト内でマッチしたキーワードを検索
 */
function findMatchedKeywords(text: string): string[] {
  const matched = new Set<string>();
  const lowerText = text.toLowerCase();

  for (const keyword of AI_KEYWORDS) {
    if (lowerText.includes(keyword.toLowerCase())) {
      matched.add(keyword);
    }
  }

  return Array.from(matched);
}

/**
 * RSSフィードを試行
 */
async function tryRssFeed(baseUrl: string): Promise<CrawlResult[]> {
  const rssUrls = [
    baseUrl,
    `${baseUrl}/feed`,
    `${baseUrl}/rss`,
    `${baseUrl}/atom.xml`,
    `${baseUrl}/feed.xml`,
    `${baseUrl}/rss.xml`
  ];

  for (const rssUrl of rssUrls) {
    try {
      const feed = await rssParser.parseURL(rssUrl);
      const results: CrawlResult[] = [];

      for (const item of feed.items) {
        if (!item.link || !item.title) continue;

        const fullText = `${item.title} ${item.contentSnippet || item.content || ''} ${item.description || ''}`;
        const matchedKeywords = findMatchedKeywords(fullText);

        if (matchedKeywords.length > 0) {
          results.push({
            url: item.link,
            title: item.title,
            description: item.contentSnippet || item.description || '',
            publishedAt: item.pubDate ? new Date(item.pubDate) : undefined,
            matchedKeywords
          });
        }
      }

      if (results.length > 0 || feed.items.length > 0) {
        console.log(`RSS feed found at ${rssUrl}, ${results.length} AI-related articles`);
        return results;
      }
    } catch (error) {
      // RSSフィードが見つからない場合は次のURLを試す
      continue;
    }
  }

  return [];
}

/**
 * HTMLページをパースして記事を抽出
 */
async function parseHtmlPage(url: string): Promise<CrawlResult[]> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'AI-News-Collector-Bot/1.0'
      },
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);
    const results: CrawlResult[] = [];

    // 一般的な記事リンクのセレクタを試行
    const selectors = [
      'article a[href]',
      '.post a[href]',
      '.entry a[href]',
      '[class*="article"] a[href]',
      '[class*="post"] a[href]',
      'main a[href]'
    ];

    const links = new Set<string>();

    for (const selector of selectors) {
      $(selector).each((_, el) => {
        const href = $(el).attr('href');
        if (href && !href.startsWith('#') && !href.startsWith('javascript:')) {
          try {
            const absoluteUrl = new URL(href, url).toString();
            links.add(absoluteUrl);
          } catch {
            // 無効なURLは無視
          }
        }
      });
    }

    // 各リンクをチェック（最初の20件まで）
    const linkArray = Array.from(links).slice(0, 20);

    for (const link of linkArray) {
      const title = $(`a[href="${link}"]`).first().text().trim();
      if (title) {
        const matchedKeywords = findMatchedKeywords(title);
        if (matchedKeywords.length > 0) {
          results.push({
            url: link,
            title,
            description: '',
            matchedKeywords
          });
        }
      }
    }

    return results;
  } catch (error) {
    console.error(`Failed to parse HTML from ${url}:`, error);
    return [];
  }
}

/**
 * サイトをクローリング
 */
async function crawlSite(siteUrl: string): Promise<CrawlResult[]> {
  console.log(`Crawling ${siteUrl}...`);

  // まずRSSフィードを試行
  const rssResults = await tryRssFeed(siteUrl);
  if (rssResults.length > 0) {
    return rssResults;
  }

  // RSSが見つからない場合はHTMLパース
  console.log(`No RSS feed found for ${siteUrl}, trying HTML parsing...`);
  const htmlResults = await parseHtmlPage(siteUrl);

  return htmlResults;
}

Deno.serve(async (req: Request) => {
  try {
    // CORS対応
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization'
        }
      });
    }

    // 認証チェック（オプション）
    const authHeader = req.headers.get('Authorization');
    const cronSecret = Deno.env.get('CRON_SECRET');

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Supabaseクライアント初期化
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // アクティブなサイトを取得
    const { data: sites, error } = await supabase
      .from('sites')
      .select('*')
      .eq('is_active', true);

    if (error) {
      throw new Error(`Failed to fetch sites: ${error.message}`);
    }

    const results = [];

    // 各サイトをクローリング
    for (const site of sites || []) {
      try {
        console.log(`Crawling ${site.name} (${site.url})...`);
        const crawlResults = await crawlSite(site.url);

        // 記事を保存
        const articlesToInsert = crawlResults.map((result) => ({
          site_id: site.id,
          url: result.url,
          title: result.title,
          description: result.description,
          published_at: result.publishedAt?.toISOString(),
          matched_keywords: result.matchedKeywords
        }));

        let insertedCount = 0;

        for (const article of articlesToInsert) {
          const { error: insertError } = await supabase
            .from('articles')
            .insert([article]);

          if (!insertError || insertError.code === '23505') {
            if (!insertError) insertedCount++;
          }
        }

        // 最終クローリング日時を更新
        await supabase
          .from('sites')
          .update({ last_crawled_at: new Date().toISOString() })
          .eq('id', site.id);

        results.push({
          site: site.name,
          total: crawlResults.length,
          inserted: insertedCount,
          duplicates: crawlResults.length - insertedCount
        });

        // Rate limiting: 各サイト間で1秒待機
        await new Promise((resolve) => setTimeout(resolve, 1000));
      } catch (error) {
        console.error(`Failed to crawl ${site.name}:`, error);
        results.push({
          site: site.name,
          error: String(error)
        });
      }
    }

    return new Response(JSON.stringify({
      success: true,
      timestamp: new Date().toISOString(),
      results
    }), {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (error) {
    console.error('Error in crawl-sites function:', error);
    return new Response(JSON.stringify({
      error: String(error)
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  }
});
