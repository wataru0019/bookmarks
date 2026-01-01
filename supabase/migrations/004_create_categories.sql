-- Create categories table
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  color TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create article_categories junction table (many-to-many)
CREATE TABLE article_categories (
  article_id UUID REFERENCES articles(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (article_id, category_id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_article_categories_article_id ON article_categories(article_id);
CREATE INDEX idx_article_categories_category_id ON article_categories(category_id);

-- Insert default categories
INSERT INTO categories (name, description, color) VALUES
  ('LLM', '大規模言語モデル関連', '#3B82F6'),
  ('機械学習', '機械学習・ディープラーニング', '#10B981'),
  ('CV', 'コンピュータビジョン', '#F59E0B'),
  ('NLP', '自然言語処理', '#8B5CF6'),
  ('その他', 'その他のAI関連トピック', '#6B7280');

-- Add comments
COMMENT ON TABLE categories IS '記事のカテゴリ';
COMMENT ON TABLE article_categories IS '記事とカテゴリの関連テーブル';
