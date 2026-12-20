import { pgTable, text, timestamp, boolean, integer, bigint, json, jsonb, varchar, date, primaryKey, type AnyPgColumn } from 'drizzle-orm/pg-core'

// --- Better Auth required tables -------------------------------------------
// Column names are camelCase to match Better Auth's defaults. Do not rename.

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  // Added by the @better-auth/stripe plugin (migration 010).
  stripeCustomerId: text('stripeCustomerId'),
  // 'user' | 'admin' — gates the /admin dashboard (migration 011).
  role: text('role').notNull().default('user'),
  // Age-gate attestation (migration 016): mature mode requires DOB >= 18y ago.
  dateOfBirth: timestamp('dateOfBirth'),
  // Banked one-time turn-pack units (migration 018). Spent after the included allowance.
  turnCredits: integer('turnCredits').notNull().default(0),
  termsAcceptedAt: timestamp('termsAcceptedAt'),
  termsVersion: text('termsVersion'),
  privacyVersion: text('privacyVersion'),
  signupLegalCheckboxText: text('signupLegalCheckboxText'),
  matureOptIn: boolean('matureOptIn').notNull().default(false),
  matureAttestedAt: timestamp('matureAttestedAt'),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

// Subscription state managed by the @better-auth/stripe plugin (migration 010).
// referenceId is the user id; status mirrors Stripe subscription status.
export const subscription = pgTable('subscription', {
  id: text('id').primaryKey(),
  plan: text('plan').notNull(),
  referenceId: text('referenceId').notNull(),
  stripeCustomerId: text('stripeCustomerId'),
  stripeSubscriptionId: text('stripeSubscriptionId'),
  status: text('status').notNull().default('incomplete'),
  periodStart: timestamp('periodStart'),
  periodEnd: timestamp('periodEnd'),
  cancelAtPeriodEnd: boolean('cancelAtPeriodEnd').default(false),
  seats: integer('seats'),
  trialStart: timestamp('trialStart'),
  trialEnd: timestamp('trialEnd'),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

// --- Game Tables ----------------------------------------------------------
// Column names are snake_case to match the live Neon database (migrations 001-006).
// The `id` columns are UUID DEFAULT gen_random_uuid() in the database; we mirror that
// with $defaultFn so callers may omit `id` on insert.

// Game Sessions: Represents a single game session
export const gameSessions = pgTable('game_sessions', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  owner_user_id: text('owner_user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }), // Session creator/owner
  name: varchar('name', { length: 255 }).notNull(),
  status: varchar('status', { length: 50 })
    .$type<'waiting' | 'playing' | 'paused' | 'finished'>()
    .notNull()
    .default('waiting'), // waiting, playing, paused, finished
  max_players: integer('max_players').notNull().default(4),
  invite_token: text('invite_token').unique(),
  // Invite-only joins (migration 016): blocks open join-by-uuid griefing.
  invite_only: boolean('invite_only').notNull().default(false),
  content_mode: varchar('content_mode', { length: 50 }), // standard or mature
  current_story_step: text('current_story_step'),
  // Multiplayer turn queue (migration 014): whose action the DM accepts next.
  // NULL = unclaimed (first actor claims it) or solo session.
  current_turn_player_id: text('current_turn_player_id')
    .references((): AnyPgColumn => players.id, { onDelete: 'set null' }),
  // Rolling story summary (migration 015): compact DM context so prompts stay
  // bounded; summary_events_count = events folded into the summary so far.
  story_summary: text('story_summary'),
  summary_events_count: integer('summary_events_count').notNull().default(0),
  story_memory: jsonb('story_memory').$type<Record<string, unknown>>(),
  created_at: timestamp('created_at').notNull().defaultNow(),
  started_at: timestamp('started_at'),
  updated_at: timestamp('updated_at').notNull().defaultNow(),
})

// Players: Characters/players in a session
export const players = pgTable('players', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  session_id: text('session_id')
    .notNull()
    .references(() => gameSessions.id, { onDelete: 'cascade' }),
  user_id: text('user_id').references(() => user.id, { onDelete: 'cascade' }),
  player_token: text('player_token'),
  player_name: varchar('player_name', { length: 255 }),
  character_name: varchar('character_name', { length: 255 }),
  character_class: varchar('character_class', { length: 100 }),
  character_race: varchar('character_race', { length: 100 }),
  background: varchar('background', { length: 100 }),
  alignment: varchar('alignment', { length: 50 }),
  level: integer('level').notNull().default(1),
  experience_points: integer('experience_points').notNull().default(0),
  hit_points: integer('hit_points').notNull().default(10),
  max_hit_points: integer('max_hit_points').notNull().default(10),
  armor_class: integer('armor_class').notNull().default(10),
  strength: integer('strength').notNull().default(10),
  dexterity: integer('dexterity').notNull().default(10),
  constitution: integer('constitution').notNull().default(10),
  intelligence: integer('intelligence').notNull().default(10),
  wisdom: integer('wisdom').notNull().default(10),
  charisma: integer('charisma').notNull().default(10),
  gold: integer('gold').notNull().default(0),
  location: varchar('location', { length: 255 }).default('Rivervale'),
  spells: json('spells'),
  is_ready: boolean('is_ready').notNull().default(false),
  created_at: timestamp('created_at').notNull().defaultNow(),
  updated_at: timestamp('updated_at').notNull().defaultNow(),
  // --- overhaul v2 additive columns (migration 009) ---
  proficient_skills: jsonb('proficient_skills').$type<string[]>().notNull().default([]),
  proficient_saves: jsonb('proficient_saves').$type<string[]>().notNull().default([]),
  spell_slots: jsonb('spell_slots').$type<Record<string, number>>().notNull().default({}),
  spell_slots_max: jsonb('spell_slots_max').$type<Record<string, number>>().notNull().default({}),
  conditions: jsonb('conditions').$type<string[]>().notNull().default([]),
  death_save_successes: integer('death_save_successes').notNull().default(0),
  death_save_failures: integer('death_save_failures').notNull().default(0),
  is_dying: boolean('is_dying').notNull().default(false),
  asi_points: integer('asi_points').notNull().default(0),
})

// Game Events: Log of all game events
export const gameEvents = pgTable('game_events', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  session_id: text('session_id')
    .notNull()
    .references(() => gameSessions.id, { onDelete: 'cascade' }),
  player_id: text('player_id').references(() => players.id, { onDelete: 'set null' }),
  event_type: varchar('event_type', { length: 50 }).notNull(),
  message: text('message').notNull(),
  dice_data: json('dice_data'),
  created_at: timestamp('created_at').notNull().defaultNow(),
})

