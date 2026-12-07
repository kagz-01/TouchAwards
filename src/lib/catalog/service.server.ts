import { authorizeAdminActor, type AdminActor } from "@/lib/auth/admin-desk.server";
import { dbSource, getSql } from "@/lib/db";
import {
  MATERIALS,
  OCCASIONS,
  PACKS,
  PRODUCTS,
  TYPES,
  type OccasionCategory,
  type Product,
} from "@/lib/catalog";
import {
  adminCatalogOccasionSchema,
  adminCatalogPackSchema,
  adminCatalogProductSchema,
  catalogPackSchema,
  catalogOccasionSchema,
  type AdminCatalogPackInput,
  type AdminCatalogOccasionInput,
  productDataSchema,
  type AdminCatalogProductInput,
} from "./input";

type CatalogProductRow = {
  data: unknown;
  sort_order: number;
  is_published: boolean;
};

export type AdminCatalogProduct = Product & {
  sortOrder: number;
  isPublished: boolean;
};

export type AdminCatalogOccasion = OccasionCategory & {
  sortOrder: number;
  isPublished: boolean;
};

export class CatalogAdminError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "CatalogAdminError";
    this.status = status;
  }
}

function assertAdminEmail(adminActor: AdminActor): string {
  const actor = authorizeAdminActor(adminActor);
  if (!actor) {
    throw new CatalogAdminError("You are not allowed to manage the catalog.", 403);
  }
  return actor;
}

function asProduct(data: unknown): Product {
  if (typeof data === "string") {
    const parsed: unknown = JSON.parse(data);
    return productDataSchema.parse(parsed);
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new CatalogAdminError("A catalog product record is invalid.", 500);
  }
  return productDataSchema.parse(data);
}

function bundledCatalog() {
  return {
    products: PRODUCTS,
    occasions: OCCASIONS,
    packs: PACKS,
    types: TYPES,
    materials: MATERIALS,
    source: "bundled" as const,
  };
}

export async function getPublicCatalogData() {
  try {
    const sql = await getSql();
    const [total] = await sql.query<{ total: number }>(
      "SELECT count(*)::int AS total FROM catalog_products",
    );
    if (!total?.total) return bundledCatalog();

    const rows = await sql.query<CatalogProductRow>(
      `SELECT data, sort_order, is_published
       FROM catalog_products
       WHERE is_published = TRUE
       ORDER BY sort_order, slug`,
    );
    const [packCount] = await sql.query<{ total: number }>(
      "SELECT count(*)::int AS total FROM catalog_reference_items WHERE kind = 'pack'",
    );
    const packRows =
      (packCount?.total ?? 0) > 0
        ? await sql.query<{ data: unknown }>(
            `SELECT data FROM catalog_reference_items
             WHERE kind = 'pack' AND is_published = TRUE
             ORDER BY sort_order, id`,
          )
        : [];
    const [occasionCount] = await sql.query<{ total: number }>(
      "SELECT count(*)::int AS total FROM catalog_reference_items WHERE kind = 'occasion'",
    );
    const occasionRows =
      (occasionCount?.total ?? 0) > 0
        ? await sql.query<{ data: unknown }>(
            `SELECT data FROM catalog_reference_items
             WHERE kind = 'occasion' AND is_published = TRUE
             ORDER BY sort_order, id`,
          )
        : [];
    return {
      ...bundledCatalog(),
      products: rows.map((row) => asProduct(row.data)),
      packs: packRows.map((row) => catalogPackSchema.parse(row.data)),
      occasions: occasionRows.map((row) => catalogOccasionSchema.parse(row.data)),
      source: "database" as const,
    };
  } catch (error) {
    if (dbSource === "neon") {
      console.error("[catalog] Database read failed; serving the bundled catalog.", error);
      return bundledCatalog();
    }
    throw error;
  }
}

export async function getCurrentCatalogProduct(slug: string) {
  const { products } = await getPublicCatalogData();
  return products.find((product) => product.slug === slug || product.legacySlug === slug);
}

