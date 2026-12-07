import Link from "next/link";
import { productPrice, type Product } from "@/lib/catalog";
import { price } from "@/lib/rules";
export function ProductCard({ product: p }: { product: Product }) {
  return (
    <article className="product">
      <Link href={"/produto/" + p.id}>
        {p.image && (
          <img
            loading="lazy"
            src={"/media/" + p.image}
            alt={p.imageAlt || p.name}
            width="480"
            height="480"
          />
        )}
        <div>
          <h3>{p.name}</h3>
          {p.promo !== null && <del>{price(p.cents)}</del>}{" "}
          <strong>{price(productPrice(p))}</strong>
          {!p.available && <p>Indisponível</p>}
        </div>
      </Link>
    </article>
  );
}
