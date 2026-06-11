-- 011_user_roles.sql — role column for admin dashboard gating.
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "role" text NOT NULL DEFAULT 'user';