async function ensureBundledCatalog() {
  const sql = await getSql();
  const productValues = PRODUCTS.flatMap((data, sortOrder) => [
    data.slug,
    data.sku,
    JSON.stringify(data),
    sortOrder,
  ]);
  const productRows = PRODUCTS.map((_, index) => {
    const first = index * 4 + 1;
    return `($${first}, $${first + 1}, $${first + 2}::jsonb, $${first + 3}, TRUE)`;
  }).join(", ");
  await sql.query(
    `INSERT INTO catalog_products (slug, sku, data, sort_order, is_published)
     VALUES ${productRows}
     ON CONFLICT (slug) DO NOTHING`,
    productValues,
  );
  const references = [
    ...OCCASIONS.map((data, sortOrder) => ({ kind: "occasion", data, sortOrder })),
    ...TYPES.map((data, sortOrder) => ({ kind: "type", data, sortOrder })),
    ...MATERIALS.map((data, sortOrder) => ({ kind: "material", data, sortOrder })),
    ...PACKS.map((data, sortOrder) => ({ kind: "pack", data, sortOrder })),
  ];
  const referenceValues = references.flatMap((reference) => [
    reference.kind,
    reference.data.id,
    JSON.stringify(reference.data),
    reference.sortOrder,
  ]);
  const referenceRows = references
    .map((_, index) => {
      const first = index * 4 + 1;
      return `($${first}, $${first + 1}, $${first + 2}::jsonb, $${first + 3}, TRUE)`;
    })
    .join(", ");
  await sql.query(
    `INSERT INTO catalog_reference_items (kind, id, data, sort_order, is_published)
     VALUES ${referenceRows}
     ON CONFLICT (kind, id) DO NOTHING`,
    referenceValues,
  );
}

export async function getAdminCatalog(adminEmail: AdminActor) {
  assertAdminEmail(adminEmail);
  await ensureBundledCatalog();
  const sql = await getSql();
  const rows = await sql.query<CatalogProductRow>(
    `SELECT data, sort_order, is_published
     FROM catalog_products
     ORDER BY sort_order, slug`,
  );
  return rows.map((row) => ({
    ...asProduct(row.data),
    sortOrder: row.sort_order,
    isPublished: row.is_published,
  }));
}

export async function getAdminCatalogPacks(adminEmail: AdminActor) {
  assertAdminEmail(adminEmail);
  await ensureBundledCatalog();
  const sql = await getSql();
  const rows = await sql.query<{
    id: string;
    data: unknown;
    sort_order: number;
    is_published: boolean;
  }>(
    `SELECT id, data, sort_order, is_published
     FROM catalog_reference_items
     WHERE kind = 'pack'
     ORDER BY sort_order, id`,
  );
  return rows.map((row) => ({
    ...catalogPackSchema.parse(row.data),
    sortOrder: row.sort_order,
    isPublished: row.is_published,
  }));
}

export async function getAdminCatalogOccasions(adminEmail: AdminActor) {
  assertAdminEmail(adminEmail);
  await ensureBundledCatalog();
  const sql = await getSql();
  const rows = await sql.query<{
    data: unknown;
    sort_order: number;
    is_published: boolean;
  }>(
    `SELECT data, sort_order, is_published
     FROM catalog_reference_items
     WHERE kind = 'occasion'
     ORDER BY sort_order, id`,
  );
  return rows.map((row) => ({
    ...catalogOccasionSchema.parse(row.data),
    sortOrder: row.sort_order,
    isPublished: row.is_published,
  })) satisfies AdminCatalogOccasion[];
}

