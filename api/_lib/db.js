import { readFileSync } from 'node:fs'
import { createClient } from '@libsql/client'

const schema = readFileSync(new URL('../../db/schema.sql', import.meta.url), 'utf8')

let clientPromise = null

async function connect() {
  const url = process.env.TURSO_DATABASE_URL || 'file:./local.db'

  // Vercel's file system is read-only, so a local file cannot work there.
  if (process.env.VERCEL && url.startsWith('file:')) {
    throw new Error('TURSO_DATABASE_URL must be set on Vercel')
  }

  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN || undefined })
  await client.executeMultiple(schema) // creates any missing tables
  return client
}

// One shared connection, created on the first request.
export function getDb() {
  if (!clientPromise) {
    clientPromise = connect().catch((err) => {
      clientPromise = null // allow a retry on the next request
      throw err
    })
  }
  return clientPromise
}

// Run a parameterised query and return all rows.
export async function all(sql, args = []) {
  const db = await getDb()
  const result = await db.execute({ sql, args })
  return result.rows
}

// Return the first row, or null if there is none.
export async function one(sql, args = []) {
  const rows = await all(sql, args)
  return rows[0] ?? null
}
