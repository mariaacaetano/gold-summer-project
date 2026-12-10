import type {OrderEstimate} from "@/lib/checkout";
import {price} from "@/lib/rules";
import {GoldIcon} from "./gold-icon";

export function OrderReview({estimate,items=true}: {estimate:OrderEstimate;items?:boolean}) {
  const {feeMin,feeMax,totalMin,totalMax}=estimate;
  return <>
    {items&&<ul className="order-lines" aria-label="Peças do pedido">{estimate.lines.map(line=><li key={line.id}>
      {line.image?<img src={"/media/"+line.image} alt={line.imageAlt||line.name} width={64} height={80}/>:<span className="order-image-placeholder"><GoldIcon name="bag"/></span>}
      <div><strong>{line.name}</strong><p>{line.quantity} {line.quantity===1?"unidade":"unidades"}{line.sku?" · Ref. "+line.sku:""}</p><p>{line.available?price(line.cents)+" cada":"Indisponível · não incluída no valor estimado"}</p></div>
      {line.available&&<span>{price(line.cents*line.quantity)}</span>}
    </li>)}</ul>}
    {items&&estimate.unavailable>0&&<p className="order-availability-note">{estimate.unavailable} {estimate.unavailable===1?"peça está indisponível e não entra":"peças estão indisponíveis e não entram"} no valor estimado. Consulte a Gold sobre essas peças no atendimento.</p>}
    <dl className="order-totals"><div><dt>Peças disponíveis</dt><dd>{price(estimate.subtotal)}</dd></div><div><dt>{estimate.method==="pickup"?"Retirada":"Entrega / frete"}</dt><dd>{feeMin===null||feeMax===null?estimate.ready?"Sob consulta":"Escolha uma opção":feeMax===0?"Gratuita":feeMin===feeMax?price(feeMax):price(feeMin)+" a "+price(feeMax)}</dd></div></dl>
    <div className="order-total"><span>{totalMin===null?"Subtotal estimado das peças":"Total estimado"}</span><strong>{totalMin===null||totalMax===null?price(estimate.subtotal):totalMin===totalMax?price(totalMin):price(totalMin)+" a "+price(totalMax)}</strong></div>
    {totalMin===null&&<p className="order-total-note">O valor da entrega ou do frete será combinado no atendimento e ainda não está incluído.</p>}
  </>;
}
