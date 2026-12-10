import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown, MessageCircle } from "lucide-react";
import { BackLink } from "@/components/ui";
import { BRAND, waLink } from "@/lib/brand";
import { canonicalUrl } from "@/lib/seo";

const SECTIONS: { id: string; title: string; body: string[] }[] = [
  {
    id: "delivery",
    title: "Delivery and timelines",
    body: [
      "The date on the product page is the one to trust. It counts a proof, then production, then the road.",
      "Order before 2pm and the proof is the same working day. After 2pm, the proof is the next working day. You approve it before anything is engraved.",
      "Stocked blanks are marked on the piece. They are the short clock. Crystal is about five working days after approval. Stone and fully custom pieces are about seven.",
      "Nairobi delivery adds one working day after the piece is ready. Upcountry adds three. Collection from Park Towers adds none. Crystal going upcountry should not be promised for the morning of the event.",
      "If your ceremony is earlier than the estimate, the cart says so. You can still place the order, but only after you acknowledge the risk. We would rather change the piece than miss the photograph — say so on WhatsApp before you pay.",
    ],
  },
  {
    id: "proof",
    title: "Proofs and changes",
    body: [
      "Every engraved order gets a proof: the piece, the lines, and every name. On this site the proof opens as soon as you place the order, and it is stored on this device.",
      "Approve it, or send it back with the change in writing. Production starts only after approval.",
      "Read names out loud. Double spaces and a missing letter are the usual failures, not the material.",
      "If we engrave something other than the proof you approved, we remake it. If the proof was wrong and you approved it, the piece is yours.",
    ],
  },
  {
    id: "size",
    title: "Size",
    body: [
      "Most photographs show the same design at three heights: Compact, Classic, and Statement. Classic is the centre piece. Compact is shorter. Statement is the tallest.",
      "Prices move with that scale. We do not print millimetres we have not measured onto the page. The proof confirms the size before we cut.",
      "A long citation needs a plaque. A name and four words are happier on crystal. If the line does not fit the limit on the product, shorten the slogan, never the name.",
    ],
  },
  {
    id: "care",
    title: "Care",
    body: [
      "Dust crystal and glass with a dry, soft cloth. Skip household glass cleaner and anything abrasive. Fingerprints on black acrylic come off with the same dry cloth, not a wet one.",
      "Wood and shields prefer a dry room. Long sun on a windowsill fades a timber base.",
      "Do not soak any piece, and do not stack crystal face to face in a cupboard. The presentation box is the storage, not just the unboxing.",
    ],
  },
  {
    id: "payment",
    title: "Payment",
    body: [
      "We accept M-Pesa, Visa/Mastercard via Paystack, and invoice-backed LPO orders for verified organisations.",
      "Orders from KSh 50,000 take a 50% deposit before engraving. The balance is due before dispatch. Credit accounts are not offered here.",
      "Codes EARLY10 and WELCOME5 are the launch reductions. They apply to the goods total, not as a second discount on top of each other — enter one.",
    ],
  },
  {
    id: "returns",
    title: "Returns",
    body: [
      "An engraved award is made for one person. Once you approve the proof, it is not returnable because you changed your mind.",
      "If the fault is ours — we missed the approved wording, or the piece arrives damaged — tell us within five days of delivery, with a photograph. We remake or replace. We do not argue about a chip that is visible in the photo.",
      "The full draft is on the returns page, and it still needs our lawyer’s pass before it is the binding version.",
    ],
  },
];

export const Route = createFileRoute("/help")({
  component: HelpPage,
  head: () => ({
    meta: [
      { title: "Trophy Orders, Engraving & Delivery Help | TouchAwards" },
      {
        name: "description",
        content:
          "Answers on award delivery times, engraving proofs, sizing, payment, returns and care. Contact TouchAwards in Nairobi if you need help with an order.",
      },
    ],
    links: [{ rel: "canonical", href: canonicalUrl("/help") }],
  }),
});

function HelpPage() {
  return (
    <div>
      <section className="hero-obsidian-stage border-b border-[#e5bf68]/20 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-4xl">
          <p className="font-mono text-xs tracking-[0.18em] text-[#f2d58e] uppercase">
            Help &amp; workshop policy
          </p>
          <h1 className="mt-2 font-display text-3xl text-[#fff8eb] sm:text-5xl">
            Dates, proofs, and what happens if we are wrong.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#fff8eb]/80 sm:text-base">
            If the answer is not below, WhatsApp is the desk channel we monitor live. {BRAND.hours}.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href={waLink("Hello TouchAwards, I have a question about an order.")}
              className="brass-sheen inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#c79a32] px-5 text-sm font-semibold text-[#230c0f] hover:bg-[#d8ab43]"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              WhatsApp the desk
            </a>
            <nav className="flex flex-wrap gap-1.5" aria-label="Help topics">
              {SECTIONS.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="inline-flex min-h-9 items-center rounded-full border border-white/20 bg-white/6 px-3 font-mono text-[11px] text-[#fff8eb] hover:border-[#e5bf68]"
                >
                  {s.title}
                </a>
              ))}
            </nav>
          </div>
        </div>
      </section>

      <div className="surface-bar sticky top-[var(--site-header-height,56px)] z-30 border-b border-line/65 px-4 py-2 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
          <BackLink to="/shop" label="Shop" className="min-h-9 shrink-0 px-3 text-xs" />
          <nav
            aria-label="Help quick topics"
            className="no-scrollbar flex min-w-0 items-center gap-1.5 overflow-x-auto"
          >
            {SECTIONS.map((s) => (
              <a
                key={`sticky-${s.id}`}
                href={`#${s.id}`}
                className="surface-card inline-flex min-h-8 shrink-0 items-center rounded-full border border-line/75 px-3 text-xs font-medium text-ink transition-colors hover:border-brass"
              >
                {s.title.split(" ")[0]}
              </a>
            ))}
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="grid gap-3">
          {SECTIONS.map((section) => (
            <details
              key={section.id}
              id={section.id}
              className="group scroll-mt-32 rounded-2xl border border-line bg-cream px-5 py-3 shadow-(--shadow-border)"
              open={section.id === "delivery"}
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-display text-xl marker:hidden">
                <span>{section.title}</span>
                <ChevronDown
                  className="size-4 shrink-0 text-brass-deep transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="grid gap-3 border-t border-line/60 pt-3 pb-3">
                {section.body.map((paragraph) => (
                  <p key={paragraph.slice(0, 32)} className="text-sm leading-relaxed text-ink-soft">
                    {paragraph}
                  </p>
                ))}
              </div>
            </details>
          ))}
        </div>
        <p className="mt-8 flex flex-wrap items-center gap-4 text-sm text-ink-soft">
          <Link to="/legal/$page" params={{ page: "returns" }} className="underline hover:text-ink">
            Returns draft
          </Link>
          <Link to="/legal/$page" params={{ page: "terms" }} className="underline hover:text-ink">
            Terms draft
          </Link>
          <Link to="/contact" className="underline hover:text-ink">
            Ask for a quote
          </Link>
        </p>
      </div>
    </div>
  );
}
