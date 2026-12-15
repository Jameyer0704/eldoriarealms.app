import { PGlite } from "@electric-sql/pglite"
import { drizzle } from "drizzle-orm/pglite"
import { createTables } from "./table-definitions.mjs"
import {
  user,
  players,
  gameSessions,
  gameEvents,
  inventory,
  gameEngineOutputs,
} from "@/lib/db/schema"

// A private, disposable PostgreSQL instance. Never accept a URL or a data directory.
export const cluster =
  import.meta.env.MODE === "multi"
    ? await (await import("./native-cluster.mjs")).openLocalCluster()
    : null
export const engine = cluster ?? new PGlite()
export const db = cluster?.db ?? drizzle(engine)
const tables = [user, gameSessions, players, inventory, gameEvents, gameEngineOutputs]

export const createFixtureTables = () => createTables(engine, tables)
