import { defineEventHandler, setResponseStatus } from "h3";
import { dbSource, getSql } from "@/lib/db";

/**
 * Lightweight database readiness & keepalive endpoint.
 * Querying `SELECT 1` keeps free-tier Supabase Postgres active when pinged on a
 * multi-day schedule (avoiding the 7-day inactivity pause).
 */
export default defineEventHandler(async (event) => {
  try {
    const sql = await getSql();
    await sql.query("SELECT 1");
    return {
      ok: true,
      db: dbSource,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    setResponseStatus(event, 503);
    return {
      ok: false,
      db: dbSource,
      error: error instanceof Error ? error.message : "Database unavailable.",
      timestamp: new Date().toISOString(),
    };
  }
});
