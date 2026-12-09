-- 018_turn_credits.sql — banked one-time turn packs.
-- Credits are spent only after the included daily (free) or monthly (paid)
-- allowance is used up. The purchase row makes webhook redelivery idempotent.

ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "turnCredits" integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS pack_purchases (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  stripe_checkout_session_id text NOT NULL UNIQUE,
  stripe_payment_intent_id text,
  turns integer NOT NULL,
  refunded boolean NOT NULL DEFAULT false,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pack_purchases_payment_intent_idx
  ON pack_purchases (stripe_payment_intent_id);

INSERT INTO schema_migrations (id)
VALUES ('018_turn_credits')
ON CONFLICT (id) DO NOTHING;
