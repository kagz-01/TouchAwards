import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildPgPoolConfig } from "./pg-pool-config.mjs";

describe("buildPgPoolConfig", () => {
  it("normalizes Supabase pooler sslmode=require to avoid self-signed chain rejections", () => {
    const config = buildPgPoolConfig(
      "postgresql://postgres.proj:pw@aws-0-eu-west-1.pooler.supabase.com:6543/postgres?sslmode=require",
      { max: 1 },
    );
    assert.deepEqual(config.ssl, { rejectUnauthorized: false });
    assert.equal(config.max, 1);
    assert.equal(config.connectionString.includes("sslmode="), false);
  });

  it("keeps strict CA verification when verify-full is explicitly set", () => {
    const url = "postgresql://postgres.proj:pw@db.proj.supabase.co:5432/postgres?sslmode=verify-full";
    const config = buildPgPoolConfig(url);
    assert.equal(config.connectionString, url);
    assert.equal("ssl" in config, false);
  });
});
