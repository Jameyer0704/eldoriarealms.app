import { pgTable, text, timestamp, boolean, integer, json, serial, varchar } from 'drizzle-orm/pg-core'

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

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

// --- Game Tables ----------------------------------------------------------

// Game Sessions: Represents a single game session
export const gameSessions = pgTable('game_sessions', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(), // Session creator/owner
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  status: varchar('status', { length: 50 }).notNull().default('waiting'), // waiting, active, paused, completed
  currentTurnPlayerId: text('current_turn_player_id'), // Player whose turn it is
  turnOrder: json('turn_order'), // Array of player IDs in turn order
  matureMode: boolean('mature_mode').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

// Players: Characters/players in a session
export const players = pgTable('players', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(), // The user playing this character
  sessionId: text('session_id').notNull(),
  characterName: varchar('character_name', { length: 255 }).notNull(),
  characterClass: varchar('character_class', { length: 100 }).notNull(),
  characterRace: varchar('character_race', { length: 100 }).notNull(),
  background: varchar('background', { length: 100 }),
  alignment: varchar('alignment', { length: 50 }),
  level: integer('level').notNull().default(1),
  experience: integer('experience').notNull().default(0),
  hitPoints: integer('hit_points').notNull().default(10),
  maxHitPoints: integer('max_hit_points').notNull().default(10),
  armorClass: integer('armor_class').notNull().default(10),
  strength: integer('strength').notNull().default(10),
  dexterity: integer('dexterity').notNull().default(10),
  constitution: integer('constitution').notNull().default(10),
  intelligence: integer('intelligence').notNull().default(10),
  wisdom: integer('wisdom').notNull().default(10),
  charisma: integer('charisma').notNull().default(10),
  gold: integer('gold').notNull().default(0),
  location: varchar('location', { length: 255 }).default('Rivervale'),
  spells: json('spells'), // Array of spell names
  isConnected: boolean('is_connected').notNull().default(false),
  lastActivityAt: timestamp('last_activity_at').notNull().defaultNow(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

// Game Events: Log of all game events
export const gameEvents = pgTable('game_events', {
  id: serial('id').primaryKey(),
  sessionId: text('session_id').notNull(),
  playerId: text('player_id'),
  userId: text('user_id').notNull(), // For scoping
  eventType: varchar('event_type', { length: 50 }).notNull(), // player_action, dice_roll, narration, etc.
  message: text('message').notNull(),
  diceData: json('dice_data'), // For dice roll events
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// Session Invites: Tokens for joining sessions
export const sessionInvites = pgTable('session_invites', {
  id: text('id').primaryKey(),
  sessionId: text('session_id').notNull(),
  createdByUserId: text('created_by_user_id').notNull(),
  inviteToken: text('invite_token').notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  maxUses: integer('max_uses'),
  currentUses: integer('current_uses').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// AI Audit Log: Track AI model usage
export const aiAuditLog = pgTable('ai_audit_log', {
  id: serial('id').primaryKey(),
  sessionId: text('session_id').notNull(),
  playerId: text('player_id'),
  userId: text('user_id').notNull(), // For scoping
  actionHash: varchar('action_hash', { length: 64 }),
  contentMode: varchar('content_mode', { length: 50 }), // standard or mature
  modelName: varchar('model_name', { length: 255 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// Game Engine Outputs: Store AI-generated narrations
export const gameEngineOutputs = pgTable('game_engine_outputs', {
  id: serial('id').primaryKey(),
  sessionId: text('session_id').notNull(),
  playerId: text('player_id'),
  userId: text('user_id').notNull(), // For scoping
  contentMode: varchar('content_mode', { length: 50 }),
  narration: text('narration').notNull(),
  modelName: varchar('model_name', { length: 255 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})
