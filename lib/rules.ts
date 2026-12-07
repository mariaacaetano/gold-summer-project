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
export function openSlots(
  rules: { day: string; time: string; kind: string }[],
  now = new Date(),
) {
  const today = dateKey(now);
  const days = Array.from({ length: 30 }, (_, i) => {
    const date = new Date(Date.parse(today + "T12:00:00Z") + i * 86400000);
    const day = date.toISOString().slice(0, 10);
    const times = new Set(
      rules
        .filter(
          (r) =>
            (r.kind === "recurring" && r.day === String(date.getUTCDay())) ||
            (r.kind === "extra" && r.day === day),
        )
        .map((r) => r.time),
    );
    for (const rule of rules.filter(
      (r) => r.kind === "blocked" && r.day === day,
    )) {
      if (rule.time === "*") times.clear();
      else times.delete(rule.time);
    }
    return [...times]
      .sort()
      .filter((time) => day > today || time > hourFormat.format(now))
      .map((time) => ({ day, time }));
  });
  return days.flat();
}