export async function saveAdminCatalogOccasion(raw: unknown, adminEmail: AdminActor) {
  const actorLabel = assertAdminEmail(adminEmail);
  const input: AdminCatalogOccasionInput = adminCatalogOccasionSchema.parse(raw);
  const sql = await getSql();
  const existing = (
    await sql.query<{ is_published: boolean }>(
      `SELECT is_published
       FROM catalog_reference_items
       WHERE kind = 'occasion' AND id = $1`,
      [input.id],
    )
  )[0];
  if (input.targetId && !existing) {
    throw new CatalogAdminError("That occasion category no longer exists.", 404);
  }
  const eventType = !existing
    ? "created"
    : input.isPublished && !existing.is_published
      ? "published"
      : !input.isPublished && existing.is_published
        ? "archived"
        : "updated";
  const data = {
    id: input.id,
    title: input.title,
    short: input.short,
    lede: input.lede,
    image: input.image,
    subs: input.subs,
  };
  const saved = await sql.query<{ id: string }>(
    `WITH saved AS (
       INSERT INTO catalog_reference_items (kind, id, data, sort_order, is_published)
       VALUES ('occasion', $1, $2::jsonb, $3, $4)
       ON CONFLICT (kind, id) DO UPDATE SET
         data = EXCLUDED.data,
         sort_order = EXCLUDED.sort_order,
         is_published = EXCLUDED.is_published,
         updated_at = now()
       RETURNING id
     )
     INSERT INTO catalog_admin_events (product_slug, event_type, actor_email, details)
     SELECT 'category:' || id, $5, $6,
       jsonb_build_object('title', $7, 'is_published', $4)
     FROM saved
     RETURNING replace(product_slug, 'category:', '') AS id`,
    [
      input.id,
      JSON.stringify(data),
      input.sortOrder,
      input.isPublished,
      eventType,
      actorLabel,
      input.title,
    ],
  );
  if (!saved[0]) {
    throw new CatalogAdminError("The category could not be saved.", 500);
  }
  return { id: saved[0].id };
}

export async function saveAdminCatalogPack(raw: unknown, adminEmail: AdminActor) {
  const actorLabel = assertAdminEmail(adminEmail);
  const input: AdminCatalogPackInput = adminCatalogPackSchema.parse(raw);
  const sql = await getSql();
  const existing = input.targetId
    ? (
        await sql.query<{ id: string; is_published: boolean }>(
          "SELECT id, is_published FROM catalog_reference_items WHERE kind = 'pack' AND id = $1",
          [input.targetId],
        )
      )[0]
    : undefined;
  if (input.targetId && !existing) {
    throw new CatalogAdminError("That award pack no longer exists.", 404);
  }
  const missingProducts = await sql.query<{ slug: string }>(
    `SELECT requested.slug
     FROM unnest($1::text[]) AS requested(slug)
     LEFT JOIN catalog_products product
       ON product.slug = requested.slug
     WHERE product.slug IS NULL`,
    [input.items.map((item) => item.slug)],
  );
  if (missingProducts.length) {
    throw new CatalogAdminError(
      `The pack refers to an unknown product: ${missingProducts[0].slug}.`,
      400,
    );
  }

  const eventType = !existing
    ? "created"
    : input.isPublished && !existing.is_published
      ? "published"
      : !input.isPublished && existing.is_published
        ? "archived"
        : "updated";
  const saved = await sql.query<{ id: string }>(
    `WITH saved AS (
       INSERT INTO catalog_reference_items (kind, id, data, sort_order, is_published)
       VALUES ('pack', $1, $2::jsonb, $3, $4)
       ON CONFLICT (kind, id) DO UPDATE SET
         data = EXCLUDED.data,
         sort_order = EXCLUDED.sort_order,
         is_published = EXCLUDED.is_published,
         updated_at = now()
       RETURNING id
     )
     INSERT INTO catalog_admin_events (product_slug, event_type, actor_email, details)
     SELECT 'pack:' || id, $5, $6, jsonb_build_object('title', $7, 'is_published', $4)
     FROM saved
     RETURNING replace(product_slug, 'pack:', '') AS id`,
    [
      input.id,
      JSON.stringify({
        id: input.id,
        title: input.title,
        blurb: input.blurb,
        items: input.items,
      }),
      input.sortOrder,
      input.isPublished,
      eventType,
      actorLabel,
      input.title,
    ],
  );
  if (!saved[0]) {
    throw new CatalogAdminError("The award pack could not be saved.", 500);
  }
  return { id: saved[0].id };
}

