"use client";
import {useEffect,useId,useRef,useState,type KeyboardEvent} from "react";
import {calendarDate,calendarDays,calendarWeekdays,calendarWeekdayShort,shiftCalendarDay,shiftCalendarMonth} from "@/lib/visit-calendar";
import {GoldIcon} from "./gold-icon";

const monthLabel=new Intl.DateTimeFormat("pt-BR",{month:"long",year:"numeric",timeZone:"UTC"});
const dayLabel=new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"});
export function VisitCalendar({slots,today,selected,onSelect}: {
 slots:{day:string;time:string}[];today:string;selected:string;onSelect:(day:string)=>void;
}) {
 const [month,setMonth]=useState((selected||slots[0]?.day||today).slice(0,7));
 useEffect(()=>{if(selected)setMonth(selected.slice(0,7));},[selected]);
 const title=useId(),grid=useRef<HTMLTableElement>(null);
 const end=shiftCalendarDay(today,29),days=calendarDays(month);
 const dates=[...new Set(slots.map(slot=>slot.day))].sort();
 const first=dates.find(day=>day.startsWith(month));
 const tabDay=dates.includes(selected)&&selected.startsWith(month)?selected:first;
 function choose(day:string,focus=false){
  setMonth(day.slice(0,7));onSelect(day);
  if(focus)requestAnimationFrame(()=>grid.current?.querySelector<HTMLButtonElement>(`[data-date="${day}"]`)?.focus());
 }
 function move(event:KeyboardEvent<HTMLButtonElement>,day:string){
  const offset:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
  let target:string|undefined;
  if(event.key in offset){const next=shiftCalendarDay(day,offset[event.key]);target=offset[event.key]>0?dates.find(value=>value>=next):dates.findLast(value=>value<=next);}
  if(event.key==="Home")target=dates.find(value=>value.startsWith(month));
  if(event.key==="End")target=dates.findLast(value=>value.startsWith(month));
  if(target){event.preventDefault();choose(target,true);}
 }
 return <section className="visit-calendar" aria-label="Calendário de visitas disponíveis">
  <div className="visit-calendar-heading"><h2 id={title}>{monthLabel.format(calendarDate(month+"-01"))}</h2><div><button type="button" aria-label="Mês anterior" disabled={month<=today.slice(0,7)} onClick={()=>setMonth(shiftCalendarMonth(month+"-01",-1).slice(0,7))}><GoldIcon name="chevron"/></button><button type="button" aria-label="Próximo mês" disabled={month>=end.slice(0,7)} onClick={()=>setMonth(shiftCalendarMonth(month+"-01",1).slice(0,7))}><GoldIcon name="chevron"/></button></div></div>
  <table ref={grid} className="visit-calendar-grid" aria-labelledby={title}><thead><tr>{calendarWeekdays.map((day,index)=><th scope="col" key={day}><abbr title={day}>{calendarWeekdayShort[index]}</abbr></th>)}</tr></thead><tbody>{Array.from({length:6},(_,week)=><tr key={week}>{days.slice(week*7,week*7+7).map(day=>{
   const count=slots.filter(slot=>slot.day===day).length,available=day>=today&&day<=end&&count>0;
   return <td key={day}><button type="button" data-date={day} tabIndex={day===tabDay?0:-1} disabled={!available} aria-pressed={day===selected} aria-current={day===today?"date":undefined} aria-label={`${dayLabel.format(calendarDate(day))}. ${count?`${count} horários disponíveis`:"Sem horários disponíveis"}`} className={(day===selected?"is-selected ":"")+(day.startsWith(month)?"":"is-outside")} onClick={()=>choose(day)} onKeyDown={event=>move(event,day)}><span>{calendarDate(day).getUTCDate()}</span>{available&&<i aria-hidden="true"/>}</button></td>;
  })}</tr>)}</tbody></table>
  <p className="visit-calendar-legend"><i aria-hidden="true"/>Dias com horários disponíveis · Horário de São Paulo</p>
 </section>;
}
