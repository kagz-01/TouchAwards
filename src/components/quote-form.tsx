import { useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, Mail, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { BRAND, waLink } from "@/lib/brand";
import { submitQuoteRequest } from "@/lib/quotes/functions";
import { Button, Field, TextArea, TextInput } from "@/components/ui";

export function QuoteForm({
  interest = "",
  context = "",
}: {
  interest?: string;
  context?: string;
}) {
  const [sent, setSent] = useState<{ id: string; summary: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    organisation: "",
    name: "",
    phone: "",
    email: "",
    quantity: "",
    eventDate: "",
    budget: "",
    interest,
    message: "",
  });

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error("Name and phone, so we can actually reply.");
      return;
    }
    const summary = [
      context && `Request details:\n${context}`,
      form.organisation && `Organisation: ${form.organisation}`,
      `Contact: ${form.name}`,
      `Phone: ${form.phone}`,
      form.email && `Email: ${form.email}`,
      form.quantity && `Quantity: ${form.quantity}`,
      form.eventDate && `Event: ${form.eventDate}`,
      form.budget && `Budget: ${form.budget}`,
      form.interest && `Interested in: ${form.interest}`,
      form.message && form.message,
    ]
      .filter(Boolean)
      .join("\n");
    setIsSubmitting(true);
    try {
      const request = await submitQuoteRequest({ data: { ...form, context } });
      setSent({ id: request.id, summary });
      toast.success("Quote request saved to the TouchAwards order desk.");
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "The quote request could not be saved.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (sent) {
    const message = `Quote ${sent.id}\n${sent.summary}`;
    const emailHref = `mailto:${BRAND.email}?subject=${encodeURIComponent(
      `TouchAwards quote ${sent.id}`,
    )}&body=${encodeURIComponent(message)}`;
    return (
      <div className="rounded-xl border border-line bg-paper p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brass-deep" />
          <div>
            <p className="font-display text-2xl">Request saved</p>
            <p className="mt-1 text-xs font-medium tracking-wide text-stone">{sent.id}</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-ink-soft">
          Saved to {BRAND.name}&apos;s order desk for follow-up. It has not been sent by WhatsApp or
          email; review the message before choosing either option.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={waLink(message)}
            className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-cream transition-colors hover:bg-ink-soft"
          >
            <MessageCircle className="size-4" />
            WhatsApp
          </a>
          <a
            href={emailHref}
            className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-line bg-cream px-4 text-sm font-medium transition-colors hover:border-brass"
          >
            <Mail className="size-4" />
            Email
          </a>
          <button
            type="button"
            className="inline-flex min-h-12 items-center gap-2 rounded-lg px-4 text-sm font-medium text-ink-soft underline decoration-line underline-offset-4 hover:text-ink hover:decoration-brass"
            onClick={() => setSent(null)}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Edit request
          </button>
        </div>
        <p className="mt-3 text-xs text-stone">
          These open a message draft. Add any artwork or supporting files yourself.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      {context ? (
        <div className="rounded-xl border border-line bg-paper p-4">
          <p className="text-xs font-medium tracking-widest text-stone uppercase">
            Bulk details included
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">
            {context}
          </p>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Organisation (optional)">
          <TextInput
            className="rounded-lg"
            value={form.organisation}
            onChange={(e) => set("organisation", e.target.value)}
          />
        </Field>
        <Field label="Your name" hint="Required">
          <TextInput
            required
            className="rounded-lg"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </Field>
        <Field label="Phone" hint="Required">
          <TextInput
            required
            className="rounded-lg"
            inputMode="tel"
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
        </Field>
        <Field label="Email (optional)">
          <TextInput
            type="email"
            className="rounded-lg"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
          />
        </Field>
        {!context ? (
          <Field label="Quantity (optional)">
            <TextInput
              className="rounded-lg"
              value={form.quantity}
              onChange={(e) => set("quantity", e.target.value)}
              placeholder="e.g. 40"
            />
          </Field>
        ) : null}
        <Field label="Event date (optional)">
          <TextInput
            type="date"
            className="rounded-lg"
            value={form.eventDate}
            onChange={(e) => set("eventDate", e.target.value)}
          />
        </Field>
      </div>
      <Field label="Budget (optional)">
        <TextInput
          className="rounded-lg"
          value={form.budget}
          onChange={(e) => set("budget", e.target.value)}
          placeholder="Per piece or total"
        />
      </Field>
      {!context ? (
        <Field label="What are you awarding?">
          <TextArea
            className="rounded-lg"
            value={form.interest}
            onChange={(e) => set("interest", e.target.value)}
          />
        </Field>
      ) : null}
      <Field label="Anything else (optional)">
        <TextArea
          className="rounded-lg"
          value={form.message}
          onChange={(e) => set("message", e.target.value)}
        />
      </Field>
      <p className="text-xs leading-relaxed text-stone">
        Preparing this request saves your contact and award details to the TouchAwards order desk so
        our team can follow up. You can then choose whether to send a WhatsApp or email draft too.
      </p>
      <div className="grid gap-2 border-t border-line pt-4 sm:flex sm:items-center sm:gap-4">
        <Button type="submit" className="w-full rounded-lg sm:w-auto" disabled={isSubmitting}>
          {isSubmitting ? "Saving request…" : "Prepare quote request"}
        </Button>
      </div>
    </form>
  );
}
