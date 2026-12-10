import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { QuoteForm } from "@/components/quote-form";
import { BackLink, Button, Eyebrow, Field, TextInput } from "@/components/ui";
import { getProduct, lineTotal } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import { blankEngraving, useShop, useShopReady } from "@/lib/store";
import { canonicalUrl } from "@/lib/seo";
import { kes } from "@/lib/utils";

const SEASONS = [
  {
    title: "Prize-giving",
    when: "Start of the last month of term",
    note: "Names in a sheet, not a coach’s notebook on the final Friday.",
  },
  {
    title: "Sports day",
    when: "When the heats are drawn",
    note: "Keep a few blank discs for a final you did not predict.",
  },
  {
    title: "Graduation",
    when: "Three weeks out",
    note: "Crystal wants the proof approved, then about five working days.",
  },
  {
    title: "Tournament weekend",
    when: "When the fixtures go out",
    note: "Podium pieces plus a participation run, one design family.",
  },
];

export const Route = createFileRoute("/schools")({
  component: SchoolsPage,
  head: () => ({
    meta: [
      { title: "School & Sports Awards in Nairobi | TouchAwards" },
      {
        name: "description",
        content:
          "Plan trophies for prize-giving, graduation and sports day. Choose ready-made school packs, add recipient names, and request a quote for your team or school.",
      },
    ],
    links: [{ rel: "canonical", href: canonicalUrl("/schools") }],
  }),
});

function SchoolsPage() {
  const { products, packs } = useCatalog();
  const navigate = useNavigate();
  const ready = useShopReady();
  const addLine = useShop((s) => s.addLine);
  const reminder = useShop((s) => s.reminder);
  const setReminder = useShop((s) => s.setReminder);
  const [email, setEmail] = useState("");

  return (
    <div>
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        <BackLink to="/shop" label="Back to shop" />
      </div>
      <section className="grid lg:grid-cols-2">
        <div className="bg-paper-deep">
          <img
            src="/products/AWD-231.webp"
            alt="Wooden star plaques in three sizes"
            className="h-72 w-full object-contain sm:h-96 lg:min-h-96"
          />
        </div>
        <div className="flex flex-col justify-center px-4 py-10 sm:px-10">
          <Eyebrow>Schools and sports</Eyebrow>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl">
            School and sports awards, ready for the big day.
          </h1>
          <p className="mt-4 max-w-md text-ink-soft">
            Choose trophies for prize-giving, graduation or sports day. Add a list of names and keep
            the award style consistent across the hall.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/shop"
              search={{ occasion: "school" }}
              className="inline-flex min-h-11 items-center rounded-xl bg-ink px-4 text-sm font-medium text-cream"
            >
              School awards
            </Link>
            <Link
              to="/shop"
              search={{ occasion: "sports" }}
              className="inline-flex min-h-11 items-center rounded-xl border border-line bg-cream px-4 text-sm font-medium hover:border-brass"
            >
              Sports awards
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="font-display text-3xl">Packs with the quantities already chosen</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {packs.map((pack) => {
            const total = pack.items.reduce((sum, item) => {
              const piece = getProduct(item.slug, products);
              return piece ? sum + lineTotal(piece, item.qty, "classic", []) : sum;
            }, 0);
            const totalPieces = pack.items.reduce((sum, item) => sum + item.qty, 0);
            return (
              <article
                key={pack.id}
                className="flex flex-col rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-2xl">{pack.title}</h3>
                  <span className="shrink-0 rounded-full border border-line bg-paper px-3 py-1 text-xs font-medium tabular-nums">
                    {totalPieces} awards
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink-soft">{pack.blurb}</p>
                <ul className="mt-3 grid gap-1 text-sm text-ink-soft">
                  {pack.items.map((item) => (
                    <li key={item.note}>
                      {item.qty} × {getProduct(item.slug, products)?.name} · {item.note}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 mt-4">
                  <p className="font-display text-2xl tabular-nums">{kes(total)}</p>
                  <Button
                    type="button"
                    className="rounded-xl"
                    variant="brass"
                    onClick={() => {
                      for (const item of pack.items) {
                        const piece = getProduct(item.slug, products);
                        if (!piece) continue;
                        addLine({
                          slug: item.slug,
                          qty: item.qty,
                          sizeId: piece.sized ? "classic" : undefined,
                          engraving: { ...blankEngraving(), lines: ["", item.note, ""] },
                          names: [],
                          addons: [],
                        });
                      }
                      toast.success("Pack added to cart — edit names before checkout.", {
                        action: {
                          label: "View cart",
                          onClick: () => void navigate({ to: "/cart" }),
                        },
                      });
                    }}
                  >
                    Add pack to cart
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
        <Link to="/bulk" className="mt-6 inline-block text-sm underline">
          Paste a class or team list
        </Link>
      </section>

      <section className="border-t border-line bg-cream">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl">When to order</h2>
            <ul className="mt-4 grid gap-4">
              {SEASONS.map((season) => (
                <li key={season.title}>
                  <p className="font-display text-xl">{season.title}</p>
                  <p className="text-sm text-brass-deep">{season.when}</p>
                  <p className="text-sm text-ink-soft">{season.note}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-2xl">A reminder on this device</h2>
            <p className="mt-2 text-sm text-ink-soft">
              We do not send mail from this preview. Leave an address here and it stays in the
              browser for the next time you open the desk.
            </p>
            {ready && reminder ? (
              <p className="mt-4 text-sm">Saved for {reminder}.</p>
            ) : (
              <form
                className="mt-4 flex flex-col gap-3 sm:flex-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!email.includes("@")) {
                    toast.error("Use a real email address.");
                    return;
                  }
                  setReminder(email.trim());
                  toast.success("Saved on this device.");
                }}
              >
                <Field label="Email">
                  <TextInput
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </Field>
                <Button type="submit" className="sm:mt-7">
                  Save
                </Button>
              </form>
            )}
            <div className="mt-8">
              <QuoteForm interest="School or sports pack" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
