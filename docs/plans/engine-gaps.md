# Engine gaps — follow-up proposals

## Quest reward idempotency (state-level, shipped)

Shipped guard: `grantedQuestRewardKeys` on `story_memory` (jsonb), written when `resolveAuthoredTurn` / `settleQuestTurnGrants` emits a new `grantKey`. Callers should still commit memory and inventory together; the list prevents duplicate bond, flag, item and completion payouts after reload or retry once keys are saved.

### Optional DB-level idempotency (not shipped — requires migration)

If we need cross-device dedupe independent of story memory merges:

- Add `quest_reward_grants (session_id, grant_key, credited_at)` with primary key `(session_id, grant_key)`.
- Wrap inventory + non-item reward application in a transaction that `INSERT … ON CONFLICT DO NOTHING` before crediting.
- Backfill is unnecessary; absent rows simply mean legacy saves credit once more when first touched after deploy.

No migration is included in the engine-gaps fix branch to honor the no-schema-migration constraint.