// Session Invites: Tokens for joining sessions
export const sessionInvites = pgTable('session_invites', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  session_id: text('session_id')
    .notNull()
    .references(() => gameSessions.id, { onDelete: 'cascade' }),
  created_by_user_id: text('created_by_user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  invite_token: text('invite_token').notNull().unique(),
  expires_at: timestamp('expires_at').notNull(),
  max_uses: integer('max_uses'),
  current_uses: integer('current_uses').notNull().default(0),
  created_at: timestamp('created_at').notNull().defaultNow(),
})

// AI Audit Log: Track AI model usage
export const aiAuditLog = pgTable('ai_audit_log', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  // All FKs are ON DELETE SET NULL (migration 013): usage history must survive
  // deletion of sessions/players/users or deleting a game would refund quota.
  // Nullable since migration 012: TTS/image calls are not always session-bound.
  session_id: text('session_id').references(() => gameSessions.id, { onDelete: 'set null' }),
  player_id: text('player_id').references(() => players.id, { onDelete: 'set null' }),
  // acting user, for per-account AI usage metering (migration 010)
  user_id: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  action_hash: varchar('action_hash', { length: 64 }),
  content_mode: varchar('content_mode', { length: 50 }),
  model_name: varchar('model_name', { length: 255 }),
  // Metered AI surface: 'turn' (DM chat) | 'tts' | 'image' (migration 012).
  kind: varchar('kind', { length: 20 }).notNull().default('turn'),
  // Token telemetry (migration 015), filled in after the model call returns.
  prompt_tokens: integer('prompt_tokens'),
  completion_tokens: integer('completion_tokens'),
  provider: varchar('provider', { length: 32 }).notNull().default('unknown'),
  call_type: varchar('call_type', { length: 32 }).notNull().default('other'),
  estimated_cost_microcents: bigint('estimated_cost_microcents', { mode: 'number' }).notNull().default(0),
  status: varchar('status', { length: 16 }).notNull().default('ok'),
  created_at: timestamp('created_at').notNull().defaultNow(),
})

