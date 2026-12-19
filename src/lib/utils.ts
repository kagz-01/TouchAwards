import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { PlaceId } from "@/lib/catalog";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function kes(n: number) {
  return `KSh ${Math.round(n).toLocaleString("en-KE")}`;
}

export function addBusinessDays(start: Date, days: number) {
  const d = new Date(start);
  d.setHours(12, 0, 0, 0);
  let left = Math.max(0, days);
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6) left -= 1;
  }
  return d;
}

export function formatDay(d: Date) {
  return d.toLocaleDateString("en-KE", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function readyDate(lead: number, place: PlaceId, from = new Date()) {
  const proof = from.getHours() >= 14 ? 1 : 0;
  const ship = place === "pickup" ? 0 : place === "nairobi" ? 1 : 3;
  return addBusinessDays(from, proof + lead + ship);
}

export function isRushEligible(lead: number, qty: number, ready?: boolean) {
  return qty <= 5 && (Boolean(ready) || lead <= 3);
}

export function daysUntilDate(dateStr: string): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  now.setHours(12, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function uid(prefix: string) {
  const n = Math.random().toString(36).slice(2, 6).toUpperCase();
  const t = Date.now().toString().slice(-4);
  return `${prefix}-${n}${t}`;
}
