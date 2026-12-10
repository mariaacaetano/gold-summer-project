import type {Product, Region} from "./catalog";
import {encodeSelection, price, type Selection} from "./rules";
import {storeSections} from "./store-sections";

export const deliveryMethods = ["", "pickup", "local", "shipping"] as const;
export type DeliveryMethod = (typeof deliveryMethods)[number];
type OrderProduct = Pick<Product,"id"|"name"|"sku"|"cents"|"promo"|"available"|"image"|"imageAlt"|"category_id">;
type OrderRegion = Pick<Region,"id"|"city"|"neighborhood"|"active"|"min_fee"|"max_fee">;
export const otherRegion = "sob-consulta";
export type OrderLine = {
  id: string; name: string; sku: string | null; quantity: number; cents: number;
  available: boolean; image: string | null; imageAlt: string | null;
};
export type OrderEstimate = {
  lines: OrderLine[]; subtotal: number; unavailable: number; available: number;
  method: DeliveryMethod; region: string; deliveryLabel: string; ready: boolean;
  feeMin: number | null; feeMax: number | null; totalMin: number | null; totalMax: number | null;
  postalRestriction: boolean;
};
export function estimateOrder(items: Selection, products: OrderProduct[], regions: OrderRegion[], method: DeliveryMethod, region = ""): OrderEstimate {
  const lines = Object.entries(items).map(([id,quantity]) => {
    const product = products.find(product => product.id === id);
    return {id,quantity,name: product?.name || "Peça removida ou indisponível",sku:product?.sku || null,
      cents: product ? product.promo ?? product.cents : 0,available:Boolean(product?.available)&&Boolean(product?.cents),
      image:product?.image || null,imageAlt:product?.imageAlt || null};
  });
  const place = regions.find(place => place.id === region && Boolean(place.active));
  const ready = method === "pickup" || method === "shipping" || (method === "local" && (Boolean(place) || region === otherRegion));
  const feeMin = method === "pickup" ? 0 : method === "local" && place ? place.min_fee : null;
  const feeMax = method === "pickup" ? 0 : method === "local" && place ? place.max_fee : null;
  const subtotal = lines.reduce((sum,line) => sum + (line.available ? line.cents*line.quantity : 0),0);
  const jewelry = new Set(storeSections.find(section => section.id === "semijoias")!.categories);
  return {lines,subtotal,available:lines.filter(line=>line.available).length,unavailable:lines.filter(line=>!line.available).length,
    method,region:method === "local" ? region : "",ready,feeMin,feeMax,
    totalMin: feeMin === null ? null : subtotal+feeMin,totalMax:feeMax === null ? null : subtotal+feeMax,
    deliveryLabel:method === "pickup" ? "Retirada na Gold" : method === "shipping" ? "Correios ou transportadora · frete sob consulta" : method === "local" && place ? [place.neighborhood,place.city].filter(Boolean).join(" · ") : method === "local" && region === otherRegion ? "Outra localidade · entrega sob consulta" : "Escolha entrega ou retirada",
    postalRestriction:products.some(product => Boolean(items[product.id]) && !jewelry.has(product.category_id)),
  };
}
export function orderSelectionLink(items: Selection, method: DeliveryMethod, region = "") {
  const params = new URLSearchParams({s:encodeSelection(items)});
  if (method) params.set("entrega",method);
  if (method === "local" && region) params.set("r",region);
  return "/solicitacao?"+params;
}
export function orderMessage(estimate: OrderEstimate, link: string, destination = "") {
  const fee=estimate.feeMin===null||estimate.feeMax===null?"Sob consulta":estimate.feeMax===0?"Gratuita":estimate.feeMin===estimate.feeMax?price(estimate.feeMax):price(estimate.feeMin)+" a "+price(estimate.feeMax);
  const total=estimate.totalMin===null||estimate.totalMax===null?price(estimate.subtotal)+" + entrega/frete a combinar":estimate.totalMin===estimate.totalMax?price(estimate.totalMin):price(estimate.totalMin)+" a "+price(estimate.totalMax);
  return ["Olá, Gold! Gostaria de finalizar esta seleção no atendimento.","",
    ...estimate.lines.map(line=>`${line.quantity} × ${line.name}${line.sku?" (ref. "+line.sku+")":""}${line.available?" — "+price(line.cents*line.quantity):" — indisponível, consultar"}`),"",
    "Como receber: "+estimate.deliveryLabel,...(estimate.method==="shipping"&&destination.trim()?["Localidade: "+destination.trim()]:[]),
    "Entrega/retirada: "+fee,"Valor estimado: "+total,"",
    "Seleção: "+link,"",
    "Esta seleção ainda depende de confirmação de preços, disponibilidade, entrega e pagamento com a Gold.",
  ].join("\n");
}
