import { writeFile } from "node:fs/promises";
import { ARTICLES, OCCASIONS, PRODUCTS } from "../src/lib/catalog.ts";
import { canonicalUrl } from "../src/lib/seo.ts";

const staticPaths = [
  "/",
  "/categories",
  "/shop",
  "/about",
  "/contact",
  "/help",
  "/schools",
  "/custom",
  "/bulk",
  "/inspiration",
];

const paths = [
  ...staticPaths,
  ...OCCASIONS.map((occasion) => `/occasion/${occasion.id}`),
  ...PRODUCTS.map((product) => `/shop/${product.slug}`),
  ...ARTICLES.map((article) => `/inspiration/${article.slug}`),
];

const urls = paths
  .map((path) => `  <url><loc>${canonicalUrl(path)}</loc></url>`)
  .join("\n");
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  urls,
  "</urlset>",
  "",
].join("\n");

await writeFile(new URL("../public/sitemap.xml", import.meta.url), sitemap);
