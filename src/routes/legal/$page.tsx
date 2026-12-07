import { createFileRoute, Link } from "@tanstack/react-router";
import { BackLink } from "@/components/ui";

const PAGES: Record<string, { title: string; paras: string[] }> = {
  terms: {
    title: "Terms of sale",
    paras: [
      "This is a working draft for Touchline Branding Limited, trading here as TouchAwards. It is not the binding version until our lawyer has reviewed it. Do not treat it as legal advice.",
      "An order is an offer to buy the pieces described, with the engraving in the proof you approve. We may decline an order we cannot make by the date, or that we cannot engrave cleanly.",
      "The price is the price shown at checkout, in Kenya shillings, at the quantity you ordered. Codes EARLY10 and WELCOME5 reduce the goods total by the rate stated on the help page. One code at a time.",
      "Orders of KSh 50,000 and above require a 50% deposit before engraving. The balance is due before dispatch. We do not offer credit terms on this site.",
      "Until a Paybill or card acquirer is connected, placing an order records it on your device and tells the desk how you intend to pay. It is not itself a completed payment.",
      "You are responsible for the spelling you approve. We are responsible for matching that proof.",
    ],
  },
  privacy: {
    title: "Privacy",
    paras: [
      "This draft is a prompt for a proper notice under Kenya’s Data Protection Act, not the finished notice. Have it checked before the site takes live orders.",
      "The shop stores your cart, orders, quotes, and engraving text in this browser, on this device. We do not run an account, and we do not send that store to a server from this preview.",
      "When the desk is live, a quote or order will include the name, phone, email, organisation, and optional KRA PIN you typed, plus the names you asked us to engrave. Those names are the point of the product. We use them to make the award, send the proof, and deliver it.",
      "A logo you upload for the preview stays in the browser as part of the order. Do not upload a mark you do not have the right to use.",
      "WhatsApp, if you choose it, is a separate conversation with the desk. Payment providers, when connected, will have their own notices.",
      "To ask what we hold once orders are live, write to info@touchgiftshop.co.ke.",
    ],
  },
  returns: {
    title: "Returns and remakes",
    paras: [
      "Draft, pending legal review. The principle we are willing to stand behind is already on the product pages.",
      "Engraved awards are made to your wording. After you approve the proof, they are not returnable because the occasion changed or the recipient would have preferred a different shape.",
      "If we engrave anything other than the approved proof, we remake the piece at our cost.",
      "If a piece arrives broken, write or WhatsApp within five days with a photograph of the damage and the packaging. We replace it. A delay that we caused against a date we confirmed in writing is handled the same way: we make it right, or we refund the deposit if the moment has passed and a remake is useless.",
      "A date you acknowledged as too soon is not a date we guaranteed.",
    ],
  },
};

export const Route = createFileRoute("/legal/$page")({
  component: LegalPage,
  head: ({ params }) => ({
    meta: [
      { title: `${PAGES[params.page]?.title ?? "Legal"} · TouchAwards` },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function LegalPage() {
  const { page } = Route.useParams();
  const doc = PAGES[page];
  if (!doc) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="font-display text-3xl">That page is not drafted.</h1>
        <p className="mt-4 text-sm">
          <Link to="/legal/$page" params={{ page: "terms" }} className="underline">
            Terms
          </Link>
          {" · "}
          <Link to="/legal/$page" params={{ page: "privacy" }} className="underline">
            Privacy
          </Link>
          {" · "}
          <Link to="/legal/$page" params={{ page: "returns" }} className="underline">
            Returns
          </Link>
        </p>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <BackLink to="/help" label="Back to help" className="mb-5" />
      <p className="text-xs tracking-widest text-brass uppercase">Draft for counsel</p>
      <h1 className="mt-2 font-display text-4xl">{doc.title}</h1>
      <div className="mt-6 grid gap-4">
        {doc.paras.map((paragraph) => (
          <p key={paragraph.slice(0, 40)} className="text-sm leading-relaxed text-ink-soft">
            {paragraph}
          </p>
        ))}
      </div>
    </article>
  );
}
