"use client";
import {startTransition,useActionState,useEffect,useRef,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import type {Region} from "@/lib/catalog";
import {price,type Selection} from "@/lib/rules";
import {readSelection,selectionChanged} from "@/lib/browser-selection";
import {calendarDate} from "@/lib/visit-calendar";
import {sendVisitRequest} from "@/app/gold-em-sua-casa/actions";
import type {VisitRequestState} from "@/lib/visit-request";
import {VisitCalendar} from "./visit-calendar";
import {GoldIcon} from "./gold-icon";
const dateLabel=new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"});

export default function Visit({regions,slots,instagram,today}:{regions:Region[];slots:{day:string;time:string}[];instagram:string;today:string}) {
 const router=useRouter();
 const [region,setRegion]=useState("");
 const [day,setDay]=useState("");
 const [time,setTime]=useState("");
 const [view,setView]=useState("calendar");
 const [include,setInclude]=useState(false);
 const [bag,setBag]=useState<Selection>({});
 const [id,setId]=useState("");
 const [state,submit,pending]=useActionState<VisitRequestState,FormData>(sendVisitRequest,{message:""});
 const feedback=useRef<HTMLDivElement>(null);
 const selected=regions.find(place=>place.id===region);
 const sent=state.ok&&state.id===id;
 const current=state.message&&(!state.id||state.id===id);
 const count=Object.values(bag).reduce((total,n)=>total+n,0);
 const fee=selected?(selected.max_fee===0?"Gratuita":selected.min_fee===selected.max_fee?price(selected.max_fee):`${price(selected.min_fee)} a ${price(selected.max_fee)}`):"Selecione uma região";
 const renew=()=>setId(crypto.randomUUID());
 useEffect(()=>{
  setId(crypto.randomUUID());
  const refresh=()=>{setBag(readSelection("gold-sacola"));if(include)setId(crypto.randomUUID());};refresh();
  window.addEventListener("storage",refresh);window.addEventListener(selectionChanged,refresh);
  return()=>{window.removeEventListener("storage",refresh);window.removeEventListener(selectionChanged,refresh);};
 },[include]);
 useEffect(()=>{if(time&&!slots.some(slot=>slot.day===day&&slot.time===time))setTime("");},[slots,day,time]);
 useEffect(()=>{
  if(!state.message)return;
  feedback.current?.focus({preventScroll:true});
  if(state.code==="unavailable")router.refresh();
 },[state,router]);
 function chooseDay(value:string){setDay(value);setTime("");renew();}
 return <form className="visit-request" method="post" onChange={renew} onSubmit={event=>{
  event.preventDefault();if(pending||sent||!selected||!day||!time||!id)return;
  const form=new FormData(event.currentTarget);
  startTransition(()=>submit(form));
 }} aria-busy={pending}>
  <input type="hidden" name="id" value={id}/><input type="hidden" name="region" value={region}/><input type="hidden" name="day" value={day}/><input type="hidden" name="time" value={time}/><input type="hidden" name="items" value={JSON.stringify(include?bag:{})}/>
  <div className="visit-honeypot" aria-hidden="true"><label>Empresa<input name="company" tabIndex={-1} autoComplete="off"/></label></div>
  <fieldset className="visit-form-fields" disabled={pending||Boolean(sent)}>
   <legend className="sr-only">Dados da solicitação de visita</legend>
   <label className="visit-region">Região<select aria-label="Região" required value={region} onChange={event=>setRegion(event.target.value)}><option value="">Selecione sua região</option>{regions.map(place=><option key={place.id} value={place.id}>{[place.neighborhood,place.city].filter(Boolean).join(" · ")}</option>)}</select></label>
   <div className="visit-picker-tabs" role="tablist" aria-label="Como escolher o horário">{[{id:"calendar",name:"Calendário"},{id:"list",name:"Lista de horários"}].map(option=><button type="button" role="tab" id={"visit-tab-"+option.id} aria-controls={"visit-panel-"+option.id} aria-selected={view===option.id} tabIndex={view===option.id?0:-1} key={option.id} onClick={()=>setView(option.id)} onKeyDown={event=>{if(["ArrowLeft","ArrowRight","Home","End"].includes(event.key)){event.preventDefault();const next=event.key==="Home"?"calendar":event.key==="End"?"list":view==="calendar"?"list":"calendar";setView(next);document.getElementById("visit-tab-"+next)?.focus();}}}>{option.id==="calendar"&&<GoldIcon name="calendar"/>}{option.name}</button>)}</div>
   <div className="visit-picker" hidden={view!=="calendar"} role="tabpanel" id="visit-panel-calendar" aria-labelledby="visit-tab-calendar">
    <VisitCalendar slots={slots} today={today} selected={day} onSelect={chooseDay}/>
    <fieldset className="visit-day-times"><legend>{day?dateLabel.format(calendarDate(day)):"Escolha um dia no calendário"}</legend>{day?slots.filter(slot=>slot.day===day).map(slot=><label key={slot.time} className={time===slot.time?"is-selected":""}><input type="radio" name="selected_hour" value={slot.time} checked={time===slot.time} onChange={()=>setTime(slot.time)}/>{slot.time}</label>):<p>Os dias com um ponto rosa têm horários disponíveis.</p>}</fieldset>
   </div>
   <div hidden={view!=="list"} role="tabpanel" id="visit-panel-list" aria-labelledby="visit-tab-list"><label>Data e horário<select aria-label="Data e horário" disabled={!slots.length||!selected} value={day&&time?day+"/"+time:""} onChange={event=>{const [date,hour]=event.target.value.split("/");setDay(date||"");setTime(hour||"");}}><option value="">Selecione</option>{slots.map(slot=><option key={slot.day+slot.time} value={slot.day+"/"+slot.time}>{slot.day.split("-").reverse().join("/")} às {slot.time}</option>)}</select></label></div>
   {!slots.length&&<p className="visit-empty">Não há horários abertos nos próximos 30 dias. <a href={instagram}>Consulte a Gold pelo Instagram.</a></p>}
   <div className="visit-contact-fields"><h2>Seus dados</h2><p>Enviaremos uma cópia da solicitação para você e para a Gold.</p><label>Nome completo<input name="name" autoComplete="name" required minLength={2} maxLength={120}/></label><label>Seu e-mail<input type="email" name="email" autoComplete="email" required maxLength={254}/></label><label>Endereço completo<textarea name="address" autoComplete="street-address" required minLength={10} maxLength={600} rows={3} placeholder="Rua, número, complemento e bairro"/></label><p className="visit-privacy">Usaremos seus dados para atender esta solicitação e enviar os e-mails. <Link href="/privacidade">Política de privacidade</Link>.</p></div>
   <label className="check"><input type="checkbox" checked={include} disabled={!count} onChange={event=>setInclude(event.target.checked)}/>Incluir itens da sacola{count?` (${count} ${count===1?"peça":"peças"})`:" (sacola vazia)"}</label>
  </fieldset>
  <aside className="visit-request-summary" aria-label="Resumo da solicitação"><p className="eyebrow">SUA VISITA GOLD</p><h2>Um encontro com o seu verão.</h2><dl><dt>Região</dt><dd>{selected?[selected.neighborhood,selected.city].filter(Boolean).join(" · "):"Escolha sua região"}</dd><dt>Dia e horário</dt><dd>{day?`${day.split("-").reverse().join("/")}${time?" às "+time:" · escolha o horário"}`:"Escolha um dia no calendário"}</dd><dt>Taxa de visita</dt><dd>{fee}{selected&&selected.min_fee!==selected.max_fee&&<small>Valor final confirmado no atendimento.</small>}</dd></dl><p>O envio é uma solicitação. A visita só será confirmada após o atendimento da Gold.</p><button type="submit" disabled={pending||Boolean(sent)||!selected||!day||!time||!id||!slots.length}>{pending?"Enviando solicitação…":sent?"Solicitação enviada":"Enviar solicitação por e-mail"}</button><small>Você e a Gold receberão uma cópia por e-mail.</small>
   {current&&<div ref={feedback} tabIndex={-1} className={"visit-feedback "+(state.ok?"is-success":"")} role={state.ok?"status":"alert"}><p>{state.message}</p>{state.ok&&<><p>Referência: {state.id?.slice(0,8)} · Pendente de confirmação</p><button type="button" className="outline" onClick={()=>{renew();setTime("");}}>Fazer outra solicitação</button></>}</div>}
  </aside>
 </form>;
}
