import { z } from "zod";
import { validDate, validTime, type ScheduleRule } from "./rules";

export const repeatOptions = [
  { value: "none", label: "Não repetir" },
  { value: "daily", label: "Todos os dias" },
  { value: "weekdays", label: "De segunda a sexta" },
  { value: "weekly", label: "Toda semana neste dia" },
] as const;
export const visitTimeBlocks = Array.from({ length: 29 }, (_, index) => {
  const minutes = 7 * 60 + index * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});
export const scheduleBatchSchema = z.object({
  kind: z.enum(["extra", "blocked"]),
  day: validDate,
  times: z.array(z.union([validTime, z.literal("*")])).min(1).max(50).transform(times => [...new Set(times)].sort()),
  recurrence: z.enum(["none", "daily", "weekdays", "weekly"]),
  until_day: z.union([validDate, z.literal("")]).transform(day => day || null),
}).superRefine((data, context) => {
  if (data.until_day && (data.until_day < data.day || data.recurrence === "none"))
    context.addIssue({code: "custom", path: ["until_day"], message: "Confira a data final da repetição."});
  if (data.times.includes("*") && (data.kind !== "blocked" || data.times.length !== 1))
    context.addIssue({code: "custom", path: ["times"], message: "O bloqueio do dia inteiro deve ser usado sozinho."});
});
export function scheduleRuleKey(rule: ScheduleRule) {
  return rule.id || `${rule.kind}:${rule.day}:${rule.time}`;
}
export function scheduleRuleLabel(rule: ScheduleRule) {
  if (rule.kind === "blocked") return "Bloqueio";
  if (rule.recurrence && rule.recurrence !== "none") return repeatOptions.find(option => option.value === rule.recurrence)!.label;
  return rule.kind === "recurring" ? "Toda semana" : "Horário especial";
}
export function scheduleRuleSummary(rule: ScheduleRule) {
  const date = (day: string) => day.split("-").reverse().join("/");
  const period = rule.kind === "recurring" ? calendarWeekdays[Number(rule.day)] : date(rule.day);
  const repeating = rule.recurrence && rule.recurrence !== "none";
  const pattern = repeating ? ` · ${repeatOptions.find(option => option.value === rule.recurrence)!.label.toLowerCase()}` : "";
  return `${rule.time === "*" ? "Dia inteiro" : rule.time} · ${period}${pattern}${repeating ? rule.until_day ? ` até ${date(rule.until_day)}` : " · sem data final" : ""}`;
}

export const calendarWeekdays = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
export const calendarWeekdayShort = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const calendarDate = (day: string) => new Date(day + "T12:00:00Z");
const key = (date: Date) => date.toISOString().split("T")[0];
export function shiftCalendarDay(day: string, offset: number) {
  const date = calendarDate(day);
  date.setUTCDate(date.getUTCDate() + offset);
  return key(date);
}
export function shiftCalendarMonth(day: string, offset: number) {
  const date = calendarDate(day), number = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + offset);
  const last = new Date(date);
  last.setUTCMonth(last.getUTCMonth() + 1);
  last.setUTCDate(0);
  date.setUTCDate(Math.min(number, last.getUTCDate()));
  return key(date);
}
export function calendarDays(month: string) {
  const first = month + "-01";
  const start = shiftCalendarDay(first, -calendarDate(first).getUTCDay());
  return Array.from({ length: 42 }, (_, index) => shiftCalendarDay(start, index));
}
export function isCalendarMonth(month: string) {
  return /^(19\d{2}|[2-9]\d{3})-(0[1-9]|1[0-2])$/.test(month);
}
