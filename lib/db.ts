import "server-only"
import { neon } from "@neondatabase/serverless"

/* eslint-disable @typescript-eslint/no-explicit-any */
type NeonSql = ReturnType<typeof neon>
type SqlRow = Record<string, any>

let client: NeonSql | null = null

export function getSql(): NeonSql {
  if (!client) {
    const databaseUrl = process.env.DATABASE_URL

    if (!databaseUrl) {
      throw new Error("DATABASE_URL environment variable is not set")
    }

    client = neon(databaseUrl)
  }

  return client
}

export async function sql<T extends object = SqlRow>(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<T[]> {
  return getSql()(strings, ...values) as Promise<T[]>
}
