"use client";
import { startTransition, useActionState, useEffect, useState } from "react";
import type { Schedule } from "@/lib/catalog";
import { daySchedule, hourFormat } from "@/lib/rules";
import { repeatOptions, visitTimeBlocks } from "@/lib/visit-calendar";
import { saveScheduleBlocks } from "@/app/admin/manage";
import type { FormState } from "./admin-form";

export function AdminDayEditor({ day, today, now, rules }: { day: string; today: string; now: string; rules: Schedule[] }) {
  const [times, setTimes] = useState<string[]>([]);
  const [kind, setKind] = useState("extra");
  const [recurrence, setRecurrence] = useState("none");
  const [ending, setEnding] = useState("never");
  const [fullDay, setFullDay] = useState(false);
  const [state, submit, pending] = useActionState<FormState, FormData>(saveScheduleBlocks, { message: "" });
  useEffect(() => { if (state.ok) { setTimes([]); setFullDay(false); } }, [state]);
  const detail = daySchedule(rules, day, new Date(now));
  const blocks = [...new Set([...visitTimeBlocks, ...detail.baseTimes, ...detail.blockedTimes.filter(time => time !== "*")])].sort();
  const expired = (time: string) => day < today || (day === today && time <= hourFormat.format(new Date(now)));
  const selectable = blocks.filter(time => !expired(time));
  const count = fullDay ? 1 : times.length;
  return <form className="admin-day-editor" aria-label="Editar horários do dia" aria-busy={pending} onSubmit={event => {
    event.preventDefault();
    if (!count || pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => submit(data));
  }}>
    <input type="hidden" name="day" value={day} />
    <div className="admin-day-editor-heading"><h4>Horários do dia</h4><span>Blocos de 30 min · 07:00 às 21:00</span></div>
    <p className="admin-calendar-day-note">Selecione um ou mais blocos para abrir horários ou criar um bloqueio.</p>
    <div className="admin-day-selection-actions"><button type="button" disabled={pending || fullDay || !selectable.length} onClick={() => setTimes(selectable)}>Selecionar todos</button><button type="button" disabled={pending || !times.length} onClick={() => setTimes([])}>Limpar seleção</button></div>
    <fieldset className="admin-time-blocks" disabled={pending || fullDay} aria-label="Blocos de horário">
      {blocks.map(time => {
        const blocked = detail.blocked || detail.blockedTimes.includes(time);
        const status = expired(time) ? "Passado" : blocked ? "Bloqueado" : detail.available.includes(time) ? "Disponível" : "Não aberto";
        const selected = times.includes(time);
        return <label key={time} className={"admin-time-block" + (selected ? " is-selected" : "") + (blocked ? " is-blocked" : detail.available.includes(time) ? " is-available" : "") + (expired(time) ? " is-past" : "")}>
          <input type="checkbox" name="times" value={time} checked={selected} disabled={expired(time)} onChange={() => setTimes(current => selected ? current.filter(value => value !== time) : [...current, time])} />
          <span><span>{time}</span><small>{status}</small></span>
        </label>;
      })}
    </fieldset>
    <p className="admin-day-selection-count" role="status">{fullDay ? "Dia inteiro selecionado" : `${times.length} ${times.length === 1 ? "bloco selecionado" : "blocos selecionados"}`}</p>
    {day < today ? <p className="admin-calendar-day-note">Selecione hoje ou uma data futura para adicionar horários.</p> : <fieldset className="admin-day-options" disabled={pending}>
      <legend>Aplicar à seleção</legend>
      <label>Ação<select aria-label="Ação" name="kind" value={kind} onChange={event => { setKind(event.target.value); setFullDay(false); }}><option value="extra">Disponibilizar horários</option><option value="blocked">Bloquear horários</option></select></label>
      {kind === "blocked" && <label className="check"><input type="checkbox" checked={fullDay} onChange={event => { setFullDay(event.target.checked); setTimes([]); }} />Bloquear o dia inteiro</label>}
      {fullDay && <input type="hidden" name="times" value="*" />}
      <label>Repetir<select aria-label="Repetir" name="recurrence" value={recurrence} onChange={event => setRecurrence(event.target.value)}>{repeatOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
      {recurrence !== "none" && <label>Terminar repetição<select aria-label="Terminar repetição" value={ending} onChange={event => setEnding(event.target.value)}><option value="never">Sem data final</option><option value="date">Em uma data</option></select></label>}
      {recurrence !== "none" && ending === "date" ? <label>Repetir até<input type="date" name="until_day" min={day} required /></label> : <input type="hidden" name="until_day" value="" />}
      {recurrence !== "none" && <p className="admin-calendar-repeat-note">A repetição começa no dia selecionado{recurrence === "weekdays" ? ", considerando apenas segunda a sexta" : ""}. A data final, quando definida, está incluída.</p>}
      <button type="submit" disabled={!count}>{pending ? "Salvando…" : kind === "blocked" ? "Salvar bloqueios" : "Salvar horários"}</button>
    </fieldset>}
    {state.message && <p className={"notice " + (state.ok ? "admin-notice-success" : "admin-notice-error")} role={state.ok ? "status" : "alert"}>{state.message}</p>}
  </form>;
}
