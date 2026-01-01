-- Create articles table for storing collected articles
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
  matched_keywords TEXT[], -- マッチしたキーワードを保存
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add comment to table
COMMENT ON TABLE articles IS '収集された記事';

-- Add indexes for performance
CREATE INDEX idx_articles_site_id ON articles(site_id);
CREATE INDEX idx_articles_crawled_at ON articles(crawled_at DESC);
CREATE INDEX idx_articles_read_later ON articles(read_later) WHERE read_later = true;
CREATE INDEX idx_articles_is_favorite ON articles(is_favorite) WHERE is_favorite = true;
CREATE INDEX idx_articles_is_read ON articles(is_read) WHERE is_read = false;
