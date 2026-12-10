import type { Metadata } from "next";
import Link from "next/link";
import { categories, products } from "@/lib/catalog";
import { ProductCard } from "@/components/product";
import { CatalogFilters } from "@/components/catalog-filters";
import { storeSections } from "@/lib/store-sections";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Catálogo",
  alternates: { canonical: "/catalogo" },
};
type Params = Record<string, string | string[] | undefined>;
export default async function Catalog({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const val = (key: string) =>
    typeof params[key] === "string" ? params[key].slice(0, 120) : "";
  const money = (key: string) =>
    /^\d{1,7}(?:[.,]\d{1,2})?$/.test(val(key))
      ? Math.round(Number(val(key).replace(",", ".")) * 100)
      : undefined;
  const page = Math.max(
    1,
    Math.min(10000, Number.parseInt(val("pagina")) || 1),
  );
  const sectionId = ["natura", "avon"].includes(val("linha"))
    ? "natura-avon"
    : val("linha");
  const section = storeSections.find(({ id }) => id === sectionId);
  const [groups, collections] = await Promise.all([
    categories(),
    categories("collections"),
  ]);
  const items = await products({
    search: val("q"),
    category: val("categoria"),
    categoryIds: section?.categories,
    collection: val("colecao"),
    availability: val("disponibilidade"),
    launch: val("lancamentos") === "sim",
    min: money("min"),
    max: money("max"),
    limit: 25,
    offset: (page - 1) * 24,
  });
  const pageLink = (n: number) =>
    "?" +
    new URLSearchParams({
      ...Object.fromEntries(
        Object.entries(params).filter(([, v]) => typeof v === "string") as [
          string,
          string,
        ][],
      ),
      pagina: String(n),
    }).toString();
  return (
    <section className="section page catalog-page">
      <p className="eyebrow">GOLD SUMMER STORE</p>
      <h1>{section?.name ?? "Catálogo"}</h1>
      <div className="catalog-layout">
        <CatalogFilters key={JSON.stringify(params)}>
          <form
            className="filters"
            action="/catalogo"
          >
            {section && <input type="hidden" name="linha" value={section.id} />}
            <label>
              Buscar por nome ou referência
              <input name="q" defaultValue={val("q")} maxLength={120} />
            </label>
            <label>
              Categoria
              <select name="categoria" defaultValue={val("categoria")}>
                <option value="">Todas</option>
                {groups
                  .filter(
                    ({ id }) =>
                      id !== "semijoias" &&
                      (!section || section.categories.includes(id)),
                  )
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Coleção
              <select name="colecao" defaultValue={val("colecao")}>
                <option value="">Todas</option>
                {collections.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
        <label>
          Disponibilidade
          <select name="disponibilidade" defaultValue={val("disponibilidade")}>
            <option value="">Todas</option>
            <option value="sim">Disponível</option>
            <option value="nao">Indisponível</option>
          </select>
        </label>
            <label>
              Preço mínimo (R$)
              <input name="min" defaultValue={val("min")} inputMode="decimal" />
            </label>
            <label>
              Preço máximo (R$)
              <input name="max" defaultValue={val("max")} inputMode="decimal" />
            </label>
            <label className="check">
              <input
                type="checkbox"
                name="lancamentos"
                value="sim"
                defaultChecked={val("lancamentos") === "sim"}
              />{" "}
              Só lançamentos
            </label>
            <div className="actions">
              <button>Aplicar filtros</button>
              <Link href={section ? "/catalogo?linha=" + section.id : "/catalogo"}>
                Limpar
              </Link>
            </div>
          </form>
        </CatalogFilters>
        <div className="catalog-results">
          {items.length ? (
            <div className="grid">
              {items.slice(0, 24).map((p) => (
                <ProductCard product={p} key={p.id} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <h2>
                {Object.keys(params).some((k) => val(k))
                  ? section
                    ? "Nenhum produto encontrado"
                    : "Nenhum acessório encontrado"
                  : "O catálogo está sendo preparado"}
              </h2>
              <p>
                {Object.keys(params).some((k) => val(k))
                  ? "Experimente ajustar a busca ou limpar os filtros."
                  : "Você pode acompanhar a Gold pelo Instagram."}
              </p>
            </div>
          )}
          <nav className="actions" aria-label="Páginas do catálogo">
            {page > 1 && <Link href={pageLink(page - 1)}>Anterior</Link>}
            {items.length > 24 && <Link href={pageLink(page + 1)}>Próxima</Link>}
          </nav>
        </div>
      </div>
    </section>
  );
}