// Fixed-window rate-limit counters (migration 012). See lib/security/rate-limit.ts.
export const rateLimits = pgTable('rate_limits', {
  key: text('key').notNull(),
  window_start: timestamp('window_start').notNull(),
  count: integer('count').notNull().default(1),
})

// One-time turn packs (migration 018). Unique on the Checkout Session so a
// webhook redelivery cannot grant the same pack twice.
export const packPurchases = pgTable('pack_purchases', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  stripeCheckoutSessionId: text('stripe_checkout_session_id').notNull().unique(),
  stripePaymentIntentId: text('stripe_payment_intent_id'),
  turns: integer('turns').notNull(),
  refunded: boolean('refunded').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// Webhook idempotency ledger (migration 017). One row per processed provider
// event so redeliveries are no-ops. See lib/billing/processor.ts.
export const billingEvents = pgTable('billing_events', {
  id: text('id').primaryKey(), // provider event id
  type: text('type').notNull(),
  processor: text('processor').notNull().default('stripe'),
  processed_at: timestamp('processed_at').notNull().defaultNow(),
})

export const checkoutConsentLog = pgTable('checkout_consent_log', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  termsVersion: text('terms_version').notNull(),
  termsTextHash: text('terms_text_hash').notNull(),
  acceptedAt: timestamp('accepted_at').notNull().defaultNow(),
  offerKey: text('offer_key').notNull(),
  priceLabel: text('price_label').notNull(),
  ipCountry: text('ip_country'),
  billingCountry: text('billing_country'),
  stripeSessionId: text('stripe_session_id'),
  ipHash: text('ip_hash').notNull(),
  userAgent: text('user_agent'),
  pageUrl: text('page_url'),
  termsCheckboxText: text('terms_checkbox_text').notNull(),
  usCheckboxText: text('us_checkbox_text').notNull(),
  flaggedNonUs: boolean('flagged_non_us'),
})

export const guestConsentLog = pgTable('guest_consent_log', {
  id: text('id').primaryKey(),
  guestUserId: text('guest_user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  termsVersion: text('terms_version').notNull(),
  privacyVersion: text('privacy_version').notNull(),
  termsTextHash: text('terms_text_hash').notNull(),
  acceptedAt: timestamp('accepted_at').notNull().defaultNow(),
  ipHash: text('ip_hash').notNull(),
  userAgent: text('user_agent'),
  pageUrl: text('page_url'),
  checkboxText: text('checkbox_text').notNull(),
})

export const guestIpTurns = pgTable(
  'guest_ip_turns',
  {
    ipHash: text('ip_hash').notNull(),
    utcDay: date('utc_day').notNull(),
    turns: integer('turns').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.ipHash, t.utcDay] })],
)

