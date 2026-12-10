import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, MapPin, Phone } from "lucide-react";
import { BackLink, Eyebrow } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { canonicalUrl } from "@/lib/seo";

const STEPS = [
  {
    n: "01",
    title: "Choose",
    text: "By occasion, quantity, and budget. Prices sit transparently on the page, including volume breaks at 5, 10, 25, and 50.",
  },
  {
    n: "02",
    title: "Write",
    text: "Your lines, your crest, your spreadsheet roster. Live preview shows the balance before formal proofing.",
  },
  {
    n: "03",
    title: "Approve",
    text: "The proof is the contract. Nothing touches glass, crystal, or brass until you confirm the spelling.",
  },
  {
    n: "04",
    title: "Deliver",
    text: "Nairobi CBD pickup at Park Towers, city courier, or upcountry dispatch timed cleanly to your ceremony.",
  },
];

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => ({
    meta: [
      { title: "About TouchAwards | Award Showroom in Nairobi" },
      {
        name: "description",
        content:
          "Meet TouchAwards, the Nairobi awards desk of Touchline Branding Limited. Learn how award selection, proof approval, engraving and showroom visits work.",
      },
    ],
    links: [{ rel: "canonical", href: canonicalUrl("/about") }],
  }),
});

function AboutPage() {
  return (
    <div>
      <section className="hero-obsidian-stage relative overflow-hidden border-b border-[#e5bf68]/20 px-4 py-10 sm:px-6 sm:py-14">
        <div
          className="hero-obsidian-grid pointer-events-none absolute inset-0 opacity-45"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto max-w-6xl">
          <div className="mb-4">
            <BackLink
              to="/shop"
              label="Back to shop"
              className="border-white/25 bg-white/10 text-[#fff8eb] hover:border-[#e5bf68]"
            />
          </div>
          <p className="font-mono text-xs tracking-[0.18em] text-[#f2d58e] uppercase">
            {BRAND.parent}
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-3xl text-[#fff8eb] sm:text-5xl">
            An awards house that happens to have a shop.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#fff8eb]/82 sm:text-base">
            {BRAND.name} is the awards desk of {BRAND.parent}, beside {BRAND.sister}. Corporate
            buyers come first—HR, procurement, events—alongside schools, clubs, churches, and
            families working under the same proof and deadline clock.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#fbf7ef] p-3">
              <img
                src="/products/AWD-067-01.webp"
                alt="Rising Star awards on a studio bench"
                className="aspect-4/3 w-full object-contain"
              />
            </div>
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#fbf7ef] p-3">
              <img
                src="/products/AWD-143.webp"
                alt="Laurel crystal awards on walnut bases"
                className="aspect-4/3 w-full object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-cream">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-12 sm:px-6 md:grid-cols-2">
          {STEPS.map((step) => (
            <div
              key={step.n}
              className="spotlight-card rounded-2xl border border-line bg-paper p-5 shadow-(--shadow-border)"
            >
              <p className="font-mono text-xs tracking-widest text-brass-deep">{step.n}</p>
              <h2 className="mt-1 font-display text-2xl">{step.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2">
        <div>
          <Eyebrow>Nairobi CBD</Eyebrow>
          <h2 className="mt-2 font-display text-3xl">The showroom at Park Towers</h2>
          <p className="mt-3 text-ink-soft">
            {BRAND.address}. {BRAND.hours}. Come and hold a piece if the committee needs to feel the
            weight. Call first if you are bringing a shortlist of more than three, so the blanks are
            laid out on the table.
          </p>
          <div className="mt-5 flex flex-wrap gap-3 text-sm">
            <a
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-cream px-4 font-medium text-ink hover:border-brass"
              href={BRAND.maps}
            >
              <MapPin className="size-4 text-brass-deep" aria-hidden="true" />
              Open map
            </a>
            <a
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-cream px-4 font-medium text-ink hover:border-brass"
              href={`tel:${BRAND.phoneTel}`}
            >
              <Phone className="size-4 text-brass-deep" aria-hidden="true" />
              {BRAND.phoneDisplay}
            </a>
          </div>
          <p className="mt-6 text-sm text-ink-soft">
            We do not publish synthetic client rosters or inflated volume counters. Kenyan-inspired
            designs celebrate familiar emblems while product specs reflect photographed pieces.
          </p>
        </div>
        <div className="spotlight-card flex flex-col justify-between rounded-2xl border border-line bg-cream p-6 shadow-(--shadow-border)">
          <div>
            <h2 className="font-display text-2xl">The wider Touchline ecosystem</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              Corporate hampers and apparel stay at {BRAND.sister}. Full fabrication &amp; signage
              sits at {BRAND.parent}. TouchAwards keeps procurement focused strictly on trophies,
              plaques, and proofs.
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm font-medium">
              <a
                className="underline decoration-line underline-offset-4 hover:decoration-brass"
                href={BRAND.sisterUrl}
              >
                {BRAND.sister}
              </a>
              <a
                className="underline decoration-line underline-offset-4 hover:decoration-brass"
                href={BRAND.parentUrl}
              >
                {BRAND.parent}
              </a>
            </div>
          </div>
          <Link
            to="/contact"
            className="brass-sheen mt-6 inline-flex min-h-11 w-fit items-center gap-2 rounded-xl bg-ink px-5 text-sm font-medium text-cream"
          >
            Talk to the awards desk <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
