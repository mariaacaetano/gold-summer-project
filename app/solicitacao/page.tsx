import type { Metadata } from "next";
import { products, contents, regions, schedule } from "@/lib/catalog";
import {
  decodeSelection,
  encodeSelection,
  instagram,
  itemId,
  openSlots,
  validDate,
  validTime,
  price,
} from "@/lib/rules";
import { Share, Summary } from "@/components/selection";
import {deliveryMethods,estimateOrder,type DeliveryMethod} from "@/lib/checkout";
import {OrderReview} from "@/components/order-review";
import "../finalizar-pedido/checkout.css";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Solicitação compartilhada",
  robots: { index: false, follow: false },
};
export default async function RequestPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const get = (x: string) =>
    typeof query[x] === "string" ? (query[x] as string) : undefined;
  const items = decodeSelection(get("s"));
  const delivery = get("entrega") as DeliveryMethod | undefined;
  const order = Boolean(items && delivery && deliveryMethods.includes(delivery));
  const regionId = itemId.safeParse(get("r"));
  const date = validDate.safeParse(get("d"));
  const time = validTime.safeParse(get("t"));
  const visit = regionId.success && date.success && time.success;
  const [list, content, places, rules] = await Promise.all([
    items ? products({ ids: Object.keys(items) }) : [],
    contents(),
    visit || (order && delivery === "local") ? regions() : [],
    visit ? schedule() : [],
  ]);
  const location = places.find((r) => r.id === get("r"));
  const available = openSlots(rules).some(
    (s) => s.day === get("d") && s.time === get("t"),
  );
  const params = new URLSearchParams();
  if (items) params.set("s", encodeSelection(items));
  if (visit) {
    params.set("r", regionId.data);
    params.set("d", date.data);
    params.set("t", time.data);
  }
  if (order && delivery) {
    params.set("entrega",delivery);
    if (delivery === "local" && regionId.success) params.set("r",regionId.data);
  }
  const path = "/solicitacao?" + params;
  const orderQuote = order && items && delivery ? estimateOrder(items,list,places,delivery,regionId.success?regionId.data:"") : null;
  return (
    <section className={"section page"+(order?" checkout-page":"")}>
      <h1>{order?"Prévia do pedido":"Solicitação compartilhada"}</h1>
      {visit && !order && (
        <div className="panel">
          <h2>Gold em sua casa</h2>
          {location ? (
            <>
              <p>
                {location.neighborhood ? location.neighborhood + " · " : ""}
                {location.city} · {get("d")?.split("-").reverse().join("/")} às{" "}
                {get("t")}
              </p>
              <p>
                Taxa de visita:{" "}
                {location.min_fee === location.max_fee
                  ? price(location.min_fee)
                  : price(location.min_fee) + " a " + price(location.max_fee)}
              </p>
            </>
          ) : (
            <p>Região indisponível.</p>
          )}
          <p>
            {available && location
              ? "A visita está sujeita à confirmação da Gold."
              : "O horário ou região já não está disponível. Consulte outras opções."}
          </p>
        </div>
      )}
      {orderQuote ? <div className="checkout-card"><p>Como receber: {orderQuote.deliveryLabel}</p><OrderReview estimate={orderQuote}/><p>Esta é uma estimativa. Pedido, disponibilidade, entrega e pagamento serão confirmados com a Gold no atendimento.</p></div> : items ? (
        <Summary items={items} products={list} />
      ) : (
        (!visit || get("s")) && (
          <p role="alert">A seleção está vazia ou o link é inválido.</p>
        )
      )}
      {(items || visit) && (
        <Share
          path={path}
          instagram={
            content.find((x) => x.id === "canais")?.body.split("\n")[0] ||
            instagram
          }
        />
      )}
    </section>
  );
}