export async function saveAdminCatalogProduct(raw: unknown, adminEmail: AdminActor) {
  const actorLabel = assertAdminEmail(adminEmail);
  const input: AdminCatalogProductInput = adminCatalogProductSchema.parse(raw);
  const sql = await getSql();
  const existing = input.targetSlug
    ? (
        await sql.query<{ data: unknown; is_published: boolean }>(
          "SELECT data, is_published FROM catalog_products WHERE slug = $1",
          [input.targetSlug],
        )
      )[0]
    : undefined;
  if (input.targetSlug && !existing) {
    throw new CatalogAdminError("That catalog product no longer exists.", 404);
  }

  const template = existing
    ? asProduct(existing.data)
    : (
        await sql.query<{ data: unknown }>(
          "SELECT data FROM catalog_products WHERE slug = $1 AND is_published = TRUE",
          [input.templateSlug],
        )
      ).map((row) => asProduct(row.data))[0];
  if (!template) {
    throw new CatalogAdminError("Choose an existing published award as the design template.", 404);
  }

  const duplicate = await sql.query<{ slug: string }>(
    "SELECT slug FROM catalog_products WHERE sku = $1 AND slug <> $2 LIMIT 1",
    [input.sku, input.slug],
  );
  if (duplicate[0]) {
    throw new CatalogAdminError("That SKU is already used by another product.", 409);
  }

  const data: Product = {
    ...template,
    slug: input.slug,
    sku: input.sku,
    name: input.name,
    blurb: input.blurb,
    story: input.story,
    ideal: input.ideal,
    occasions: input.occasions,
    subs: input.subs,
    type: input.type,
    material: input.material,
    prices: input.prices,
    lead: input.lead,
    ready: input.ready,
    kenyan: input.kenyan,
    best: input.best,
  };

  const wasPublished = existing?.is_published ?? false;
  const eventType = !input.targetSlug
    ? "created"
    : input.isPublished && !wasPublished
      ? "published"
      : !input.isPublished && wasPublished
        ? "archived"
        : "updated";
  const saved = await sql.query<{ slug: string }>(
    `WITH saved AS (
       INSERT INTO catalog_products (slug, sku, data, sort_order, is_published)
       VALUES ($1, $2, $3::jsonb, $4, $5)
       ON CONFLICT (slug) DO UPDATE SET
         sku = EXCLUDED.sku,
         data = EXCLUDED.data,
         sort_order = EXCLUDED.sort_order,
         is_published = EXCLUDED.is_published,
         updated_at = now()
       RETURNING slug
     )
     INSERT INTO catalog_admin_events (product_slug, event_type, actor_email, details)
     SELECT slug, $6, $7,
       jsonb_build_object('sku', $2, 'name', $8, 'is_published', $5)
     FROM saved
     RETURNING product_slug AS slug`,
    [
      data.slug,
      data.sku,
      JSON.stringify(data),
      input.sortOrder,
      input.isPublished,
      eventType,
      actorLabel,
      data.name,
    ],
  );
  if (!saved[0]) {
    throw new CatalogAdminError("The product could not be saved. Please try again.", 500);
  }
  return { slug: saved[0].slug };
}

export async function getAdminCatalogEvents(productSlug: string, adminEmail: AdminActor) {
  assertAdminEmail(adminEmail);
  const sql = await getSql();
  return sql.query(
    `SELECT event_type AS "eventType", actor_email AS "actorEmail",
       details, created_at::text AS "createdAt"
     FROM catalog_admin_events
     WHERE product_slug = $1
     ORDER BY created_at DESC
     LIMIT 20`,
    [productSlug],
  );
}
