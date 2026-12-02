import { sql } from "drizzle-orm"

import { jsonError, jsonOk } from "@/lib/api-response"
import { getDb } from "@/lib/db"

export async function GET() {
  try {
    const db = await getDb()
    await db.run(sql`SELECT 1`)
    return jsonOk({ status: "ok", timestamp: Date.now() })
  } catch (err) {
    return jsonError(err)
  }
}
