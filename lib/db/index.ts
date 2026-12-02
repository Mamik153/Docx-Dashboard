import fs from "node:fs"
import path from "node:path"
import { createClient, type Client } from "@libsql/client"
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql"

import { getEnv } from "@/config/env"
import * as schema from "./schema"
import { seedDatabase } from "./seed"

export type AppDatabase = LibSQLDatabase<typeof schema>

const SCHEMA_STATEMENTS = [
  `PRAGMA foreign_keys = ON;`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role_title TEXT NOT NULL DEFAULT 'Member',
    avatar_color TEXT NOT NULL DEFAULT '#4f46e5',
    created_at INTEGER NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS folders (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#4f46e5',
    created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Product',
    folder_id TEXT REFERENCES folders(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'Draft',
    content_json TEXT NOT NULL,
    content_html TEXT NOT NULL,
    content_text TEXT NOT NULL,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    source_file_name TEXT,
    word_count INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS document_shares (
    id TEXT PRIMARY KEY NOT NULL,
    document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK(role IN ('viewer', 'editor')),
    created_at INTEGER NOT NULL
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS document_shares_doc_user_idx ON document_shares(document_id, user_id);`,
  `CREATE TABLE IF NOT EXISTS document_activities (
    id TEXT PRIMARY KEY NOT NULL,
    document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK(action IN ('created', 'edited', 'renamed', 'imported', 'shared', 'revoked', 'moved')),
    detail TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );`,
]

function ensureDirectoryForUrl(url: string) {
  if (!url.startsWith("file:")) {
    return
  }
  const filePath = url.slice("file:".length)
  if (!filePath || filePath === ":memory:") {
    return
  }
  const dir = path.dirname(
    path.resolve(/*turbopackIgnore: true*/ process.cwd(), filePath)
  )
  fs.mkdirSync(dir, { recursive: true })
}

async function runIdempotentMigrations(client: Client) {
  const columnsRes = await client.execute(`PRAGMA table_info(documents);`)
  const hasFolderId = columnsRes.rows.some(
    (row) => String(row.name) === "folder_id"
  )
  if (!hasFolderId) {
    await client.execute(
      `ALTER TABLE documents ADD COLUMN folder_id TEXT REFERENCES folders(id) ON DELETE SET NULL;`
    )
  }

  // Ensure document_activities supports 'moved' on existing DBs where CHECK constraint omitted it
  const tableSqlRes = await client.execute(
    `SELECT sql FROM sqlite_master WHERE type='table' AND name='document_activities';`
  )
  const existingSql = String(tableSqlRes.rows[0]?.sql ?? "")
  if (existingSql && !existingSql.includes("'moved'")) {
    await client.execute(`PRAGMA foreign_keys = OFF;`)
    await client.execute(
      `CREATE TABLE document_activities_new (
        id TEXT PRIMARY KEY NOT NULL,
        document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        action TEXT NOT NULL CHECK(action IN ('created', 'edited', 'renamed', 'imported', 'shared', 'revoked', 'moved')),
        detail TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );`
    )
    await client.execute(
      `INSERT INTO document_activities_new SELECT id, document_id, actor_id, action, detail, created_at FROM document_activities;`
    )
    await client.execute(`DROP TABLE document_activities;`)
    await client.execute(
      `ALTER TABLE document_activities_new RENAME TO document_activities;`
    )
    await client.execute(`PRAGMA foreign_keys = ON;`)
  }
}

export async function initializeSchemaAndSeed(
  client: Client,
  db: AppDatabase,
  options?: { skipSeed?: boolean }
) {
  for (const statement of SCHEMA_STATEMENTS) {
    await client.execute(statement)
  }
  await runIdempotentMigrations(client)
  if (!options?.skipSeed) {
    await seedDatabase(db)
    // Backfill folder_id for pre-migration seeded docs if null
    await client.execute(
      `UPDATE documents
       SET folder_id = (SELECT id FROM folders WHERE lower(folders.name) = lower(documents.category) LIMIT 1)
       WHERE folder_id IS NULL;`
    )
  }
}

export async function createIsolatedDatabase(url = "file::memory:") {
  ensureDirectoryForUrl(url)
  const client = createClient({ url })
  const db = drizzle(client, { schema })
  await initializeSchemaAndSeed(client, db)
  return { client, db }
}

interface GlobalDbCache {
  client?: Client
  db?: AppDatabase
  initPromise?: Promise<AppDatabase>
}

const globalForDb = globalThis as typeof globalThis & {
  __ajaiaDbCache?: GlobalDbCache
}

export async function getDb(): Promise<AppDatabase> {
  if (!globalForDb.__ajaiaDbCache) {
    globalForDb.__ajaiaDbCache = {}
  }

  const cache = globalForDb.__ajaiaDbCache
  if (cache.db && cache.initPromise) {
    return cache.initPromise
  }

  const { databaseUrl, databaseAuthToken } = getEnv()
  ensureDirectoryForUrl(databaseUrl)

  const client = createClient({ url: databaseUrl, authToken: databaseAuthToken })
  const db = drizzle(client, { schema })

  cache.client = client
  cache.db = db
  cache.initPromise = initializeSchemaAndSeed(client, db).then(() => db)

  try {
    return await cache.initPromise
  } catch (err) {
    cache.initPromise = undefined
    cache.db = undefined
    throw err
  }
}
