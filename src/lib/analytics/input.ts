import { z } from "zod";

export const ANALYTICS_TIME_ZONE = "Africa/Nairobi";
export const MAX_ANALYTICS_RANGE_DAYS = 365;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function getNairobiToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ANALYTICS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function shiftCalendarDate(date: string, days: number) {
  const shifted = new Date(`${date}T00:00:00.000Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}

export function getDefaultAnalyticsRange(now = new Date()) {
  const endDate = getNairobiToday(now);
  return { startDate: shiftCalendarDate(endDate, -29), endDate };
}

export const analyticsRangeSchema = z
  .object({
    startDate: z.string().refine(isCalendarDate, "Choose a valid start date."),
    endDate: z.string().refine(isCalendarDate, "Choose a valid end date."),
    hours: z.number().int().min(1).max(24).optional(),
  })
  .superRefine(({ startDate, endDate }, context) => {
    if (startDate > endDate) {
      context.addIssue({
        code: "custom",
        path: ["startDate"],
        message: "Start date must be on or before the end date.",
      });
      return;
    }

    const days =
      (Date.parse(`${endDate}T00:00:00.000Z`) - Date.parse(`${startDate}T00:00:00.000Z`)) /
        DAY_IN_MS +
      1;
    if (days > MAX_ANALYTICS_RANGE_DAYS) {
      context.addIssue({
        code: "custom",
        path: ["startDate"],
        message: `Choose a range of ${MAX_ANALYTICS_RANGE_DAYS} days or less.`,
      });
    }
    if (endDate > getNairobiToday()) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date cannot be in the future.",
      });
    }
  });

export type AnalyticsRange = z.infer<typeof analyticsRangeSchema>;
