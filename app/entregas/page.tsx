import type { Metadata } from "next";
import { contents, regions, type Region } from "@/lib/catalog";
import { instagram, price } from "@/lib/rules";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Entregas e taxas",
  alternates: { canonical: "/entregas" },
};

function DeliveryRates({ places }: { places: Region[] }) {
  if (!places.length) {
    return <p>Consulte as regiões atendidas e as taxas pelo Instagram.</p>;
  }
  return (
    <table className="delivery-rates">
      <thead>
        <tr>
          <th scope="col">Bairro ou região</th>
          <th scope="col">Taxa de entrega</th>
        </tr>
      </thead>
      <tbody>
        {places.map((place) => (
          <tr key={place.id}>
            <th scope="row">{place.neighborhood || place.city}</th>
            <td>
              {place.max_fee === 0
                ? "Gratuita"
                : place.min_fee === place.max_fee
                  ? price(place.max_fee)
                  : price(place.min_fee) + " a " + price(place.max_fee)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function DeliveryPage() {
  const [places, content] = await Promise.all([regions(), contents()]);
  const social =
    content.find((c) => c.id === "canais")?.body.split("\n")[0] || instagram;
  return (
    <section className="section page delivery-page">
      <p className="eyebrow">DO SEU JEITO, ATÉ VOCÊ</p>
      <h1>Entregas e taxas</h1>
      <p>
        Escolha a melhor forma de receber suas peças. Confira as taxas por
        região e combine os detalhes pelo Instagram.
      </p>
      <div className="delivery-options">
        <section className="delivery-option" id="retirada" aria-labelledby="pickup-title">
          <h2 id="pickup-title">Retirada na Gold</h2>
          <p><strong>Gratuita.</strong> Combine o endereço e o horário de retirada pelo Instagram.</p>
        </section>
        <section className="delivery-option" id="sao-francisco-do-sul" aria-labelledby="sfs-delivery-title">
          <h2 id="sfs-delivery-title">Entregas em São Francisco do Sul</h2>
          <DeliveryRates places={places.filter((p) => p.city === "São Francisco do Sul")} />
          <p>Outras localidades em São Francisco do Sul: sob consulta pelo Instagram.</p>
        </section>
        <section className="delivery-option" id="barra-do-sul" aria-labelledby="barra-delivery-title">
          <h2 id="barra-delivery-title">Entregas em Barra do Sul</h2>
          <DeliveryRates places={places.filter((p) => ["Barra do Sul", "Balneário Barra do Sul"].includes(p.city))} />
        </section>
        <section className="delivery-option" id="envios" aria-labelledby="shipping-title">
          <h2 id="shipping-title">Envios por transportadora/correios</h2>
          <p>
            O frete dos envios por Correios ou transportadora é calculado
            individualmente para cada pedido, conforme a localidade de destino
            e o peso da caixa.
          </p>
          <p>
            <strong>Os envios pelos Correios são exclusivos para semijoias.</strong>{" "}
            Produtos Natura e Avon não são enviados pelos Correios.
          </p>
          <p>
            Consulte o valor do frete e o prazo pelo Instagram, informando seu
            CEP e as peças escolhidas. O valor é confirmado antes do envio.
          </p>
          <a className="button outline" href={social}>Consultar frete pelo Instagram</a>
        </section>
      </div>
      <a className="button" href={social}>Combinar retirada ou entrega</a>
    </section>
  );
}
