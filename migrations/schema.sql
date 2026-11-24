CREATE TABLE IF NOT EXISTS catalog_products (
  slug TEXT PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  data JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  sort_order INTEGER NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (data ? 'slug' AND data->>'slug' = slug),
  CHECK (data ? 'sku' AND data->>'sku' = sku)
);

CREATE INDEX IF NOT EXISTS catalog_products_public_order_idx
  ON catalog_products (sort_order, slug)
  WHERE is_published;

CREATE TABLE IF NOT EXISTS catalog_assets (
  object_key TEXT PRIMARY KEY CHECK (object_key !~ '^/'),
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes >= 0),
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS catalog_product_images (
  product_slug TEXT NOT NULL REFERENCES catalog_products(slug) ON DELETE CASCADE,
  object_key TEXT NOT NULL REFERENCES catalog_assets(object_key),
  sort_order INTEGER NOT NULL,
  alt_text TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (product_slug, object_key),
  UNIQUE (product_slug, sort_order)
);

CREATE UNIQUE INDEX IF NOT EXISTS catalog_product_images_one_primary_idx
  ON catalog_product_images (product_slug)
  WHERE is_primary;

CREATE TABLE IF NOT EXISTS catalog_reference_items (
  kind TEXT NOT NULL CHECK (
    kind IN ('occasion', 'type', 'material', 'size', 'addon', 'pack')
  ),
  id TEXT NOT NULL,
  data JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  sort_order INTEGER NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, id)
);

CREATE INDEX IF NOT EXISTS catalog_reference_items_public_order_idx
  ON catalog_reference_items (kind, sort_order, id)
  WHERE is_published;

ALTER TABLE catalog_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_reference_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS catalog_products_public_read ON catalog_products;
CREATE POLICY catalog_products_public_read
  ON catalog_products FOR SELECT
  USING (is_published);

DROP POLICY IF EXISTS catalog_assets_public_read ON catalog_assets;
CREATE POLICY catalog_assets_public_read
  ON catalog_assets FOR SELECT
  USING (is_published);

DROP POLICY IF EXISTS catalog_product_images_public_read ON catalog_product_images;
CREATE POLICY catalog_product_images_public_read
  ON catalog_product_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM catalog_products
      WHERE catalog_products.slug = catalog_product_images.product_slug
        AND catalog_products.is_published
    )
  );

DROP POLICY IF EXISTS catalog_reference_items_public_read ON catalog_reference_items;
CREATE POLICY catalog_reference_items_public_read
  ON catalog_reference_items FOR SELECT
  USING (is_published);

DO $storage$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (
      id,
      name,
      public,
      file_size_limit,
      allowed_mime_types
    )
    VALUES
      (
        'catalog-images',
        'catalog-images',
        TRUE,
        10485760,
        ARRAY['image/webp', 'image/jpeg', 'image/png']::text[]
      ),
      (
        'customer-artwork',
        'customer-artwork',
        FALSE,
        15728640,
        ARRAY['image/webp', 'image/jpeg', 'image/png', 'application/pdf']::text[]
      ),
      (
        'order-proofs',
        'order-proofs',
        FALSE,
        15728640,
        ARRAY['image/webp', 'image/jpeg', 'image/png', 'application/pdf']::text[]
      )
    ON CONFLICT (id) DO NOTHING;
  END IF;
END
$storage$;
