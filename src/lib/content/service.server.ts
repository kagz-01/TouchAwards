import { dbSource, getSql } from "@/lib/db";
import { env } from "@/lib/env.server";
import { isAdminEmail } from "@/lib/payments/core";
import { DEFAULT_SITE_CONTENT } from "./defaults";
import { saveSiteContentSchema, storefrontContentSchema } from "./input";

export class SiteContentError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "SiteContentError";
    this.status = status;
  }
}

function assertAdminEmail(email: string) {
  if (!isAdminEmail(email, env("ADMIN_EMAILS") ?? "")) {
    throw new SiteContentError("You are not allowed to manage storefront content.", 403);
  }
}

export async function getPublishedSiteContent() {
  let sql: Awaited<ReturnType<typeof getSql>>;
  try {
    sql = await getSql();
  } catch (error) {
    if (dbSource === "neon") {
      console.error("[content] Database connection failed; serving default storefront content.", error);
      return DEFAULT_SITE_CONTENT;
    }
    throw error;
  }
  const [row] = await sql.query<{ published_data: unknown }>(
    `SELECT published_data
     FROM store_site_content
     WHERE content_key = 'storefront'`,
  );
  return row ? storefrontContentSchema.parse(row.published_data) : DEFAULT_SITE_CONTENT;
}

export async function getAdminSiteContent(adminEmail: string) {
  assertAdminEmail(adminEmail);
  const sql = await getSql();
  const [row] = await sql.query<{
    draft_data: unknown;
    published_data: unknown;
    updated_by: string;
    updated_at: string;
    published_by: string;
    published_at: string;
  }>(
    `SELECT draft_data, published_data, updated_by, updated_at::text AS updated_at,
       published_by, published_at::text AS published_at
     FROM store_site_content
     WHERE content_key = 'storefront'`,
  );
  const revisions = await sql.query<{
    revisionType: string;
    contentData: unknown;
    actorEmail: string;
    createdAt: string;
  }>(
    `SELECT revision_type AS "revisionType", content_data AS "contentData",
       actor_email AS "actorEmail", created_at::text AS "createdAt"
     FROM store_site_content_revisions
     WHERE content_key = 'storefront'
     ORDER BY created_at DESC, id DESC
     LIMIT 10`,
  );
  return {
    draft: row ? storefrontContentSchema.parse(row.draft_data) : DEFAULT_SITE_CONTENT,
    published: row ? storefrontContentSchema.parse(row.published_data) : DEFAULT_SITE_CONTENT,
    updatedBy: row?.updated_by ?? "",
    updatedAt: row?.updated_at ?? "",
    publishedBy: row?.published_by ?? "",
    publishedAt: row?.published_at ?? "",
    revisions: revisions.map((revision) => ({
      ...revision,
      contentData: storefrontContentSchema.parse(revision.contentData),
    })),
  };
}

export async function saveAdminSiteContent(raw: unknown, adminEmail: string) {
  assertAdminEmail(adminEmail);
  const input = saveSiteContentSchema.parse(raw);
  const sql = await getSql();
  const email = adminEmail.trim().toLowerCase();
  const revisionType = input.publish ? "published" : "draft_saved";
  const saved = await sql.query<{ content_key: string }>(
    `WITH saved AS (
       INSERT INTO store_site_content (
         content_key, draft_data, published_data, updated_by, published_by
       )
       VALUES (
         'storefront', $1::jsonb,
         CASE WHEN $2 THEN $1::jsonb ELSE $3::jsonb END,
         $4,
         CASE WHEN $2 THEN $4 ELSE $5 END
       )
       ON CONFLICT (content_key) DO UPDATE SET
         draft_data = EXCLUDED.draft_data,
         published_data = CASE
           WHEN $2 THEN EXCLUDED.draft_data
           ELSE store_site_content.published_data
         END,
         updated_by = EXCLUDED.updated_by,
         updated_at = now(),
         published_by = CASE
           WHEN $2 THEN EXCLUDED.published_by
           ELSE store_site_content.published_by
         END,
         published_at = CASE
           WHEN $2 THEN now()
           ELSE store_site_content.published_at
         END
       RETURNING content_key
     )
     INSERT INTO store_site_content_revisions (
       content_key, revision_type, content_data, actor_email
     )
     SELECT content_key, $6, $1::jsonb, $4
     FROM saved
     RETURNING content_key`,
    [
      JSON.stringify(input.content),
      input.publish,
      JSON.stringify(DEFAULT_SITE_CONTENT),
      email,
      "system",
      revisionType,
    ],
  );
  if (!saved[0]) {
    throw new SiteContentError("Storefront content could not be saved.", 500);
  }
  return { published: input.publish };
}
