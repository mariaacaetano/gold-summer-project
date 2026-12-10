"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import type {Region} from "@/lib/catalog";
import {encodeSelection,type Selection} from "@/lib/rules";
import {openBag,readSelection,selectionChanged} from "@/lib/browser-selection";
import {orderMessage,orderSelectionLink,otherRegion,type DeliveryMethod,type OrderEstimate} from "@/lib/checkout";
import {OrderReview} from "./order-review";
import {GoldIcon} from "./gold-icon";
type Place=Pick<Region,"id"|"city"|"neighborhood"|"min_fee"|"max_fee">;
type Result={query:string;estimate?:OrderEstimate;regions?:Place[];error?:string};
export function Checkout({instagram,initialRegions}:{instagram:string;initialRegions:Region[]}){
  const [items,setItems]=useState<Selection|null>(null);
  const [method,setMethod]=useState<DeliveryMethod>("");
  const [region,setRegion]=useState("");
  const [destination,setDestination]=useState("");
  const [origin,setOrigin]=useState("");
  const [result,setResult]=useState<Result|null>(null);
  const [revision,setRevision]=useState(0);
  const [message,setMessage]=useState("");
  const copyDetails=useRef<HTMLDetailsElement>(null),copyField=useRef<HTMLTextAreaElement>(null);
  useEffect(()=>{
    const refresh=()=>setItems(readSelection("gold-sacola"));refresh();setOrigin(window.location.origin);
    window.addEventListener("storage",refresh);window.addEventListener(selectionChanged,refresh);
    return()=>{window.removeEventListener("storage",refresh);window.removeEventListener(selectionChanged,refresh);};
  },[]);
  const selected=items&&Object.keys(items).length?encodeSelection(items):"";
  const query=selected?new URLSearchParams({s:selected,entrega:method,r:region}).toString():"";
  const key=query+"#"+revision;
  useEffect(()=>{
    setMessage("");if(!query)return;
    const abort=new AbortController();
    fetch("/api/pedido?"+query,{signal:abort.signal,cache:"no-store"}).then(async response=>{
      const data=await response.json();if(!response.ok)throw Error(data.error||"Não foi possível atualizar a estimativa.");
      if(!abort.signal.aborted)setResult({query:key,...data});
    }).catch(()=>{if(!abort.signal.aborted)setResult({query:key,error:"Não foi possível atualizar a estimativa. Tente novamente."});});
    return()=>abort.abort();
  },[query,key]);
  const current=result?.query===key?result:null,estimate=current?.estimate;
  const places=current?.regions||initialRegions;
  const ready=Boolean(estimate?.ready&&estimate.available>0&&origin);
  const link=ready&&items?new URL(orderSelectionLink(items,method,region),origin).href:"";
  const summary=estimate&&link?orderMessage(estimate,link,destination):"";
  async function copy(){
    try{await navigator.clipboard.writeText(summary);setMessage("Resumo copiado. Cole na conversa com a Gold para continuar.");}
    catch{setMessage("Selecione e copie o resumo abaixo para enviar à Gold.");if(copyDetails.current)copyDetails.current.open=true;copyField.current?.focus();copyField.current?.select();}
  }
  if(items===null)return <p role="status">Carregando seu carrinho…</p>;
  if(!selected)return <div className="checkout-empty"><GoldIcon name="bag"/><h2>Seu carrinho está vazio</h2><p>Escolha suas peças antes de preparar o pedido.</p><Link className="button" href="/catalogo">Explorar catálogo</Link></div>;
  return <div className="checkout-layout">
    <div className="checkout-details">
      <section className="checkout-card" aria-labelledby="checkout-items-title"><div className="checkout-card-heading"><h2 id="checkout-items-title">1. Suas peças</h2><button type="button" className="checkout-text-button" onClick={()=>window.dispatchEvent(new Event(openBag))}>Editar sacola</button></div>
        {!current?<p role="status">Atualizando preços e disponibilidade…</p>:current.error?<div role="alert"><p>{current.error}</p><button type="button" onClick={()=>setRevision(value=>value+1)}>Tentar novamente</button></div>:estimate&&<OrderReview estimate={estimate}/>}
      </section>
      <section className="checkout-card" aria-labelledby="checkout-delivery-title"><h2 id="checkout-delivery-title">2. Como prefere receber?</h2><p>Confira uma prévia da entrega ou escolha retirada gratuita. Os detalhes serão combinados no atendimento.</p>
        <fieldset className="checkout-delivery-options"><legend className="sr-only">Forma de receber</legend>{[{value:"pickup",title:"Retirada na Gold",description:"Gratuita · combine endereço e horário no atendimento"},{value:"local",title:"Entrega local",description:"São Francisco do Sul e Barra do Sul"},{value:"shipping",title:"Correios ou transportadora",description:"Frete individual conforme localidade e peso"}].map(option=><label key={option.value} className={method===option.value?"is-selected":""}><input type="radio" name="delivery" value={option.value} checked={method===option.value} onChange={()=>{setMethod(option.value as DeliveryMethod);setRegion("");setMessage("");}}/><span><strong>{option.title}</strong><small>{option.description}</small></span></label>)}</fieldset>
        {method==="local"&&<label className="checkout-region">Localidade de entrega<select aria-label="Localidade de entrega" value={region} onChange={event=>setRegion(event.target.value)}><option value="">Selecione sua região</option>{places.map(place=><option key={place.id} value={place.id}>{[place.neighborhood,place.city].filter(Boolean).join(" · ")}</option>)}<option value={otherRegion}>Outra localidade · sob consulta</option></select></label>}
        {method==="shipping"&&<><label className="checkout-region">Cidade e estado (opcional)<input value={destination} maxLength={120} placeholder="Ex.: Joinville, SC" onChange={event=>setDestination(event.target.value)}/></label><p className="checkout-shipping-note">O frete é calculado por pedido, conforme o destino e o peso da caixa. Os Correios são exclusivos para semijoias; Natura e Avon não são enviados pelos Correios.</p>{estimate?.postalRestriction&&<p className="checkout-shipping-note">Sua seleção inclui peças de outras linhas. Confirme com a Gold qual forma de entrega atende todos os itens.</p>}</>}
        <Link href="/entregas">Ver regiões e taxas</Link>
      </section>
    </div>
    <aside className="checkout-next checkout-card" aria-label="Próximo passo do pedido"><p className="eyebrow">FINALIZAÇÃO COM A GOLD</p><h2>3. Vamos conversar?</h2>
      {estimate&&<><p className="checkout-delivery-preview">{estimate.deliveryLabel}{method==="shipping"&&destination.trim()?" · "+destination.trim():""}</p><OrderReview estimate={estimate} items={false}/></>}
      <p id="checkout-explanation">Você será redirecionada para o atendimento da Gold no Instagram para finalizar a compra. A confirmação do pedido, a combinação da entrega ou retirada e o pagamento são feitos no atendimento.</p>
      <p>O site apenas prepara uma estimativa: não cobra, não reserva as peças e não pede dados de pagamento. Assim, você recebe um atendimento próximo e compartilha seus dados completos diretamente com a Gold.</p>
      {ready?<a className="button checkout-next-link" href={instagram} target="_blank" rel="noopener noreferrer" aria-describedby="checkout-explanation" onClick={()=>{void copy();}}>Próximo passo <GoldIcon name="arrow"/></a>:<button className="checkout-next-link" disabled>Próximo passo</button>}
      {!estimate?.available&&estimate&&<p>Não há peças disponíveis para compor o pedido. Revise a sacola antes de continuar.</p>}
      <small>O atendimento abrirá em outra aba. Envie o resumo para a Gold continuar com você.</small>
      {ready&&<details ref={copyDetails} className="checkout-copy"><summary>Ver e copiar resumo do pedido</summary><label>Resumo para o atendimento<textarea ref={copyField} readOnly rows={8} value={summary} onFocus={event=>event.currentTarget.select()}/></label><button type="button" className="outline" onClick={()=>{void copy();}}>Copiar resumo</button><label>Link da seleção<input readOnly value={link} onFocus={event=>event.currentTarget.select()}/></label></details>}
      <p role="status" className="checkout-copy-status">{message}</p>
    </aside>
  </div>;
}
