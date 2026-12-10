import {describe,it,expect} from "vitest";
import {estimateOrder,orderMessage,orderSelectionLink,otherRegion} from "../lib/checkout";
import {decodeSelection} from "../lib/rules";
const piece={id:"brinco",name:"Brinco",sku:"BR-01",cents:6900,promo:5900,available:1,image:null,imageAlt:null,category_id:"brincos"};
const region={id:"paulas",name:"Paulas",city:"São Francisco do Sul",neighborhood:"Paulas",active:1,min_fee:500,max_fee:500};
describe("Estimativa para finalização no atendimento",()=>{
 it("usa o preço promocional e soma a retirada gratuita",()=>{
  const result=estimateOrder({brinco:2},[piece],[region],"pickup");expect(result.subtotal).toBe(11800);expect(result.feeMin).toBe(0);expect(result.totalMax).toBe(11800);expect(result.ready).toBe(true);
 });
 it("soma a taxa local e diferencia taxa fixa, gratuita e faixa",()=>{
  expect(estimateOrder({brinco:2},[piece],[region],"local","paulas").totalMin).toBe(12300);
  const ranged=estimateOrder({brinco:2},[piece],[{...region,min_fee:1000,max_fee:1500}],"local","paulas");expect(ranged.totalMin).toBe(12800);expect(ranged.totalMax).toBe(13300);
  expect(estimateOrder({brinco:2},[piece],[{...region,min_fee:0,max_fee:0}],"local","paulas").totalMin).toBe(11800);
 });
 it("localidade ausente ou inativa não é tratada como entrega grátis",()=>{
  for(const id of ["", "inexistente", "paulas"]){const result=estimateOrder({brinco:1},[piece],[{...region,active:0}],"local",id);expect(result.ready).toBe(false);expect(result.feeMin).toBeNull();expect(result.totalMin).toBeNull();}
 });
 it("frete e outra localidade permanecem sob consulta, sem inventar total final",()=>{
  for(const result of [estimateOrder({brinco:1},[piece],[],"shipping"),estimateOrder({brinco:1},[piece],[],"local",otherRegion)]){expect(result.ready).toBe(true);expect(result.subtotal).toBe(5900);expect(result.feeMin).toBeNull();expect(result.totalMin).toBeNull();}
 });
 it("não inclui peças removidas ou indisponíveis no valor",()=>{
  const result=estimateOrder({brinco:2,fora:1,removido:1},[piece,{...piece,id:"fora",available:0}],[],"pickup");expect(result.subtotal).toBe(11800);expect(result.unavailable).toBe(2);expect(result.available).toBe(1);
 });
 it("avisa quando a seleção contém itens além das semijoias",()=>{
  expect(estimateOrder({brinco:1},[piece],[],"shipping").postalRestriction).toBe(false);
  expect(estimateOrder({brinco:1},[{...piece,category_id:"natura"}],[],"shipping").postalRestriction).toBe(true);
 });
 it("link compartilhável leva somente seleção e opção de entrega",()=>{
  const link=new URL(orderSelectionLink({brinco:2},"local","paulas"),"https://example.test");expect([...link.searchParams.keys()]).toEqual(["s","entrega","r"]);expect(decodeSelection(link.searchParams.get("s")||"")).toEqual({brinco:2});expect(link.searchParams.get("r")).toBe("paulas");
 });
 it("o resumo deixa claros frete pendente e confirmação no atendimento",()=>{
  const message=orderMessage(estimateOrder({brinco:2},[piece],[],"shipping"),"https://example.test/solicitacao?s=1:brinco.2","Joinville, SC");expect(message).toContain("R$ 118,00 + entrega/frete a combinar");expect(message).toContain("Localidade: Joinville, SC");expect(message).toContain("depende de confirmação");
 });
});
