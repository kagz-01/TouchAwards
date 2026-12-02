/**
 * Shared `pg.Pool` configuration builder for server runtime and CLI scripts.
 *
 * Supabase's Supavisor pooler (`*.pooler.supabase.com`) and `?sslmode=require`
 * URLs trigger `self-signed certificate in certificate chain` or `pg` v9 deprecation
 * warnings under default `pg-connection-string` parsing when intermediate CA chains
 * differ across local/serverless networks. Unless `verify-full` / `verify-ca`
 * is explicitly requested, strip `sslmode` from the URL and configure TLS with
 * `rejectUnauthorized: false` so connections remain encrypted without false CA failures.
 *
 * @param {string} connectionString
 * @param {Record<string, unknown>} [overrides]
 */
export function buildPgPoolConfig(connectionString, overrides = {}) {
  try {
    const parsed = new URL(connectionString);
    const sslmode = (parsed.searchParams.get("sslmode") || "").toLowerCase();
    const isSupabaseHost =
      parsed.hostname.endsWith(".supabase.co") || parsed.hostname.endsWith(".supabase.com");
    const useRelaxedTls =
      sslmode !== "verify-full" &&
      sslmode !== "verify-ca" &&
      (sslmode === "no-verify" ||
        parsed.searchParams.get("uselibpqcompat") === "true" ||
        (isSupabaseHost && (sslmode === "" || sslmode === "require" || sslmode === "prefer")));

    if (useRelaxedTls) {
      parsed.searchParams.delete("sslmode");
      parsed.searchParams.delete("uselibpqcompat");
      return {
        connectionString: parsed.toString(),
        ssl: { rejectUnauthorized: false },
        ...overrides,
      };
    }
  } catch {
    // Fall back to the raw connection string if it cannot be parsed as a standard URL.
  }

  return {
    connectionString,
    ...overrides,
  };
}
