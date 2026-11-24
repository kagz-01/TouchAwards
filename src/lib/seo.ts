export const SITE_ORIGIN = "https://awards.touchlineltd.co.ke";

export function canonicalUrl(path: string): string {
  return new URL(path, `${SITE_ORIGIN}/`).href;
}

export function serializeJsonLd(value: object): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
