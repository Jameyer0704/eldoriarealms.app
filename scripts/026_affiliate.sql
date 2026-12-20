-- 026_affiliate.sql — director campaign links + conversion snapshot.
-- Tracking only. No payout execution columns.

CREATE TABLE IF NOT EXISTS affiliate_campaign_links (
  id text PRIMARY KEY,
  affiliate_id text NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  label text NOT NULL,
  campaign text,
  landing_path text NOT NULL DEFAULT '/',
  status text NOT NULL DEFAULT 'active',
  created_by_user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE affiliate_campaign_links DROP CONSTRAINT IF EXISTS affiliate_campaign_links_status_check;
ALTER TABLE affiliate_campaign_links ADD CONSTRAINT affiliate_campaign_links_status_check
  CHECK (status IN ('active', 'paused'));

CREATE INDEX IF NOT EXISTS affiliate_campaign_links_affiliate_idx
  ON affiliate_campaign_links (affiliate_id, status);

CREATE TABLE IF NOT EXISTS affiliate_campaign_clicks (
  id text PRIMARY KEY,
  link_id text NOT NULL REFERENCES affiliate_campaign_links(id) ON DELETE CASCADE,
  affiliate_id text NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  code text NOT NULL,
  campaign text,
  landing_path text NOT NULL DEFAULT '/',
  ip_hash text NOT NULL,
  ua_hash text NOT NULL,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS affiliate_campaign_clicks_link_created_idx
  ON affiliate_campaign_clicks (link_id, created_at);
CREATE INDEX IF NOT EXISTS affiliate_campaign_clicks_ip_hash_idx
  ON affiliate_campaign_clicks (ip_hash);

CREATE TABLE IF NOT EXISTS affiliate_conversions (
  id text PRIMARY KEY,
  referral_id text NOT NULL UNIQUE REFERENCES affiliate_referrals(id) ON DELETE RESTRICT,
  affiliate_id text NOT NULL REFERENCES affiliates(id) ON DELETE RESTRICT,
  referred_user_id text NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  stripe_subscription_id text NOT NULL,
  plan text,
  converted_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS affiliate_conversions_affiliate_idx
  ON affiliate_conversions (affiliate_id, converted_at);

ALTER TABLE affiliate_campaign_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_campaign_clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_conversions ENABLE ROW LEVEL SECURITY;

INSERT INTO schema_migrations (id)
VALUES ('026_affiliate')
ON CONFLICT (id) DO NOTHING;