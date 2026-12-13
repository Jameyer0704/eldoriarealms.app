-- 021_launch_legal_metering_ledger.sql
-- Legal acceptance, AI cost columns, Stripe revenue ledger.
-- Idempotent: CI applies this file twice (see .github/workflows/ci.yml).
-- No dollar quotes. Gameplay must survive this file landing before or after the code.

ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "termsAcceptedAt" timestamp;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "termsVersion" text;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "privacyVersion" text;

-- 005 created action_hash TEXT NOT NULL. recordAiCall inserts NULL for
-- images, portraits, and the opening turn. DROP NOT NULL is safe to re-run.
ALTER TABLE ai_audit_log ALTER COLUMN action_hash DROP NOT NULL;

ALTER TABLE ai_audit_log ADD COLUMN IF NOT EXISTS provider varchar(32) NOT NULL DEFAULT 'unknown';
ALTER TABLE ai_audit_log ADD COLUMN IF NOT EXISTS call_type varchar(32) NOT NULL DEFAULT 'other';
ALTER TABLE ai_audit_log ADD COLUMN IF NOT EXISTS estimated_cost_microcents bigint NOT NULL DEFAULT 0;
ALTER TABLE ai_audit_log ADD COLUMN IF NOT EXISTS status varchar(16) NOT NULL DEFAULT 'ok';

ALTER TABLE ai_audit_log DROP CONSTRAINT IF EXISTS ai_audit_log_call_type_check;
ALTER TABLE ai_audit_log ADD CONSTRAINT ai_audit_log_call_type_check
  CHECK (call_type IN ('dm_turn', 'memory_update', 'portrait', 'scene_art', 'tts', 'other'));

ALTER TABLE ai_audit_log DROP CONSTRAINT IF EXISTS ai_audit_log_status_check;
ALTER TABLE ai_audit_log ADD CONSTRAINT ai_audit_log_status_check
  CHECK (status IN ('ok', 'error', 'blocked'));

-- Quota index ai_audit_log_user_month_idx (user_id, created_at) already exists
-- from migration 010. Do not add a second copy.

CREATE TABLE IF NOT EXISTS billing_revenue_ledger (
  id text PRIMARY KEY,
  stripe_event_id text NOT NULL UNIQUE,
  stripe_object_id text NOT NULL,
  user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  gross_cents integer NOT NULL,
  tax_cents integer NOT NULL DEFAULT 0,
  stripe_fee_cents integer NOT NULL DEFAULT 0,
  net_cents integer NOT NULL,
  currency text NOT NULL DEFAULT 'usd',
  stripe_invoice_id text,
  stripe_payment_intent_id text,
  fee_estimated boolean NOT NULL DEFAULT false,
  occurred_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT billing_revenue_ledger_event_type_check
    CHECK (event_type IN ('charge', 'refund', 'dispute_opened', 'dispute_won', 'dispute_lost'))
);

CREATE INDEX IF NOT EXISTS billing_revenue_ledger_object_idx
  ON billing_revenue_ledger (stripe_object_id);
CREATE INDEX IF NOT EXISTS billing_revenue_ledger_user_occurred_idx
  ON billing_revenue_ledger (user_id, occurred_at);

INSERT INTO schema_migrations (id)
VALUES ('021_launch_legal_metering_ledger')
ON CONFLICT (id) DO NOTHING;