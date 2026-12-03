import { randomBytes } from "node:crypto";
import { deleteCookie, getCookie, getRequest, setCookie } from "@tanstack/react-start/server";
import { getSql } from "@/lib/db";
import { env } from "@/lib/env.server";
import { isAdminEmail, verifyPasswordTimingSafe } from "@/lib/payments/core";
import { getSessionUser } from "./verify.server";

export const ADMIN_SESSION_COOKIE = "ta_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24;

/** Private registry of genuine DB-verified desk-password sessions (unforgeable). */
const verifiedDeskPrincipals = new WeakSet<object>();

export class DeskAdminPrincipal {
  readonly actorLabel: string;

  constructor(actorLabel = "desk-admin") {
    this.actorLabel = actorLabel;
  }
}

export type AdminActor = string | DeskAdminPrincipal;

export class AdminAuthError extends Error {
  readonly status: number;

  constructor(message: string, status = 401) {
    super(message);
    this.name = "AdminAuthError";
    this.status = status;
  }
}

function registerDeskPrincipal(principal: DeskAdminPrincipal): DeskAdminPrincipal {
  verifiedDeskPrincipals.add(principal);
  return principal;
}

/**
 * Resolve an authorized actor string for server modules.
 * Accepts either a registered DeskAdminPrincipal (only created after DB session
 * verification) or a verified OAuth email matching ADMIN_EMAILS.
 */
export function authorizeAdminActor(actor: AdminActor | null | undefined): string | null {
  if (typeof actor === "string") {
    return isAdminEmail(actor, env("ADMIN_EMAILS") ?? "") ? actor.trim().toLowerCase() : null;
  }
  if (actor && typeof actor === "object" && verifiedDeskPrincipals.has(actor)) {
    return actor.actorLabel;
  }
  return null;
}

function configuredAdminPassword(): string {
  return (env("ADMIN_API_KEY") ?? env("ADMIN_DESK_PASSWORD") ?? "").trim();
}

export function isAdminPasswordConfigured(): boolean {
  return configuredAdminPassword().length > 0;
}

function cookieSecureFlag(): boolean {
  try {
    const req = getRequest();
    if (req?.url.startsWith("https://")) return true;
    const proto = req?.headers.get("x-forwarded-proto") ?? "";
    if (proto.toLowerCase() === "https") return true;
  } catch {
    // Ignore outside request context.
  }
  return process.env.NODE_ENV === "production";
}

export async function verifyDeskSessionCookie(): Promise<DeskAdminPrincipal | null> {
  let token: string | undefined;
  try {
    token = getCookie(ADMIN_SESSION_COOKIE)?.trim();
  } catch {
    return null;
  }
  if (!token || !/^[a-f0-9]{64}$/i.test(token)) return null;

  try {
    const sql = await getSql();
    const [row] = await sql.query<{ actor_label: string }>(
      `SELECT actor_label
       FROM store_admin_sessions
       WHERE token = $1 AND expires_at > now()`,
      [token],
    );
    if (!row) return null;
    return registerDeskPrincipal(new DeskAdminPrincipal(row.actor_label || "desk-admin"));
  } catch {
    return null;
  }
}

export async function signInWithDeskPassword(password: string) {
  const expected = configuredAdminPassword();
  if (!expected) {
    throw new AdminAuthError(
      "Admin desk password is not configured yet. Set ADMIN_API_KEY in the server environment.",
      503,
    );
  }
  if (!verifyPasswordTimingSafe(password.trim(), expected)) {
    throw new AdminAuthError("Invalid TouchAwards Desk password.", 401);
  }

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
  const sql = await getSql();
  await sql.query(`DELETE FROM store_admin_sessions WHERE expires_at <= now()`);
  await sql.query(
    `INSERT INTO store_admin_sessions (token, actor_label, expires_at)
     VALUES ($1, 'desk-admin', $2::timestamptz)`,
    [token, expiresAt],
  );

  setCookie(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: cookieSecureFlag(),
    sameSite: "lax",
    maxAge: SESSION_TTL_SECONDS,
    path: "/",
  });

  return {
    authorized: true as const,
    method: "password" as const,
    actorLabel: "desk-admin",
  };
}

export async function signOutDeskAdmin() {
  let token: string | undefined;
  try {
    token = getCookie(ADMIN_SESSION_COOKIE)?.trim();
  } catch {
    token = undefined;
  }
  if (token) {
    try {
      const sql = await getSql();
      await sql.query(`DELETE FROM store_admin_sessions WHERE token = $1`, [token]);
    } catch {
      // Clear cookie even if cleanup query fails.
    }
  }
  try {
    deleteCookie(ADMIN_SESSION_COOKIE, { path: "/" });
  } catch {
    // Ignore outside request context.
  }
  return { signedOut: true as const };
}

export async function requireAdminActor(bearerToken?: string): Promise<AdminActor> {
  const user = await getSessionUser(bearerToken).catch(() => null);
  if (user?.email && isAdminEmail(user.email, env("ADMIN_EMAILS") ?? "")) {
    return user.email;
  }
  const deskPrincipal = await verifyDeskSessionCookie();
  if (deskPrincipal) return deskPrincipal;

  throw new AdminAuthError(
    "Sign in with the TouchAwards Desk password or an authorized admin account.",
    403,
  );
}

export async function getDeskSessionSummary(bearerToken?: string) {
  const passwordConfigured = isAdminPasswordConfigured();
  const user = await getSessionUser(bearerToken).catch(() => null);
  if (user?.email && isAdminEmail(user.email, env("ADMIN_EMAILS") ?? "")) {
    return {
      authorized: true,
      method: "oauth" as const,
      actorLabel: user.email,
      passwordConfigured,
    };
  }
  const deskPrincipal = await verifyDeskSessionCookie();
  if (deskPrincipal) {
    return {
      authorized: true,
      method: "password" as const,
      actorLabel: deskPrincipal.actorLabel,
      passwordConfigured,
    };
  }
  return {
    authorized: false,
    method: null,
    actorLabel: null,
    passwordConfigured,
  };
}
