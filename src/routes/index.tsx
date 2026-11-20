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
      <section className="grid lg:grid-cols-2">
        <div className="order-1 min-h-80 bg-paper-deep lg:order-2 lg:min-h-[36rem]">
          <img
            src="/products/AWD-067-01.jpeg"
            alt="Rising Star award: a gold figure lifting a star inside a crystal ring"
            className="h-full max-h-[70vh] w-full object-cover object-center lg:max-h-none lg:min-h-[36rem]"
          />
        </div>
        <div className="order-2 flex flex-col justify-center px-4 py-12 sm:px-8 lg:order-1 lg:px-12 lg:py-20">
          <Eyebrow>Touchline Awards · Nairobi</Eyebrow>
          <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">
            Recognition worth remembering.
          </h1>
          <p className="mt-3 font-display text-xl text-brass-deep">Tuzo zinazostahili kukumbukwa.</p>
          <p className="mt-4 max-w-md text-ink-soft">
            {BRAND.promise} Find the right piece in under a minute, approve the exact wording, and know the date before you pay.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/shop" className="inline-flex min-h-11 items-center bg-ink px-5 text-sm text-cream">
              Shop awards
            </Link>
            <Link to="/bulk" className="inline-flex min-h-11 items-center border border-line bg-cream px-5 text-sm">
              Get a bulk quote
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-4 gap-y-2 text-sm text-ink-soft">
            <li>Free proof before production</li>
            <li>Delivered by your event date</li>
            <li>M-Pesa accepted</li>
          </ul>
        </div>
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
                  ? "group relative min-h-64 overflow-hidden bg-ink sm:col-span-2 lg:col-span-2 lg:row-span-2 lg:min-h-full"
                  : "group relative min-h-52 overflow-hidden bg-ink"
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

      <section className="bg-cream">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-4">
          {[
            ["01", "Choose", "Occasion, quantity, budget. Or go straight to a piece you already know."],
            ["02", "Write", "Your text and logo, on a live preview. Read every name."],
            ["03", "Approve", "A free proof by email and WhatsApp. We do not cut before you say yes."],
            ["04", "Deliver", "Produced, checked, and sent to arrive before the event."],
          ].map(([n, title, copy]) => (
            <div key={n}>
              <p className="text-xs tracking-widest text-brass">{n}</p>
              <h3 className="mt-2 font-display text-2xl">{title}</h3>
              <p className="mt-2 text-sm text-ink-soft">{copy}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2">
        <img
          src="/products/AWD-064-01.jpeg"
          alt="Engraved metal sail award with a name, year, and a short citation"
          className="w-full bg-paper-deep object-contain"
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

      <section className="bg-ink text-cream">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="font-display text-3xl">Running a yearly awards programme?</h2>
            <p className="mt-2 max-w-xl text-sm text-paper-deep">
              Open a conversation for saved logos, repeat orders, quotes, and invoices. Credit terms, if any, follow Touchline’s finance policy.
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
              className="border border-line bg-cream p-5 hover:border-brass"
            >
              <p className="text-xs text-stone">{article.minutes} min</p>
              <h3 className="mt-2 font-display text-2xl">{article.title}</h3>
              <p className="mt-2 text-sm text-ink-soft">{article.dek}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 border border-line bg-cream px-6 py-8 sm:flex-row sm:items-center">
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
