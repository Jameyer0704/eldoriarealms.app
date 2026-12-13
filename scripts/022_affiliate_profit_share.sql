-- 022_affiliate_profit_share.sql
-- Affiliate program: links, attribution, monthly profit-share, manual payouts.
-- Idempotent: CI applies this file twice (see .github/workflows/ci.yml).
-- No dollar quotes.

CREATE TABLE IF NOT EXISTS affiliates (
  id text PRIMARY KEY,
  user_id text NOT NULL UNIQUE REFERENCES "user"(id) ON DELETE RESTRICT,
  code text NOT NULL UNIQUE,
  tier text NOT NULL DEFAULT 'standard',
  status text NOT NULL DEFAULT 'pending',
  commission_rate_bps integer NOT NULL DEFAULT 2500,
  term_months integer,
  parent_affiliate_id text REFERENCES affiliates(id) ON DELETE SET NULL,
  payout_method text,
  payout_handle text,
  w9_status text NOT NULL DEFAULT 'missing',
  stripe_connect_account_id text,
  terms_accepted_at timestamp,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_tier_check;
ALTER TABLE affiliates ADD CONSTRAINT affiliates_tier_check
  CHECK (tier IN ('standard', 'director'));

ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_status_check;
ALTER TABLE affiliates ADD CONSTRAINT affiliates_status_check
  CHECK (status IN ('pending', 'active', 'paused', 'banned'));

ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_rate_check;
ALTER TABLE affiliates ADD CONSTRAINT affiliates_rate_check
  CHECK (commission_rate_bps >= 0 AND commission_rate_bps <= 10000);

ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_term_check;
ALTER TABLE affiliates ADD CONSTRAINT affiliates_term_check
  CHECK (term_months IS NULL OR term_months > 0);

ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_payout_method_check;
ALTER TABLE affiliates ADD CONSTRAINT affiliates_payout_method_check
  CHECK (payout_method IS NULL OR payout_method IN ('ach', 'paypal', 'wise', 'stripe_connect'));

ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_w9_check;
ALTER TABLE affiliates ADD CONSTRAINT affiliates_w9_check
  CHECK (w9_status IN ('missing', 'received', 'not_required'));

CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id text PRIMARY KEY,
  affiliate_id text NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  code text NOT NULL,
  campaign text,
  landing_path text NOT NULL DEFAULT '/',
  ip_hash text NOT NULL,
  ua_hash text NOT NULL,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS affiliate_clicks_affiliate_created_idx
  ON affiliate_clicks (affiliate_id, created_at);
CREATE INDEX IF NOT EXISTS affiliate_clicks_ip_hash_idx
  ON affiliate_clicks (ip_hash);

CREATE TABLE IF NOT EXISTS affiliate_referrals (
  id text PRIMARY KEY,
  affiliate_id text NOT NULL REFERENCES affiliates(id) ON DELETE RESTRICT,
  referred_user_id text NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  code text NOT NULL,
  campaign text,
  click_id text,
  first_click_at timestamp NOT NULL,
  attributed_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  attribution_expires_at timestamp,
  status text NOT NULL DEFAULT 'active',
  fraud_reason text,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS affiliate_referrals_user_idx
  ON affiliate_referrals (referred_user_id);
CREATE INDEX IF NOT EXISTS affiliate_referrals_affiliate_idx
  ON affiliate_referrals (affiliate_id, status);

ALTER TABLE affiliate_referrals DROP CONSTRAINT IF EXISTS affiliate_referrals_status_check;
ALTER TABLE affiliate_referrals ADD CONSTRAINT affiliate_referrals_status_check
  CHECK (status IN ('active', 'flagged_fraud', 'revoked'));

CREATE TABLE IF NOT EXISTS affiliate_monthly_statements (
  id text PRIMARY KEY,
  affiliate_id text NOT NULL REFERENCES affiliates(id) ON DELETE RESTRICT,
  year_month text NOT NULL,
  active_referred_users integer NOT NULL DEFAULT 0,
  gross_ex_tax_cents integer NOT NULL DEFAULT 0,
  stripe_fee_cents integer NOT NULL DEFAULT 0,
  refund_cents integer NOT NULL DEFAULT 0,
  dispute_cents integer NOT NULL DEFAULT 0,
  dispute_fee_cents integer NOT NULL DEFAULT 0,
  ai_cost_cents integer NOT NULL DEFAULT 0,
  net_profit_cents integer NOT NULL DEFAULT 0,
  carry_forward_in_cents integer NOT NULL DEFAULT 0,
  carry_forward_out_cents integer NOT NULL DEFAULT 0,
  commission_cents integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  eligible_for_payout_at timestamp NOT NULL,
  computed_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (affiliate_id, year_month)
);

ALTER TABLE affiliate_monthly_statements DROP CONSTRAINT IF EXISTS affiliate_statements_status_check;
ALTER TABLE affiliate_monthly_statements ADD CONSTRAINT affiliate_statements_status_check
  CHECK (status IN ('pending', 'payable', 'paid', 'clawed_back'));

ALTER TABLE affiliate_monthly_statements DROP CONSTRAINT IF EXISTS affiliate_statements_month_check;
ALTER TABLE affiliate_monthly_statements ADD CONSTRAINT affiliate_statements_month_check
  CHECK (year_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$');

ALTER TABLE affiliate_monthly_statements DROP CONSTRAINT IF EXISTS affiliate_statements_commission_check;
ALTER TABLE affiliate_monthly_statements ADD CONSTRAINT affiliate_statements_commission_check
  CHECK (commission_cents >= 0);

CREATE TABLE IF NOT EXISTS affiliate_statement_lines (
  id text PRIMARY KEY,
  statement_id text NOT NULL REFERENCES affiliate_monthly_statements(id) ON DELETE CASCADE,
  referred_user_id text NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  gross_ex_tax_cents integer NOT NULL DEFAULT 0,
  stripe_fee_cents integer NOT NULL DEFAULT 0,
  refund_cents integer NOT NULL DEFAULT 0,
  dispute_cents integer NOT NULL DEFAULT 0,
  dispute_fee_cents integer NOT NULL DEFAULT 0,
  ai_cost_cents integer NOT NULL DEFAULT 0,
  ai_cost_applied_cents integer NOT NULL DEFAULT 0,
  free_tier_cap_applied boolean NOT NULL DEFAULT false,
  net_profit_cents integer NOT NULL DEFAULT 0,
  carry_forward_in_cents integer NOT NULL DEFAULT 0,
  carry_forward_out_cents integer NOT NULL DEFAULT 0,
  clawback_profit_cents integer NOT NULL DEFAULT 0,
  commission_cents integer NOT NULL DEFAULT 0,
  inclusion text NOT NULL DEFAULT 'full',
  payout_id text,
  UNIQUE (statement_id, referred_user_id)
);

ALTER TABLE affiliate_statement_lines DROP CONSTRAINT IF EXISTS affiliate_lines_inclusion_check;
ALTER TABLE affiliate_statement_lines ADD CONSTRAINT affiliate_lines_inclusion_check
  CHECK (inclusion IN ('full', 'clawback_only', 'excluded'));

ALTER TABLE affiliate_statement_lines DROP CONSTRAINT IF EXISTS affiliate_lines_commission_check;
ALTER TABLE affiliate_statement_lines ADD CONSTRAINT affiliate_lines_commission_check
  CHECK (commission_cents >= 0);

CREATE TABLE IF NOT EXISTS affiliate_payouts (
  id text PRIMARY KEY,
  affiliate_id text NOT NULL REFERENCES affiliates(id) ON DELETE RESTRICT,
  amount_cents integer NOT NULL,
  method text NOT NULL,
  payout_handle text NOT NULL,
  reference_note text,
  status text NOT NULL DEFAULT 'pending_approval',
  requested_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  approved_by_user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  approved_at timestamp,
  paid_at timestamp
);

ALTER TABLE affiliate_payouts DROP CONSTRAINT IF EXISTS affiliate_payouts_status_check;
ALTER TABLE affiliate_payouts ADD CONSTRAINT affiliate_payouts_status_check
  CHECK (status IN ('pending_approval', 'approved', 'paid', 'rejected'));

ALTER TABLE affiliate_payouts DROP CONSTRAINT IF EXISTS affiliate_payouts_amount_check;
ALTER TABLE affiliate_payouts ADD CONSTRAINT affiliate_payouts_amount_check
  CHECK (amount_cents >= 5000);

ALTER TABLE affiliate_payouts DROP CONSTRAINT IF EXISTS affiliate_payouts_method_check;
ALTER TABLE affiliate_payouts ADD CONSTRAINT affiliate_payouts_method_check
  CHECK (method IN ('ach', 'paypal', 'wise', 'stripe_connect'));

ALTER TABLE affiliate_statement_lines DROP CONSTRAINT IF EXISTS affiliate_lines_payout_fkey;
ALTER TABLE affiliate_statement_lines ADD CONSTRAINT affiliate_lines_payout_fkey
  FOREIGN KEY (payout_id) REFERENCES affiliate_payouts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS affiliate_payouts_affiliate_status_idx
  ON affiliate_payouts (affiliate_id, status);

CREATE TABLE IF NOT EXISTS affiliate_known_devices (
  id text PRIMARY KEY,
  affiliate_id text NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  ip_hash text NOT NULL,
  ua_hash text NOT NULL,
  device_hash text NOT NULL,
  last_seen_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (affiliate_id, ip_hash, ua_hash)
);

CREATE TABLE IF NOT EXISTS affiliate_audit_log (
  id text PRIMARY KEY,
  affiliate_id text REFERENCES affiliates(id) ON DELETE SET NULL,
  actor_user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  action text NOT NULL,
  detail text NOT NULL,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS affiliate_audit_log_affiliate_idx
  ON affiliate_audit_log (affiliate_id, created_at);

INSERT INTO schema_migrations (id)
VALUES ('022_affiliate_profit_share')
ON CONFLICT (id) DO NOTHING;