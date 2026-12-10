import type { Metadata } from "next";
import { contents, regions, schedule } from "@/lib/catalog";
import { instagram, openSlots, price } from "@/lib/rules";
import Visit from "@/components/visit";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Gold em sua casa",
  alternates: { canonical: "/gold-em-sua-casa" },
};
export default async function VisitPage() {
  const [places, rules, content] = await Promise.all([
    regions(),
    schedule(),
    contents(),
  ]);
  const social =
    content.find((c) => c.id === "canais")?.body.split("\n")[0] || instagram;
  return (
    <section className="section page">
      <p className="eyebrow">ATENDIMENTO DOMICILIAR</p>
      <h1>Gold em sua casa</h1>
      <p>
        Escolha uma região e um horário para solicitar a visita. A confirmação é
        feita pelo Instagram.
      </p>
      <Visit regions={places} slots={openSlots(rules)} instagram={social} />
      <h2>Regiões e taxas</h2>
      {places.length ? (
        <ul className="regions">
          {places.map((r) => (
            <li key={r.id}>
              {r.neighborhood && r.neighborhood + " · "}
              {r.city}
              <strong>
                {r.max_fee === 0
                  ? "Gratuita"
                  : r.min_fee === r.max_fee
                    ? price(r.max_fee)
                    : price(r.min_fee) + " a " + price(r.max_fee)}
              </strong>
            </li>
          ))}
        </ul>
      ) : (
        <p>Consulte as regiões diretamente com a Gold.</p>
      )}
      <p>Outras localidades em São Francisco do Sul: sob consulta pelo Instagram.</p>
      <a className="button outline" href={social}>
        Falar pelo Instagram
      </a>
    </section>
  );
}
