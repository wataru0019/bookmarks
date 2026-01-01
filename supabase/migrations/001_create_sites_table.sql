-- Create sites table for tracking crawl target websites
CREATE TABLE sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  url TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_crawled_at TIMESTAMP WITH TIME ZONE
);

-- Add comment to table
COMMENT ON TABLE sites IS 'クローリング対象サイトの管理';

-- Add indexes
CREATE INDEX idx_sites_is_active ON sites(is_active) WHERE is_active = true;
