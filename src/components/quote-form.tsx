import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BRAND, waLink } from "@/lib/brand";
import { useShop } from "@/lib/store";
import { Button, Field, TextArea, TextInput } from "@/components/ui";

export function QuoteForm({ interest = "" }: { interest?: string }) {
  const addQuote = useShop((s) => s.addQuote);
  const [sent, setSent] = useState<string | null>(null);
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

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error("Name and phone, so we can actually reply.");
      return;
    }
    const summary = [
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
    const id = addQuote(summary);
    setSent(id);
    toast.success("Quote request saved. We aim to reply within one working day.");
  }

  if (sent) {
    const summary = useShop.getState().quotes.find((q) => q.id === sent)?.summary ?? "";
    return (
      <div className="border border-line bg-cream p-6">
        <p className="font-display text-2xl">Request {sent}</p>
        <p className="mt-2 text-sm text-ink-soft">
          Saved on this device. A person at {BRAND.name} replies within one working day.
          WhatsApp is faster if the date is close.
        </p>
        <a
          href={waLink(`Quote ${sent}\n${summary}`)}
          className="mt-4 inline-flex min-h-11 items-center bg-ink px-4 text-sm text-cream"
        >
          Send this on WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Organisation">
          <TextInput value={form.organisation} onChange={(e) => set("organisation", e.target.value)} />
        </Field>
        <Field label="Your name">
          <TextInput required value={form.name} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="Phone">
          <TextInput required inputMode="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
        </Field>
        <Field label="Email">
          <TextInput type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
        </Field>
        <Field label="Quantity">
          <TextInput value={form.quantity} onChange={(e) => set("quantity", e.target.value)} placeholder="e.g. 40" />
        </Field>
        <Field label="Event date">
          <TextInput type="date" value={form.eventDate} onChange={(e) => set("eventDate", e.target.value)} />
        </Field>
      </div>
      <Field label="Budget">
        <TextInput value={form.budget} onChange={(e) => set("budget", e.target.value)} placeholder="Per piece, or a total" />
      </Field>
      <Field label="What are you awarding?">
        <TextArea value={form.interest} onChange={(e) => set("interest", e.target.value)} />
      </Field>
      <Field label="Anything else">
        <TextArea value={form.message} onChange={(e) => set("message", e.target.value)} />
      </Field>
      <Button type="submit" className="w-full sm:w-auto">Request a quote</Button>
      <p className="text-xs text-stone">Quote within one working day. Large orders: we confirm a deposit before production.</p>
    </form>
  );
}