export const explicitAttestationAudit = pgTable('explicit_attestation_audit', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  acceptedAt: timestamp('accepted_at').notNull().defaultNow(),
  termsVersion: text('terms_version').notNull(),
  termsTextHash: text('terms_text_hash').notNull(),
  contentPolicyVersion: text('content_policy_version').notNull(),
  contentPolicyTextHash: text('content_policy_text_hash').notNull(),
  ipHash: text('ip_hash').notNull(),
  userAgent: text('user_agent'),
  checkboxText: text('checkbox_text').notNull(),
  dobConfirmedAdult: boolean('dob_confirmed_adult').notNull().default(true),
})

export const explicitUsageDaily = pgTable('explicit_usage_daily', {
  utcDay: date('utc_day').primaryKey(),
  explicitTurns: integer('explicit_turns').notNull().default(0),
  totalTurns: integer('total_turns').notNull().default(0),
  explicitPageViews: integer('explicit_page_views').notNull().default(0),
  totalPageViews: integer('total_page_views').notNull().default(0),
})

export const billingRevenueLedger = pgTable('billing_revenue_ledger', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  stripeEventId: text('stripe_event_id').notNull().unique(),
  stripeObjectId: text('stripe_object_id').notNull(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  eventType: text('event_type').notNull(),
  grossCents: integer('gross_cents').notNull(),
  taxCents: integer('tax_cents').notNull().default(0),
  stripeFeeCents: integer('stripe_fee_cents').notNull().default(0),
  netCents: integer('net_cents').notNull(),
  currency: text('currency').notNull().default('usd'),
  stripeInvoiceId: text('stripe_invoice_id'),
  stripePaymentIntentId: text('stripe_payment_intent_id'),
  feeEstimated: boolean('fee_estimated').notNull().default(false),
  occurredAt: timestamp('occurred_at').notNull().defaultNow(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

/** Scene captures per hero (migration 020). */
export const playerKeepsakes = pgTable('player_keepsakes', {
  id: text('id').primaryKey(),
  session_id: text('session_id')
    .notNull()
    .references(() => gameSessions.id, { onDelete: 'cascade' }),
  player_id: text('player_id')
    .notNull()
    .references(() => players.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  caption: text('caption'),
  scene_key: text('scene_key'),
  image_url: text('image_url').notNull(),
  created_at: timestamp('created_at').notNull().defaultNow(),
})

/** Global once-generated art URLs (migration 018). */
export const generatedArt = pgTable('generated_art', {
  asset_key: text('asset_key').primaryKey(),
  url: text('url').notNull(),
  model: text('model'),
  created_at: timestamp('created_at').notNull().defaultNow(),
})

// Game Engine Outputs: Store AI-generated narrations
export const gameEngineOutputs = pgTable('game_engine_outputs', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  session_id: text('session_id')
    .notNull()
    .references(() => gameSessions.id, { onDelete: 'cascade' }),
  player_id: text('player_id').references(() => players.id, { onDelete: 'set null' }),
  content_mode: varchar('content_mode', { length: 50 }),
  narration: text('narration').notNull(),
  model_name: varchar('model_name', { length: 255 }),
  created_at: timestamp('created_at').notNull().defaultNow(),
})

export const affiliates = pgTable('affiliates', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id')
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: 'restrict' }),
  code: text('code').notNull().unique(),
  tier: text('tier').notNull().default('standard'),
  status: text('status').notNull().default('pending'),
  commissionRateBps: integer('commission_rate_bps').notNull().default(2500),
  termMonths: integer('term_months'),
  parentAffiliateId: text('parent_affiliate_id').references((): AnyPgColumn => affiliates.id, {
    onDelete: 'set null',
  }),
  payoutMethod: text('payout_method'),
  payoutHandle: text('payout_handle'),
  w9Status: text('w9_status').notNull().default('missing'),
  stripeConnectAccountId: text('stripe_connect_account_id'),
  termsAcceptedAt: timestamp('terms_accepted_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const affiliateClicks = pgTable('affiliate_clicks', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  affiliateId: text('affiliate_id')
    .notNull()
    .references(() => affiliates.id, { onDelete: 'cascade' }),
  code: text('code').notNull(),
  campaign: text('campaign'),
  landingPath: text('landing_path').notNull().default('/'),
  ipHash: text('ip_hash').notNull(),
  uaHash: text('ua_hash').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const affiliateReferrals = pgTable('affiliate_referrals', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  affiliateId: text('affiliate_id')
    .notNull()
    .references(() => affiliates.id, { onDelete: 'restrict' }),
  referredUserId: text('referred_user_id')
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: 'restrict' }),
  code: text('code').notNull(),
  campaign: text('campaign'),
  clickId: text('click_id'),
  firstClickAt: timestamp('first_click_at').notNull(),
  attributedAt: timestamp('attributed_at').notNull().defaultNow(),
  attributionExpiresAt: timestamp('attribution_expires_at'),
  status: text('status').notNull().default('active'),
  fraudReason: text('fraud_reason'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const affiliateMonthlyStatements = pgTable('affiliate_monthly_statements', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  affiliateId: text('affiliate_id')
    .notNull()
    .references(() => affiliates.id, { onDelete: 'restrict' }),
  yearMonth: text('year_month').notNull(),
  activeReferredUsers: integer('active_referred_users').notNull().default(0),
  grossExTaxCents: integer('gross_ex_tax_cents').notNull().default(0),
  stripeFeeCents: integer('stripe_fee_cents').notNull().default(0),
  refundCents: integer('refund_cents').notNull().default(0),
  disputeCents: integer('dispute_cents').notNull().default(0),
  disputeFeeCents: integer('dispute_fee_cents').notNull().default(0),
  aiCostCents: integer('ai_cost_cents').notNull().default(0),
  netProfitCents: integer('net_profit_cents').notNull().default(0),
  carryForwardInCents: integer('carry_forward_in_cents').notNull().default(0),
  carryForwardOutCents: integer('carry_forward_out_cents').notNull().default(0),
  commissionCents: integer('commission_cents').notNull().default(0),
  status: text('status').notNull().default('pending'),
  eligibleForPayoutAt: timestamp('eligible_for_payout_at').notNull(),
  computedAt: timestamp('computed_at').notNull().defaultNow(),
})

export const affiliatePayouts = pgTable('affiliate_payouts', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  affiliateId: text('affiliate_id')
    .notNull()
    .references(() => affiliates.id, { onDelete: 'restrict' }),
  amountCents: integer('amount_cents').notNull(),
  method: text('method').notNull(),
  payoutHandle: text('payout_handle').notNull(),
  referenceNote: text('reference_note'),
  status: text('status').notNull().default('pending_approval'),
  requestedAt: timestamp('requested_at').notNull().defaultNow(),
  approvedByUserId: text('approved_by_user_id').references(() => user.id, { onDelete: 'set null' }),
  approvedAt: timestamp('approved_at'),
  paidAt: timestamp('paid_at'),
})

export const affiliateStatementLines = pgTable('affiliate_statement_lines', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  statementId: text('statement_id')
    .notNull()
    .references(() => affiliateMonthlyStatements.id, { onDelete: 'cascade' }),
  referredUserId: text('referred_user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'restrict' }),
  grossExTaxCents: integer('gross_ex_tax_cents').notNull().default(0),
  stripeFeeCents: integer('stripe_fee_cents').notNull().default(0),
  refundCents: integer('refund_cents').notNull().default(0),
  disputeCents: integer('dispute_cents').notNull().default(0),
  disputeFeeCents: integer('dispute_fee_cents').notNull().default(0),
  aiCostCents: integer('ai_cost_cents').notNull().default(0),
  aiCostAppliedCents: integer('ai_cost_applied_cents').notNull().default(0),
  freeTierCapApplied: boolean('free_tier_cap_applied').notNull().default(false),
  netProfitCents: integer('net_profit_cents').notNull().default(0),
  carryForwardInCents: integer('carry_forward_in_cents').notNull().default(0),
  carryForwardOutCents: integer('carry_forward_out_cents').notNull().default(0),
  clawbackProfitCents: integer('clawback_profit_cents').notNull().default(0),
  commissionCents: integer('commission_cents').notNull().default(0),
  inclusion: text('inclusion').notNull().default('full'),
  payoutId: text('payout_id').references(() => affiliatePayouts.id, { onDelete: 'set null' }),
})

export const affiliateKnownDevices = pgTable('affiliate_known_devices', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  affiliateId: text('affiliate_id')
    .notNull()
    .references(() => affiliates.id, { onDelete: 'cascade' }),
  ipHash: text('ip_hash').notNull(),
  uaHash: text('ua_hash').notNull(),
  deviceHash: text('device_hash').notNull(),
  lastSeenAt: timestamp('last_seen_at').notNull().defaultNow(),
})

