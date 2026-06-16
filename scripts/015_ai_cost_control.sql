-- 015_ai_cost_control.sql — Phase 4: token telemetry + rolling story summary.

-- Per-request token usage (filled in after each DM call).
ALTER TABLE ai_audit_log ADD COLUMN IF NOT EXISTS prompt_tokens integer;
ALTER TABLE ai_audit_log ADD COLUMN IF NOT EXISTS completion_tokens integer;

-- Rolling story summary: compact context replacing unbounded event history.
ALTER TABLE game_sessions ADD COLUMN IF NOT EXISTS story_summary text;
ALTER TABLE game_sessions ADD COLUMN IF NOT EXISTS summary_events_count integer NOT NULL DEFAULT 0;

INSERT INTO schema_migrations (id)
VALUES ('015_ai_cost_control')
ON CONFLICT (id) DO NOTHING;
