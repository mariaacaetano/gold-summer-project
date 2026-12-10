"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  catalogSearchMatches,
  productCategories,
  type SearchCategory,
  type SearchProduct,
} from "@/lib/search";
import { storeSections } from "@/lib/store-sections";
import { price } from "@/lib/rules";
import { GoldIcon } from "./gold-icon";

type Result = { query: string; products: SearchProduct[]; error: boolean };

export function SiteSearch({ categories }: { categories: SearchCategory[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const term = query.trim();
  const searching = term.length >= 2;
  const matches = catalogSearchMatches(term, categories);
  const groups = searching
    ? matches.categories
    : productCategories(categories).slice(0, 8);
  const sections = searching && matches.sections.length
    ? matches.sections
    : storeSections;
  const current = result?.query === term ? result : null;
  const loading = searching && !current;

  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  useEffect(() => {
    const close = () => dialog.current?.close();
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !searching) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/busca?q=" + encodeURIComponent(term), {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Busca indisponível");
        const data = await response.json() as { products: SearchProduct[] };
        if (!controller.signal.aborted) {
          setResult({ query: term, products: data.products, error: false });
        }
      } catch {
        if (!controller.signal.aborted) {
          setResult({ query: term, products: [], error: true });
        }
      }
    }, 250);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [isOpen, searching, term]);

  return (
    <>
      <button
        type="button"
        className="site-search-trigger"
        aria-label="Buscar no site"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="site-search-modal"
        onClick={() => {
          setQuery("");
          setResult(null);
          dialog.current?.showModal();
          setIsOpen(true);
          input.current?.focus();
        }}
      >
        <GoldIcon name="search" />
      </button>
      <dialog
        ref={dialog}
        id="site-search-modal"
        className="site-search-dialog"
        aria-labelledby="site-search-title"
        aria-describedby="site-search-description"
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a")) {
            dialog.current?.close();
          }
          if (event.target === event.currentTarget) {
            const rect = event.currentTarget.getBoundingClientRect();
            if (
              event.clientX < rect.left || event.clientX > rect.right ||
              event.clientY < rect.top || event.clientY > rect.bottom
            ) dialog.current?.close();
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            dialog.current?.close();
            return;
          }
          if (event.key !== "Tab") return;
          const controls = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>("button, input, a[href]"),
          ).filter((control) =>
            !control.matches(":disabled") && control.getClientRects().length > 0,
          );
          const first = controls[0];
          const last = controls.at(-1);
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
      >
        <div className="site-search-content">
          <div className="site-search-heading">
            <h2 id="site-search-title">O que você procura?</h2>
            <button
              type="button"
              className="site-search-close"
              aria-label="Fechar busca"
              onClick={() => dialog.current?.close()}
            >
              <GoldIcon name="close" />
            </button>
          </div>
          <p id="site-search-description">
            Encontre um produto, um tipo de peça ou explore os catálogos da Gold.
          </p>
          <form
            className="site-search-form"
            role="search"
            action="/catalogo"
            onSubmit={() => dialog.current?.close()}
          >
            <label className="sr-only" htmlFor="site-search-input">
              Buscar produtos ou categorias
            </label>
            <input
              ref={input}
              id="site-search-input"
              type="search"
              name="q"
              placeholder="Produto, referência ou categoria"
              autoComplete="off"
              minLength={2}
              maxLength={120}
              required
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button>Pesquisar</button>
          </form>
          {searching ? (
            <section
              className="site-search-products"
              aria-labelledby="site-search-products-title"
              aria-busy={loading}
            >
              <h3 id="site-search-products-title">Produtos</h3>
              <p className="site-search-status" role="status" aria-live="polite">
                {loading ? "Buscando produtos…" : current?.error
                  ? "A busca de produtos está indisponível agora. Você pode explorar as categorias abaixo."
                  : current?.products.length
                    ? `Mostrando ${current.products.length} ${current.products.length === 1 ? "produto" : "produtos"}.`
                    : `Nenhum produto encontrado para “${term}”. Tente outro termo ou explore os catálogos abaixo.`}
              </p>
              {!!current?.products.length && (
                <>
                  <ul className="site-search-product-list">
                    {current.products.map((product) => (
                      <li key={product.id}>
                        <Link href={"/produto/" + encodeURIComponent(product.id)}>
                          {product.image ? (
                            <img
                              src={"/media/" + encodeURIComponent(product.image)}
                              alt=""
                              width={56}
                              height={56}
                            />
                          ) : (
                            <span className="site-search-product-placeholder" aria-hidden="true">
                              <GoldIcon name="bag" />
                            </span>
                          )}
                          <span className="site-search-product-copy">
                            <strong>{product.name}</strong>
                            <span>
                              {price(product.cents)}{!product.available && " · Indisponível"}
                            </span>
                            <small>Ref. {product.sku}</small>
                          </span>
                          <span aria-hidden="true">↗</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link
                    className="site-search-all-results"
                    href={"/catalogo?q=" + encodeURIComponent(term)}
                  >
                    Ver resultados no catálogo <span aria-hidden="true">↗</span>
                  </Link>
                </>
              )}
            </section>
          ) : (
            <p className="site-search-status">
              Digite pelo menos 2 caracteres para buscar produtos ou escolha uma categoria.
            </p>
          )}
          <div className="site-search-destinations">
            {groups.length > 0 && (
              <section aria-labelledby="site-search-categories-title">
                <h3 id="site-search-categories-title">Tipos de produto</h3>
                <div className="site-search-links">
                  {groups.map(({ id, name }) => (
                    <Link key={id} href={"/catalogo?categoria=" + encodeURIComponent(id)}>
                      {name}<span aria-hidden="true">↗</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
            <section aria-labelledby="site-search-sections-title">
              <h3 id="site-search-sections-title">
                {searching && matches.sections.length ? "Catálogos relacionados" : "Explore os catálogos"}
              </h3>
              <div className="site-search-links">
                {sections.map(({ id, name }) => (
                  <Link key={id} href={"/catalogo?linha=" + id}>
                    {name}<span aria-hidden="true">↗</span>
                  </Link>
                ))}
              </div>
            </section>
          </div>
          <Link className="site-search-browse" href="/catalogo">
            Explorar catálogo completo <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </dialog>
    </>
  );
}
