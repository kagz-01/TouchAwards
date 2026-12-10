import { createFileRoute } from "@tanstack/react-router";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { QuoteForm } from "@/components/quote-form";
import { BackLink, Eyebrow } from "@/components/ui";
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
    <div>
      <section className="hero-obsidian-stage border-b border-[#e5bf68]/20 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-6xl">
          <div className="mb-4">
            <BackLink
              to="/shop"
              label="Back to shop"
              className="border-white/25 bg-white/10 text-[#fff8eb] hover:border-[#e5bf68]"
            />
          </div>
          <p className="font-mono text-xs tracking-[0.18em] text-[#f2d58e] uppercase">
            Nairobi Awards Desk
          </p>
          <h1 className="mt-2 font-display text-3xl text-[#fff8eb] sm:text-5xl">
            Tell us your ceremony date first.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#fff8eb]/80 sm:text-base">
            Written quotes return within one working day. If your event is inside a week, message on
            WhatsApp directly—that is the live channel our proof desk monitors.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(CONTACT_BUSINESS_SCHEMA) }}
        />
        <div>
          <Eyebrow>Direct channels</Eyebrow>
          <h2 className="mt-2 font-display text-3xl">Reach the desk or visit Park Towers</h2>
          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            <a
              href={waLink(WHATSAPP_ENQUIRY_TEMPLATE)}
              className="spotlight-card rounded-2xl border border-brass/40 bg-cream p-4 shadow-(--shadow-border) transition-colors hover:border-brass"
            >
              <dt className="flex items-center gap-2 font-mono text-xs text-brass-deep uppercase">
                <MessageCircle className="size-4" aria-hidden="true" />
                WhatsApp (Fastest)
              </dt>
              <dd className="mt-2 font-medium text-ink">{BRAND.phoneDisplay}</dd>
            </a>
            <a
              href={`tel:${BRAND.phoneTel}`}
              className="spotlight-card rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) transition-colors hover:border-brass"
            >
              <dt className="flex items-center gap-2 font-mono text-xs text-stone uppercase">
                <Phone className="size-4 text-brass-deep" aria-hidden="true" />
                Direct phone
              </dt>
              <dd className="mt-2 font-medium text-ink">{BRAND.phoneDisplay}</dd>
            </a>
            <a
              href={`mailto:${BRAND.email}`}
              className="spotlight-card rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) transition-colors hover:border-brass"
            >
              <dt className="flex items-center gap-2 font-mono text-xs text-stone uppercase">
                <Mail className="size-4 text-brass-deep" aria-hidden="true" />
                Email &amp; RFQ
              </dt>
              <dd className="mt-2 break-all font-medium text-ink">{BRAND.email}</dd>
            </a>
            <a
              href={BRAND.maps}
              className="spotlight-card rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) transition-colors hover:border-brass"
            >
              <dt className="flex items-center gap-2 font-mono text-xs text-stone uppercase">
                <MapPin className="size-4 text-brass-deep" aria-hidden="true" />
                CBD Showroom
              </dt>
              <dd className="mt-2 text-sm text-ink">
                {BRAND.address}
                <span className="mt-1 block text-xs text-stone">{BRAND.hours}</span>
              </dd>
            </a>
          </dl>
        </div>

        <div className="rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border) sm:p-6">
          <QuoteForm />
        </div>
      </div>
    </div>
  );
}
