import { createFileRoute, Link } from "@tanstack/react-router";
import { Eyebrow } from "@/components/ui";
import { BRAND } from "@/lib/brand";
import { canonicalUrl } from "@/lib/seo";

const STEPS = [
  { n: "01", title: "Choose", text: "By occasion, quantity, and budget. Prices are on the page, including the break at 5, 10, 25, and 50." },
  { n: "02", title: "Write", text: "Your lines, your logo, your list of names. The preview is a guide so you can see the weight of the words." },
  { n: "03", title: "Approve", text: "The proof is the contract. We do not engrave before you say the spelling is right." },
  { n: "04", title: "Deliver", text: "Nairobi, upcountry, or collect from the showroom. The date was on the product before you paid." },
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
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <Eyebrow>{BRAND.parent}</Eyebrow>
        <h1 className="mt-2 max-w-3xl font-display text-4xl sm:text-5xl">An awards house that happens to have a shop.</h1>
        <p className="mt-4 max-w-2xl text-ink-soft">
          {BRAND.name} is the awards desk of {BRAND.parent}, beside {BRAND.sister}. Corporate buyers come first: HR, procurement, events, the assistant who cannot afford a misspelled farewell. Schools, clubs, churches, and families use the same proof and the same clock.
        </p>
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <img src="/products/AWD-067-01.webp" alt="Rising Star awards on a studio bench" className="aspect-[4/3] w-full object-cover" />
          <img src="/products/AWD-143.webp" alt="Laurel crystal awards on walnut bases" className="aspect-[4/3] w-full object-cover" />
        </div>
      </section>

      <section className="border-y border-line bg-cream">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-2">
          {STEPS.map((step) => (
            <div key={step.n}>
              <p className="text-xs tracking-widest text-brass">{step.n}</p>
              <h2 className="font-display text-2xl">{step.title}</h2>
              <p className="mt-2 text-sm text-ink-soft">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-3xl">The showroom</h2>
          <p className="mt-3 text-ink-soft">
            {BRAND.address}. {BRAND.hours}. Come and hold a piece if the committee needs to see the weight. Call first if you are bringing a shortlist of more than three, so the blanks are on the table.
          </p>
          <p className="mt-3 text-sm">
            <a className="underline" href={BRAND.maps}>Map</a>
            {" · "}
            <a className="underline" href={`tel:${BRAND.phoneTel}`}>{BRAND.phoneDisplay}</a>
          </p>
          <p className="mt-6 text-sm text-ink-soft">
            We do not publish a client list or a count of awards delivered until those numbers and permissions are real. Kenyan-themed pieces on this site are Kenyan in spirit and design. We do not claim a workshop origin the photographs do not show.
          </p>
        </div>
        <div className="border border-line p-6">
          <h2 className="font-display text-2xl">The other desks</h2>
          <p className="mt-3 text-sm text-ink-soft">
            Gifts that are not awards stay at {BRAND.sister}. The company sits at {BRAND.parent}. This site stays on awards so a procurement officer is not wading through hampers.
          </p>
          <p className="mt-4 text-sm">
            <a className="underline" href={BRAND.sisterUrl}>{BRAND.sister}</a>
            <br />
            <a className="underline" href={BRAND.parentUrl}>{BRAND.parent}</a>
          </p>
          <Link to="/contact" className="mt-6 inline-flex min-h-11 items-center bg-ink px-4 text-sm text-cream">
            Talk to the desk
          </Link>
        </div>
      </section>
    </div>
  );
}
