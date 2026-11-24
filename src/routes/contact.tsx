import { createFileRoute } from "@tanstack/react-router";
import { QuoteForm } from "@/components/quote-form";
import { Eyebrow } from "@/components/ui";
import { BRAND, waLink, WHATSAPP_ENQUIRY_TEMPLATE } from "@/lib/brand";
import { canonicalUrl, serializeJsonLd } from "@/lib/seo";

const CONTACT_BUSINESS_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Store",
  name: BRAND.name,
  parentOrganization: {
    "@type": "Organization",
    name: BRAND.parent,
    url: BRAND.parentUrl,
  },
  url: canonicalUrl("/"),
  telephone: BRAND.phoneTel,
  email: BRAND.email,
  address: {
    "@type": "PostalAddress",
    streetAddress: "Park Towers, Utalii Street",
    addressLocality: "Nairobi",
    addressCountry: "KE",
  },
  areaServed: {
    "@type": "Country",
    name: "Kenya",
  },
};

export const Route = createFileRoute("/contact")({
  component: ContactPage,
  head: () => ({
    meta: [
      { title: "Contact TouchAwards Nairobi | Quotes & Showroom" },
      {
        name: "description",
        content:
          "Contact TouchAwards in Nairobi for trophy quotes, engraving questions or delivery planning. Call, WhatsApp, email or visit the Park Towers showroom.",
      },
    ],
    links: [{ rel: "canonical", href: canonicalUrl("/contact") }],
  }),
});

function ContactPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(CONTACT_BUSINESS_SCHEMA) }}
      />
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
              <a className="underline" href={waLink(WHATSAPP_ENQUIRY_TEMPLATE)}>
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
