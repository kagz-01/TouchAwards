import { createFileRoute } from "@tanstack/react-router";
import { QuoteForm } from "@/components/quote-form";
import { Eyebrow } from "@/components/ui";
import { BRAND, waLink } from "@/lib/brand";

export const Route = createFileRoute("/contact")({
  component: ContactPage,
  head: () => ({
    meta: [{ title: "Contact · Touchline Awards" }],
  }),
});

function ContactPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2">
      <div>
        <Eyebrow>Contact</Eyebrow>
        <h1 className="mt-2 font-display text-4xl">Tell us the date first.</h1>
        <p className="mt-4 text-ink-soft">
          A quote comes back within one working day. If the ceremony is inside a week, skip the form and use WhatsApp — that is the channel the desk watches.
        </p>
        <dl className="mt-8 grid gap-4 text-sm">
          <div>
            <dt className="text-stone">WhatsApp</dt>
            <dd>
              <a className="underline" href={waLink("Hello Touchline Awards, I need a quote.")}>
                {BRAND.phoneDisplay}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-stone">Phone</dt>
            <dd>
              <a className="underline" href={`tel:${BRAND.phoneTel}`}>{BRAND.phoneDisplay}</a>
            </dd>
          </div>
          <div>
            <dt className="text-stone">Email</dt>
            <dd>
              <a className="underline" href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
            </dd>
          </div>
          <div>
            <dt className="text-stone">Showroom</dt>
            <dd>
              {BRAND.address}
              <br />
              {BRAND.hours}
              <br />
              <a className="underline" href={BRAND.maps}>Open the map</a>
            </dd>
          </div>
        </dl>
      </div>
      <QuoteForm />
    </div>
  );
}
