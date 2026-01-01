-- Add full-text search index for articles
-- Create GIN index for full-text search on title and description
CREATE INDEX idx_articles_search
ON articles
USING gin(to_tsvector('simple', title || ' ' || COALESCE(description, '')));

-- Add comment
COMMENT ON INDEX idx_articles_search IS '記事タイトルと説明文の全文検索用インデックス';
