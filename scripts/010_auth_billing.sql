-- 010_auth_billing.sql
-- Better Auth account tables (idempotent — `user` already exists from the
-- anonymous-auth era), Stripe subscription state, and AI usage metering.
-- Better Auth columns are camelCase (quoted); game tables stay snake_case.

BEGIN;

-- Better Auth core tables ----------------------------------------------------

CREATE TABLE IF NOT EXISTS "user" (
  "id" text PRIMARY KEY,
  "name" text NOT NULL,
  "email" text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL DEFAULT false,
  "image" text,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "stripeCustomerId" text;

CREATE TABLE IF NOT EXISTS "session" (
  "id" text PRIMARY KEY,
  "expiresAt" timestamp NOT NULL,
  "token" text NOT NULL UNIQUE,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS session_userid_idx ON "session" ("userId");
CREATE INDEX IF NOT EXISTS session_token_idx ON "session" ("token");

CREATE TABLE IF NOT EXISTS "account" (
  "id" text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamp,
  "refreshTokenExpiresAt" timestamp,
  "scope" text,
  "password" text,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS account_userid_idx ON "account" ("userId");

CREATE TABLE IF NOT EXISTS "verification" (
  "id" text PRIMARY KEY,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expiresAt" timestamp NOT NULL,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS verification_identifier_idx ON "verification" ("identifier");

-- Stripe subscription state (@better-auth/stripe plugin schema) --------------

CREATE TABLE IF NOT EXISTS "subscription" (
  "id" text PRIMARY KEY,
  "plan" text NOT NULL,
  "referenceId" text NOT NULL,
  "stripeCustomerId" text,
  "stripeSubscriptionId" text,
  "status" text NOT NULL DEFAULT 'incomplete',
  "periodStart" timestamp,
  "periodEnd" timestamp,
  "cancelAtPeriodEnd" boolean DEFAULT false,
  "seats" integer,
  "trialStart" timestamp,
  "trialEnd" timestamp
);

CREATE INDEX IF NOT EXISTS subscription_reference_idx ON "subscription" ("referenceId");
CREATE INDEX IF NOT EXISTS subscription_stripe_customer_idx ON "subscription" ("stripeCustomerId");

-- AI usage metering -----------------------------------------------------------

ALTER TABLE ai_audit_log ADD COLUMN IF NOT EXISTS user_id text;
CREATE INDEX IF NOT EXISTS ai_audit_log_user_month_idx ON ai_audit_log (user_id, created_at);

COMMIT;
