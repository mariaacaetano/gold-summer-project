import { z } from "zod";

export const instagram = "https://www.instagram.com/goldsummerstore/";
export const email = "goldsummerstore@gmail.com";
export const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
export const price = (cents: number) => currency.format(cents / 100);
export const itemId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/);
export const selection = z
  .record(itemId, z.number().int().min(1).max(99))
  .refine((x) => Object.keys(x).length <= 25);
export type Selection = z.infer<typeof selection>;
export function decodeSelection(value?: string): Selection | null {
  if (!value?.startsWith("1:") || value.length > 2000) return null;
  const parts = value.slice(2).split(",");
  const items = new Map<string, number>();
  for (const entry of parts) {
    const [id, quantity, extra] = entry.split(".");
    if (
      extra !== undefined ||
      !quantity ||
      !/^\d{1,2}$/.test(quantity) ||
      items.has(id)
    )
      return null;
    items.set(id, Number(quantity));
  }
  const parsed = selection.safeParse(Object.fromEntries(items));
  return parsed.success ? parsed.data : null;
}
export const encodeSelection = (items: Selection) =>
  "1:" +
  Object.entries(items)
    .map(([id, n]) => [id, n].join("."))
    .join(",");
export const dateFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Sao_Paulo",
});
export const hourFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Sao_Paulo",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export const dateKey = (date: Date) => dateFormat.format(date);
export const validDate = z.iso.date();
export const validTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export type ScheduleRule = {
  day: string; time: string; kind: string;
  id?: string; recurrence?: "none" | "daily" | "weekdays" | "weekly"; until_day?: string | null;
};
export function matchesScheduleDay(rule: ScheduleRule, day: string) {
  const weekday = new Date(day + "T12:00:00Z").getUTCDay();
  if (rule.recurrence) {
    if (day < rule.day || (rule.until_day && day > rule.until_day)) return false;
    if (rule.recurrence === "daily") return true;
    if (rule.recurrence === "weekdays") return weekday >= 1 && weekday <= 5;
    if (rule.recurrence === "weekly") return weekday === new Date(rule.day + "T12:00:00Z").getUTCDay();
    return day === rule.day;
  }
  return rule.kind === "recurring" ? rule.day === String(weekday) : rule.day === day;
}
export function daySchedule<T extends ScheduleRule>(rules: T[], day: string, now = new Date()) {
  const matching = rules.filter(rule => matchesScheduleDay(rule, day));
  const baseTimes = [...new Set(matching.filter(rule => rule.kind === "recurring" || rule.kind === "extra").map(rule => rule.time))].sort();
  const blockedTimes = matching.filter(rule => rule.kind === "blocked").map(rule => rule.time);
  const blocked = blockedTimes.includes("*");
  const times = blocked ? [] : baseTimes.filter(time => !blockedTimes.includes(time));
  const today = dateKey(now);
  const available = times.filter(time => day > today || (day === today && time > hourFormat.format(now)));
  return { matching, baseTimes, blockedTimes, blocked, times, available };
}
export function openSlots(rules: ScheduleRule[], now = new Date()) {
  const today = dateKey(now);
  return Array.from({ length: 30 }, (_, index) => {
    const day = new Date(Date.parse(today + "T12:00:00Z") + index * 86400000).toISOString().slice(0, 10);
    return daySchedule(rules, day, now).available.map(time => ({ day, time }));
  }).flat();
}
