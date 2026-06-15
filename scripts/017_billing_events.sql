-- 017_billing_events.sql — Phase 6: webhook idempotency ledger.
-- Each processor webhook event is recorded by its provider event id so a
-- redelivery (Stripe retries failed/duplicate deliveries) is processed once.

CREATE TABLE IF NOT EXISTS billing_events (
  id text PRIMARY KEY,            -- provider event id (e.g. Stripe evt_...)
  type text NOT NULL,
  processor text NOT NULL DEFAULT 'stripe',
  processed_at timestamp NOT NULL DEFAULT now()
);

INSERT INTO schema_migrations (id)
VALUES ('017_billing_events')
ON CONFLICT (id) DO NOTHING;
