"use client";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Schedule } from "@/lib/catalog";
import { dateKey, daySchedule } from "@/lib/rules";
import { calendarDate, calendarDays, calendarWeekdays, calendarWeekdayShort, isCalendarMonth, shiftCalendarDay, shiftCalendarMonth, scheduleRuleKey, scheduleRuleLabel, scheduleRuleSummary } from "@/lib/visit-calendar";
import { deleteSchedule } from "@/app/admin/manage";
import { AdminForm } from "./admin-form";
import { AdminDayEditor } from "./admin-day-editor";
import { GoldIcon } from "./gold-icon";

const fullDate = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
const selectedDateName = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" });

export function AdminCalendar({ rules, initialDay, now }: { rules: Schedule[]; initialDay: string; now: string }) {
  const [selected, setSelected] = useState(initialDay);
  const grid = useRef<HTMLTableElement>(null);
  const detailPanel = useRef<HTMLElement>(null);
  const focusDay = useRef(false);
  useEffect(() => setSelected(initialDay), [initialDay]);
  useEffect(() => {
    if (focusDay.current) { grid.current?.querySelector<HTMLButtonElement>(`[data-day="${selected}"]`)?.focus(); focusDay.current = false; }
  }, [selected]);
  const dateNow = new Date(now), today = dateKey(dateNow), month = selected.slice(0,7);
  const days = calendarDays(month), detail = daySchedule(rules, selected, dateNow);
  const weekday = calendarDate(selected).getUTCDay(), past = selected < today;
  function selectDay(day: string, focus = false) {
    if (!isCalendarMonth(day.slice(0,7))) return;
    focusDay.current = focus;
    setSelected(day);
    const url = new URL(window.location.href);
    url.searchParams.set("dia", day);
    window.history.replaceState(null, "", url.toString());
  }
  function moveDay(event: KeyboardEvent<HTMLButtonElement>, day: string) {
    let next: string | undefined;
    const step: Record<string,number> = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7 };
    if (event.key in step) next = shiftCalendarDay(day, step[event.key]);
    if (event.key === "Home") next = shiftCalendarDay(day, -calendarDate(day).getUTCDay());
    if (event.key === "End") next = shiftCalendarDay(day, 6-calendarDate(day).getUTCDay());
    if (event.key === "PageUp") next = shiftCalendarMonth(day,-1);
    if (event.key === "PageDown") next = shiftCalendarMonth(day,1);
    if (next) { event.preventDefault(); selectDay(next,true); }
  }
  const status = detail.blocked ? "Dia bloqueado" : past ? "Data passada" : detail.available.length ? `${detail.available.length} ${detail.available.length===1?"horário disponível":"horários disponíveis"}` : "Sem horários disponíveis";
  return <section className="admin-calendar" aria-label="Calendário de visitas">
    <div className="admin-calendar-month">
      <header className="admin-calendar-toolbar"><div><p className="admin-overline">SUA AGENDA</p><h3 id="visit-month-title">{monthName.format(calendarDate(selected))}</h3></div><div className="admin-calendar-navigation"><button type="button" className="admin-calendar-previous" aria-label="Mês anterior" onClick={()=>selectDay(shiftCalendarMonth(selected,-1))}><GoldIcon name="chevron" /></button><button type="button" onClick={()=>selectDay(today)}>Hoje</button><button type="button" aria-label="Próximo mês" onClick={()=>selectDay(shiftCalendarMonth(selected,1))}><GoldIcon name="chevron" /></button></div></header>
      <div className="admin-calendar-tools"><label>Ir para mês<input aria-label="Mês do calendário" type="month" min="1900-01" max="9999-12" value={month} onChange={event=>{if(isCalendarMonth(event.target.value))selectDay(event.target.value+"-01");}} /></label><span>Horário de São Paulo</span></div>
      <table ref={grid} className="admin-calendar-grid" aria-labelledby="visit-month-title"><thead><tr>{calendarWeekdays.map((day,index)=><th key={day} scope="col"><abbr title={day}>{calendarWeekdayShort[index]}</abbr></th>)}</tr></thead><tbody>{Array.from({length:6},(_,week)=><tr key={week}>{days.slice(week*7,week*7+7).map(day=>{
        const plan = daySchedule(rules,day,dateNow), isPast = day<today, count = isPast ? plan.times.length : plan.available.length;
        const hasBlock = plan.blockedTimes.length>0;
        const dayStatus = plan.blocked ? "Dia bloqueado" : count ? `${count} ${count===1?"horário":"horários"}` : hasBlock ? "Bloqueio de horário" : "Sem horários";
        return <td key={day}><button type="button" data-day={day} tabIndex={day===selected?0:-1} aria-pressed={day===selected} aria-current={day===today?"date":undefined} aria-label={fullDate.format(calendarDate(day))+". "+dayStatus} className={["admin-calendar-day",day.slice(0,7)!==month?"is-outside":"",isPast?"is-past":"",day===today?"is-today":"",plan.blocked?"is-blocked":"",day===selected?"is-selected":""].filter(Boolean).join(" ")} onClick={()=>{selectDay(day);if(window.matchMedia("(max-width: 1200px)").matches)detailPanel.current?.scrollIntoView({behavior:"smooth",block:"start"});}} onKeyDown={event=>moveDay(event,day)}><span className="admin-calendar-day-number">{calendarDate(day).getUTCDate()}</span><span className="admin-calendar-day-status">{plan.blocked ? <span className="admin-calendar-block-label">Bloqueado</span> : count ? <span className="admin-calendar-slot-label">{count} {count===1?"horário":"horários"}</span> : <span className="admin-calendar-empty-day">—</span>}</span><span className="admin-calendar-day-dots" aria-hidden="true">{count>0&&!plan.blocked&&<i className="calendar-dot-free"/>}{hasBlock&&<i className="calendar-dot-block"/>}</span></button></td>;
      })}</tr>)}</tbody></table>
      <div className="admin-calendar-legend"><span><i className="calendar-dot-free"/>Horários disponíveis</span><span><i className="calendar-dot-block"/>Bloqueios</span><span className="admin-calendar-legend-today">Hoje</span></div>
      <p className="admin-calendar-hint">Selecione um dia para gerenciar os horários. As clientes consultam a disponibilidade dos próximos 30 dias.</p>
    </div>
    <aside ref={detailPanel} className="admin-calendar-detail" aria-label="Dia selecionado">
      <div className="admin-calendar-detail-heading"><div><p className="admin-overline">{calendarWeekdays[weekday]}</p><h3>{selectedDateName.format(calendarDate(selected))}</h3></div><div className="admin-calendar-navigation"><button type="button" aria-label="Dia anterior" className="admin-calendar-previous" onClick={()=>selectDay(shiftCalendarDay(selected,-1))}><GoldIcon name="chevron" /></button><button type="button" aria-label="Próximo dia" onClick={()=>selectDay(shiftCalendarDay(selected,1))}><GoldIcon name="chevron" /></button></div></div>
      <span className={"admin-calendar-status "+(detail.blocked?"calendar-status-block":detail.available.length&&!past?"calendar-status-free":"")}>{status}</span>
      {detail.blocked&&<p className="admin-calendar-day-note">O dia está bloqueado. Para liberar, remova o bloqueio em “Regras e repetições deste dia”.</p>}
      <AdminDayEditor key={selected} day={selected} today={today} now={now} rules={rules}/>
      {detail.matching.length>0 && <details className="admin-calendar-day-rules"><summary>Regras e repetições deste dia ({detail.matching.length})</summary>{detail.matching.map(rule=><div key={scheduleRuleKey(rule)} className="admin-calendar-rule" role="group" aria-label={scheduleRuleLabel(rule)+" — "+(rule.time==="*"?"Dia inteiro":rule.time)}><span><strong>{scheduleRuleLabel(rule)}</strong><small>{scheduleRuleSummary(rule)}</small></span><AdminForm action={deleteSchedule} label="Remover" confirmText={rule.kind==="recurring" || (rule.recurrence && rule.recurrence!=="none") ? rule.kind === "blocked" ? "Remover este bloqueio de todas as datas da repetição?" : "Remover este horário de toda a repetição? Para retirar apenas um dia, crie um bloqueio sem repetição." : "Remover este horário ou bloqueio?"}>{rule.id ? <input type="hidden" name="id" value={rule.id}/> : <><input type="hidden" name="kind" value={rule.kind}/><input type="hidden" name="day" value={rule.day}/><input type="hidden" name="time" value={rule.time}/></>}</AdminForm></div>)}</details>}
    </aside>
  </section>;
}
