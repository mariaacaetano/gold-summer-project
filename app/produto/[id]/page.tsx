import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { products, photos, productPrice } from "@/lib/catalog";
import { itemId, price } from "@/lib/rules";
import { ProductActions } from "@/components/selection";
import { productFinishLabel } from "@/lib/product-finishes";
export const dynamic = "force-dynamic";
const find = async (id: string) =>
  itemId.safeParse(id).success ? (await products({ id }))[0] : undefined;
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const p = await find(id);
  return p
    ? {
        title: p.name,
        description: p.description,
        alternates: { canonical: "/produto/" + id },
        openGraph: { images: p.image ? ["/media/" + p.image] : [] },
      }
    : { robots: { index: false } };
}
export default async function Detail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const p = await find(id);
  if (!p) notFound();
  const gallery = await photos(p.id);
  return (
    <section
      className="section page editorial"
      itemScope
      itemType="https://schema.org/Product"
    >
      <meta itemProp="sku" content={p.sku} />
      <div className="gallery">
        {gallery.map((x, i) => (
          <img
            itemProp="image"
            key={x.media_id}
            src={"/media/" + x.media_id}
            alt={x.alt || p.name}
            width="560"
            height="560"
            loading={i ? "lazy" : "eager"}
          />
        ))}
      </div>
      <div>
        <p className="eyebrow">REF. {p.sku}</p>
        <h1 itemProp="name">{p.name}</h1>
        <div itemProp="offers" itemScope itemType="https://schema.org/Offer">
          <meta itemProp="priceCurrency" content="BRL" />
          <meta itemProp="price" content={(productPrice(p) / 100).toFixed(2)} />
          <link
            itemProp="availability"
            href={
              p.available
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock"
            }
          />
          {p.promo !== null && <del>{price(p.cents)}</del>}{" "}
          <strong>{price(productPrice(p))}</strong>
          <p>{p.available ? "Disponível" : "Indisponível"}</p>
        </div>
        <ProductActions id={p.id} available={Boolean(p.available)} />
        <p itemProp="description" className="prose">
          {p.description}
        </p>
        <dl>
          {[
            ["Banho e material", productFinishLabel(p.finish)],
            ["Material", p.material],
            ["Dimensões", p.dimensions],
            ["Cuidados", p.care],
            ["Garantia", p.warranty],
          ]
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
        </dl>
        <p>
          <a href="/garantia">Garantia</a>
        </p>
      </div>
    </section>
  );
}
