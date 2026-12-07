import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff, Lock } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast, Toaster } from "sonner";
import { z } from "zod";
import { getAdminDeskSession, unlockAdminDesk } from "@/lib/auth/admin-desk-functions";

function safeAdminPath(value: string | undefined): string {
  if (!value) return "/admin";
  if (!value.startsWith("/admin") || value === "/admin/login") return "/admin";
  if (value.startsWith("//") || value.startsWith("/\\")) return "/admin";
  return value;
}

export const Route = createFileRoute("/admin/login")({
  validateSearch: z.object({
    from: z.string().max(200).optional(),
  }),
  component: AdminDeskLoginPage,
  head: () => ({
    meta: [
      { title: "Sign In · TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
      { name: "theme-color", content: "#1b0d0f" },
    ],
  }),
});

function AdminDeskLoginPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const nextPath = safeAdminPath(search.from);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [passwordConfigured, setPasswordConfigured] = useState(true);

  useEffect(() => {
    let active = true;
    void getAdminDeskSession()
      .then((session) => {
        if (!active) return;
        setPasswordConfigured(session.passwordConfigured);
        if (session.authorized) {
          void navigate({ to: nextPath as "/admin", replace: true });
          return;
        }
        setChecking(false);
      })
      .catch(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [navigate, nextPath]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!password.trim()) {
      setError("Enter the TouchAwards Desk password.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await unlockAdminDesk({ data: { password } });
      toast.success("TouchAwards Desk unlocked.");
      window.location.assign(nextPath);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Invalid TouchAwards Desk password.");
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#1b0d0f] px-4">
        <div
          aria-label="Checking TouchAwards Desk access"
          className="size-8 animate-spin rounded-full border-2 border-[#e5bf68] border-t-transparent"
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#1b0d0f] px-4 py-10 text-[#fff5e4]">
      <Toaster position="top-center" />
      <div className="w-full max-w-sm">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl border border-[#e5bf68]/45 bg-linear-to-br from-[#712125] to-[#35191c] font-display text-lg font-bold tracking-tight text-[#fff5e4] shadow-[0_12px_32px_rgb(0_0_0/45%)]">
            TA
          </div>
          <p className="font-mono text-[11px] font-semibold tracking-[0.22em] text-[#e5bf68] uppercase">
            TouchAwards Desk
          </p>
          <h1 className="mt-1.5 font-display text-3xl text-[#fff5e4]">Admin Sign In</h1>
          <p className="mt-1.5 text-xs text-[#dacbbd]">
            Orders, engraving proofs, delivery dispatch &amp; catalog CMS
          </p>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-4 rounded-2xl border border-[#dfcfb7]/25 bg-[#fffdf8] p-6 text-[#712125] shadow-2xl"
        >
          {!passwordConfigured ? (
            <p
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-950"
            >
              Server desk password is not set yet. Add{" "}
              <code className="font-mono">ADMIN_API_KEY</code> in your environment or sign in with
              an allowlisted <code className="font-mono">ADMIN_EMAILS</code> account below.
            </p>
          ) : null}

          <div>
            <label
              htmlFor="desk-password"
              className="block text-[11px] font-bold tracking-[0.16em] text-[#7e6262] uppercase"
            >
              Desk Password
            </label>
            <div className="relative mt-1.5">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#766860]"
                aria-hidden="true"
              />
              <input
                id="desk-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter admin password"
                autoComplete="current-password"
                autoFocus
                className="min-h-12 w-full rounded-xl border border-[#dfcfb7] bg-[#fbf7ef] pr-11 pl-10 text-sm text-[#712125] placeholder:text-[#766860] focus:border-[#c79a32] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-2.5 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-[#766860] hover:text-[#712125]"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-center text-xs font-medium text-red-800"
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading || !password.trim()}
            className="brass-sheen flex min-h-12 w-full items-center justify-center rounded-xl bg-[#712125] px-4 text-sm font-semibold text-[#fffdf8] transition-colors hover:bg-[#5a171a] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Verifying password…" : "Open TouchAwards Desk"}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#dfcfb7]/80 pt-3 text-xs">
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-[#7e6262] hover:text-[#712125]"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Storefront
            </Link>
            <Link
              to="/login"
              search={{ next: nextPath }}
              className="font-medium text-[#79501e] underline underline-offset-4 hover:text-[#712125]"
            >
              Use staff account login
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
