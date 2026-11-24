import { createFileRoute, Link } from "@tanstack/react-router";
import { Eyebrow } from "@/components/ui";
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
      "The ways we will take payment are M-Pesa, card, and invoice for an organisation. Until the Paybill is approved, this site records the order and the method. It does not send an STK push and it does not charge a card. We confirm the amount with you on WhatsApp or by invoice.",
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
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Eyebrow>Help</Eyebrow>
      <h1 className="mt-2 font-display text-4xl">Dates, proofs, and what happens if we are wrong.</h1>
      <p className="mt-4 text-ink-soft">
        If the answer is not here, WhatsApp is the channel we actually watch. {BRAND.hours}.
      </p>
      <a href={waLink("Hello TouchAwards, I have a question about an order.")} className="mt-4 inline-flex min-h-11 items-center bg-ink px-4 text-sm text-cream">
        WhatsApp the desk
      </a>
      <div className="mt-10 grid gap-3">
        {SECTIONS.map((section) => (
          <details key={section.id} id={section.id} className="border border-line bg-cream px-4 py-3" open={section.id === "delivery"}>
            <summary className="min-h-11 cursor-pointer font-display text-xl">{section.title}</summary>
            <div className="grid gap-3 pb-3">
              {section.body.map((paragraph) => (
                <p key={paragraph.slice(0, 32)} className="text-sm text-ink-soft leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>
          </details>
        ))}
      </div>
      <p className="mt-8 text-sm">
        <Link to="/legal/$page" params={{ page: "returns" }} className="underline">
          Returns draft
        </Link>
        {" · "}
        <Link to="/legal/$page" params={{ page: "terms" }} className="underline">
          Terms draft
        </Link>
        {" · "}
        <Link to="/contact" className="underline">
          Ask for a quote
        </Link>
      </p>
    </div>
  );
}
