import type {Metadata} from "next";
import {contents,regions} from "@/lib/catalog";
import {instagram} from "@/lib/rules";
import {Checkout} from "@/components/checkout";
import "./checkout.css";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Finalizar pedido",robots:{index:false,follow:false}};
export default async function CheckoutPage(){
  const [content,places]=await Promise.all([contents(),regions()]);
  const social=content.find(page=>page.id==="canais")?.body.split("\n")[0]||instagram;
  return <section className="section page checkout-page"><p className="eyebrow">FALTA POUCO PARA SER SEU</p><h1>Seu pedido</h1><p>Confira as peças, o valor estimado e como prefere receber. A finalização da compra será feita com a Gold no atendimento.</p><Checkout instagram={social} initialRegions={places}/></section>;
}
