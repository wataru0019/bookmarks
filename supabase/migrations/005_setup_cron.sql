-- Setup pg_cron for daily crawling
-- Note: pg_cron must be enabled in Supabase Dashboard first
-- Database Settings > Extensions > Enable pg_cron

-- This cron job will run every day at 21:00 JST (12:00 UTC)
-- SELECT cron.schedule(
--   'daily-crawl',
--   '0 12 * * *',
--   $$
--   SELECT net.http_post(
--     url := 'YOUR_DEPLOYED_URL/api/cron/crawl',
--     headers := '{"Content-Type": "application/json", "Authorization": "Bearer YOUR_CRON_SECRET"}'::jsonb
--   );
--   $$
-- );

-- Alternative: Use Cloudflare Workers Cron Triggers
-- For Cloudflare Workers (not Pages), add to wrangler.toml:
-- [triggers]
-- crons = ["0 21 * * *"]

-- Manual setup instructions:
-- 1. Deploy your application to Cloudflare Pages
-- 2. Get your deployment URL
-- 3. Set up CRON_SECRET in environment variables
-- 4. Enable pg_cron in Supabase Dashboard
-- 5. Run the above cron.schedule command with your actual URL and secret
-- 6. Or use an external cron service like cron-job.org to hit /api/cron/crawl

-- Comment for tracking
COMMENT ON EXTENSION pg_cron IS 'クローリングの定期実行用';
