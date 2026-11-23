import { createFileRoute, Link } from "@tanstack/react-router";
import { Finder } from "@/components/finder";
import { ProductCard } from "@/components/product-card";
import { Eyebrow } from "@/components/ui";
import { ARTICLES, OCCASIONS, PRODUCTS } from "@/lib/catalog";
import { BRAND, waLink } from "@/lib/brand";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const sellers = PRODUCTS.filter((p) => p.best).slice(0, 4);
  const kenyan = PRODUCTS.filter((p) => p.kenyan).slice(0, 3);

  return (
    <div>
      <section
        aria-labelledby="home-hero-title"
        className="grid min-h-[calc(100svh-7.75rem)] border-b border-line lg:min-h-[40rem] lg:grid-cols-[52%_48%]"
      >
        <div className="order-1 flex flex-col justify-center px-4 py-12 sm:px-8 lg:px-12 lg:py-16 xl:px-16">
          <div className="hero-enter max-w-xl">
            <Eyebrow>Corporate awards · Nairobi</Eyebrow>
            <h1
              id="home-hero-title"
              className="mt-5 max-w-[11ch] font-display text-4xl leading-[1.02] tracking-tight sm:text-6xl lg:text-[4.75rem]"
            >
              Recognition people remember.
            </h1>
            <p className="mt-5 font-display text-xl text-brass-deep sm:text-2xl">
              Awards designed to be remembered.
            </p>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-soft sm:text-lg">
              {BRAND.promise} From the first shortlist to the final name, we help you choose with confidence and deliver before the room fills.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/shop"
                className="inline-flex min-h-12 items-center justify-center rounded-lg bg-ink px-6 text-sm font-medium text-cream shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:brightness-110 sm:justify-start"
              >
                Find an award
              </Link>
              <Link
                to="/bulk"
                className="inline-flex min-h-12 items-center justify-center rounded-lg border border-line bg-cream px-6 text-sm font-medium transition-transform duration-200 hover:-translate-y-0.5 hover:border-brass sm:justify-start"
              >
                Request a bulk quote
              </Link>
            </div>

            <ul className="mt-9 grid grid-cols-1 gap-3 border-t border-line pt-5 text-sm text-ink-soft sm:grid-cols-3">
              {[
                "Free proof before production",
                "Delivered for your event date",
                "M-Pesa accepted",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2 leading-snug">
                  <span className="size-1.5 shrink-0 bg-brass" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <figure className="hero-visual order-2 relative min-h-[24rem] overflow-hidden bg-paper-deep lg:min-h-full">
          <img
            src="/products/AWD-067-01.webp"
            alt="Rising Star awards arranged in a row"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/30 via-transparent to-transparent" aria-hidden="true" />
          <figcaption className="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-4 rounded-xl border border-white/30 bg-ink/90 px-4 py-3 text-cream backdrop-blur-sm sm:right-6 sm:bottom-6 sm:left-auto sm:min-w-64">
            <div>
              <p className="text-xs tracking-[0.18em] text-paper-deep uppercase">Featured piece</p>
              <p className="mt-1 font-display text-xl">Rising Star</p>
            </div>
            <Link
              to="/shop/$slug"
              params={{ slug: "rising-star" }}
              className="grid size-11 shrink-0 place-items-center border border-white/35 text-lg transition-colors hover:bg-cream hover:text-ink"
              aria-label="View Rising Star award"
            >
              →
            </Link>
          </figcaption>
        </figure>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl">Find your award in three choices</h2>
        </div>
        <Finder />
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
        <h2 className="font-display text-3xl">Shop by occasion</h2>
        <p className="mt-2 max-w-xl text-ink-soft">
          Corporate first, because that is most of the work. Everyone else has a clear door.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {OCCASIONS.map((occasion, index) => (
            <Link
              key={occasion.id}
              to="/occasion/$slug"
              params={{ slug: occasion.id }}
              className={
                index === 0
                  ? "group relative min-h-64 overflow-hidden rounded-2xl bg-ink shadow-[var(--shadow-border)] sm:col-span-2 lg:col-span-2 lg:row-span-2 lg:min-h-full"
                  : "group relative min-h-52 overflow-hidden rounded-2xl bg-ink shadow-[var(--shadow-border)]"
              }
            >
              <img
                src={occasion.image}
                alt=""
                className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-300 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-ink/45" />
              <div className="relative flex h-full flex-col justify-end p-4 text-cream">
                <h3 className="font-display text-2xl">{occasion.short}</h3>
                <p className="mt-1 text-sm text-paper">{occasion.lede}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="font-display text-3xl">Proven pieces</h2>
          <Link to="/shop" search={{ sort: "best" }} className="text-sm text-brass-deep underline underline-offset-4">
            All awards
          </Link>
        </div>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {sellers.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </section>

      <section className="rounded-none bg-cream">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-4">
          {[
            ["01", "Choose", "Occasion, quantity, budget. Or go straight to a piece you already know."],
            ["02", "Write", "Your text and logo, on a live preview. Read every name."],
            ["03", "Approve", "A free proof by email and WhatsApp. We do not cut before you say yes."],
            ["04", "Deliver", "Produced, checked, and sent to arrive before the event."],
          ].map(([n, title, copy]) => (
            <div key={n} className="rounded-xl border border-line/60 bg-cream px-5 py-6 shadow-[var(--shadow-border)]">
              <p className="text-xs tracking-widest text-brass">{n}</p>
              <h3 className="mt-2 font-display text-2xl">{title}</h3>
              <p className="mt-2 text-sm text-ink-soft">{copy}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2">
        <img
          src="/products/AWD-064-01.webp"
          alt="Engraved metal sail award with a name, year, and a short citation"
          className="w-full rounded-2xl border border-line/60 bg-paper-deep object-contain shadow-[var(--shadow-border)]"
        />
        <div>
          <Eyebrow>The proof</Eyebrow>
          <h2 className="mt-2 font-display text-3xl">You see the exact words before we make anything.</h2>
          <p className="mt-3 text-ink-soft">
            A misspelled name is the failure people remember. The preview on each award is a guide. The proof is the contract. Production starts only after you approve it.
          </p>
          <Link to="/custom" className="mt-5 inline-flex min-h-11 items-center border border-ink px-4 text-sm">
            Upload a logo
          </Link>
        </div>
      </section>

      <section className="mx-4 rounded-2xl bg-ink text-cream sm:mx-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="font-display text-3xl">Running a yearly awards programme?</h2>
            <p className="mt-2 max-w-xl text-sm text-paper-deep">
              Open a conversation for saved logos, repeat orders, quotes, and invoices. Credit terms, if any, follow TouchAwards finance policy.
            </p>
          </div>
          <Link to="/bulk" className="inline-flex min-h-11 items-center bg-brass px-5 text-sm text-cream">
            Open a corporate brief
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <Eyebrow>For Kenya</Eyebrow>
        <h2 className="mt-2 font-display text-3xl">Shapes that belong here</h2>
        <p className="mt-2 max-w-xl text-ink-soft">
          Continent, flag, and highland ridgelines. For visitors, partners, and the people who built something local.
        </p>
        <div className="mt-8 grid gap-8 sm:grid-cols-3">
          {kenyan.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </section>

      <section className="border-y border-line">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
          <div>
            <h2 className="font-display text-2xl">Dates you can use</h2>
            <p className="mt-2 text-sm text-ink-soft">
              Order a stocked blank before 2pm and approve the proof the same day. Nairobi dispatch is the next working day. Upcountry is two to four days after that. Made-to-order crystal is five working days after approval, stone and custom pieces about seven.
            </p>
          </div>
          <div>
            <h3 className="font-display text-2xl">If we are wrong</h3>
            <p className="mt-2 text-sm text-ink-soft">
              Custom engraving is not returnable once you approve the proof. If we miss what you approved, we remake it. Tell us the event date at checkout so we can warn you before you pay.
            </p>
          </div>
          <div>
            <h3 className="font-display text-2xl">Showroom</h3>
            <p className="mt-2 text-sm text-ink-soft">
              {BRAND.address}. {BRAND.hours}. Same building as TouchGift. Come and hold the weight of a piece before you order fifty.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="font-display text-3xl">Before you order</h2>
          <Link to="/inspiration" className="text-sm text-brass-deep underline underline-offset-4">
            All guides
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {ARTICLES.slice(0, 3).map((article) => (
            <Link
              key={article.slug}
              to="/inspiration/$slug"
              params={{ slug: article.slug }}
              className="rounded-2xl border border-line/70 bg-cream p-5 shadow-[var(--shadow-border)] transition-[box-shadow,border-color] hover:border-brass hover:shadow-[var(--shadow-border-hover)]"
            >
              <p className="text-xs text-stone">{article.minutes} min</p>
              <h3 className="mt-2 font-display text-2xl">{article.title}</h3>
              <p className="mt-2 text-sm text-ink-soft">{article.dek}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-line/70 bg-cream px-6 py-8 shadow-[var(--shadow-border)] sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-3xl">Tell us the date. We’ll tell you if we can hit it.</h2>
            <p className="mt-2 text-sm text-ink-soft">Quote, WhatsApp, or a walk-in at Park Towers.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/contact" className="inline-flex min-h-11 items-center bg-ink px-5 text-sm text-cream">
              Request a quote
            </Link>
            <a
              href={waLink("Hello, I need an award. My event date is ")}
              className="inline-flex min-h-11 items-center border border-line px-5 text-sm"
            >
              WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
