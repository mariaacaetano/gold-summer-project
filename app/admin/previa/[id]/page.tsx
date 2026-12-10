import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { photos, products, productPrice } from "@/lib/catalog";
import { itemId, price } from "@/lib/rules";
import { productFinishLabel } from "@/lib/product-finishes";
export const dynamic = "force-dynamic";
export default async function Preview({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!itemId.safeParse(id).success) notFound();
  const [product] = await products({ id, all: true });
  if (!product) notFound();
  const images = await photos(id);
  return (
    <section className="section page editorial">
      <div className="gallery">
        {images.map((photo) => (
          <img
            key={photo.media_id}
            src={"/media/" + photo.media_id}
            alt={photo.alt || product.name}
          />
        ))}
      </div>
      <div>
        <Link className="admin-back-link" href={"/admin?area=produtos&editar=" + id}>← Voltar para editar a peça</Link>
        <p>
          Pré-visualização privada ·{" "}
          {product.published ? "Publicado" : "Rascunho"}
        </p>
        <h1>{product.name}</h1>
        <strong>
          {product.cents ? price(productPrice(product)) : "Preço pendente"}
        </strong>
        <p>{product.description}</p>
        {product.finish && <dl><dt>Banho e material</dt><dd>{productFinishLabel(product.finish)}</dd></dl>}
      </div>
    </section>
  );
}