export const affiliateAuditLog = pgTable('affiliate_audit_log', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  affiliateId: text('affiliate_id').references(() => affiliates.id, { onDelete: 'set null' }),
  actorUserId: text('actor_user_id').references(() => user.id, { onDelete: 'set null' }),
  action: text('action').notNull(),
  detail: text('detail').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const affiliateCampaignLinks = pgTable('affiliate_campaign_links', {
  id: text('id').primaryKey(),
  affiliateId: text('affiliate_id')
    .notNull()
    .references(() => affiliates.id, { onDelete: 'cascade' }),
  code: text('code').notNull().unique(),
  label: text('label').notNull(),
  campaign: text('campaign'),
  landingPath: text('landing_path').notNull().default('/'),
  status: text('status').notNull().default('active'),
  createdByUserId: text('created_by_user_id').references(() => user.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

export const affiliateCampaignClicks = pgTable('affiliate_campaign_clicks', {
  id: text('id').primaryKey(),
  linkId: text('link_id')
    .notNull()
    .references(() => affiliateCampaignLinks.id, { onDelete: 'cascade' }),
  affiliateId: text('affiliate_id')
    .notNull()
    .references(() => affiliates.id, { onDelete: 'cascade' }),
  code: text('code').notNull(),
  campaign: text('campaign'),
  landingPath: text('landing_path').notNull().default('/'),
  ipHash: text('ip_hash').notNull(),
  uaHash: text('ua_hash').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const affiliateConversions = pgTable('affiliate_conversions', {
  id: text('id').primaryKey(),
  referralId: text('referral_id')
    .notNull()
    .unique()
    .references(() => affiliateReferrals.id, { onDelete: 'restrict' }),
  affiliateId: text('affiliate_id')
    .notNull()
    .references(() => affiliates.id, { onDelete: 'restrict' }),
  referredUserId: text('referred_user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'restrict' }),
  stripeSubscriptionId: text('stripe_subscription_id').notNull(),
  plan: text('plan'),
  convertedAt: timestamp('converted_at').notNull().defaultNow(),
})

// Inventory: Items carried by players
export const inventory = pgTable('inventory', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  player_id: text('player_id').references(() => players.id, { onDelete: 'cascade' }),
  item_name: varchar('item_name', { length: 255 }).notNull(),
  item_type: varchar('item_type', { length: 100 }),
  description: text('description'),
  quantity: integer('quantity').default(1),
  damage: varchar('damage', { length: 50 }),
  armor_bonus: integer('armor_bonus').default(0),
  is_equipped: boolean('is_equipped').default(false),
  // --- overhaul v2 additive columns (migration 009) ---
  value_gp: integer('value_gp').notNull().default(0),
  weight_lb: integer('weight_lb').notNull().default(0),
  slot: varchar('slot', { length: 20 }),
  rarity: varchar('rarity', { length: 20 }),
  damage_type: varchar('damage_type', { length: 20 }),
  properties: jsonb('properties').$type<Record<string, unknown>>(),
  created_at: timestamp('created_at').defaultNow(),
})
