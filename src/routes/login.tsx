import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button, Eyebrow } from "@/components/ui";
import { GROK_PROVIDERS, authEnabled, signIn } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

export const Route = createFileRoute("/login")({
  component: AdminLoginPage,
  head: () => ({
    meta: [
      { title: "Admin sign in · TouchAwards" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminLoginPage() {
  const { user, isPending } = useCurrentUserState();
  const [busyProvider, setBusyProvider] = useState("");
  const [error, setError] = useState("");

  async function beginSignIn(providerId: string) {
    setBusyProvider(providerId);
    setError("");
    try {
      await signIn(providerId, { callbackURL: "/admin/payments" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign-in could not be completed.");
      setBusyProvider("");
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <Eyebrow>Touch Line Ltd · staff</Eyebrow>
      <h1 className="mt-2 font-display text-4xl">Admin sign in</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        Use your verified staff account to access payment and order records.
      </p>
      {!authEnabled ? (
        <p role="alert" className="mt-6 border border-brass bg-cream p-4 text-sm">
          Admin sign-in is not enabled for this deployment. Configure the production auth provider
          and an ADMIN_EMAILS allowlist before accessing payment records.
        </p>
      ) : isPending ? (
        <p className="mt-6 text-sm text-stone">Checking your sign-in…</p>
      ) : user ? (
        <div className="mt-6 border border-line bg-cream p-4">
          <p className="text-sm">
            Signed in as {user.primaryEmail ?? user.displayName ?? "your account"}.
          </p>
          <p className="mt-2 text-sm text-ink-soft">
            Access is limited to verified email addresses in the admin allowlist.
          </p>
          <Link
            to="/admin/payments"
            className="mt-4 inline-flex min-h-11 items-center bg-ink px-4 text-sm text-cream"
          >
            Open payment dashboard
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-3">
          {GROK_PROVIDERS.map((provider) => (
            <Button
              key={provider.providerId}
              disabled={Boolean(busyProvider)}
              onClick={() => void beginSignIn(provider.providerId)}
            >
              {busyProvider === provider.providerId
                ? "Opening secure sign in…"
                : `Continue with ${provider.label}`}
            </Button>
          ))}
          {error ? (
            <p role="alert" className="text-sm text-brass-deep">
              {error}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
