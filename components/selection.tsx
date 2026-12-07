"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import type { Product } from "@/lib/catalog";
import { encodeSelection, selection, price, type Selection } from "@/lib/rules";
function read(key: string): Selection {
  try {
    const result = selection.safeParse(
      JSON.parse(localStorage.getItem(key) || "{}"),
    );
    return result.success ? result.data : {};
  } catch {
    return {};
  }
}
function persist(key: string, items: Selection) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}
export function ProductActions({
  id,
  available,
}: {
  id: string;
  available: boolean;
}) {
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    setSaved(Boolean(read("gold-favoritos")[id]));
  }, [id]);
  function add(key: string) {
    const items = read(key);
    if (key === "gold-favoritos" && items[id]) delete items[id];
    else
      items[id] =
        key === "gold-favoritos" ? 1 : Math.min(99, (items[id] || 0) + 1);
    if (!selection.safeParse(items).success) {
      setMessage("O limite é de 25 acessórios por lista.");
      return;
    }
    if (!persist(key, items)) {
      setMessage("O navegador bloqueou o armazenamento da seleção.");
      return;
    }
    if (key === "gold-favoritos") setSaved(Boolean(items[id]));
    setMessage(
      key === "gold-favoritos"
        ? items[id]
          ? "Salvo nos favoritos."
          : "Removido dos favoritos."
        : "Adicionado à sacola.",
    );
  }
  return (
    <>
      <div className="actions">
        <button disabled={!available} onClick={() => add("gold-sacola")}>
          Adicionar à sacola
        </button>
        <button
          className="outline"
          aria-pressed={saved}
          onClick={() => add("gold-favoritos")}
        >
          {saved ? "Remover dos favoritos" : "Favoritar"}
        </button>
      </div>
      <p role="status">{message}</p>
    </>
  );
}
export function Share({
  path,
  instagram,
}: {
  path: string;
  instagram: string;
}) {
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  useEffect(() => setLink(new URL(path, location.origin).href), [path]);
  return (
    <>
      <div className="actions">
        <button
          disabled={!link}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setMessage("Link copiado.");
            } catch {
              setMessage("Selecione o endereço abaixo para copiar.");
            }
          }}
        >
          Copiar link
        </button>
        <a
          className="button outline"
          href={instagram}
          target="_blank"
          rel="noopener noreferrer"
        >
          Abrir Instagram
        </a>
      </div>
      <label>
        Link compartilhável
        <input
          readOnly
          value={link}
          onFocus={(e) => e.currentTarget.select()}
        />
      </label>
      <p role="status">{message}</p>
    </>
  );
}
export function Summary({
  items,
  products,
  onChange,
  favorites = false,
}: {
  items: Selection;
  products: Product[];
  onChange?: (id: string, n: number) => void;
  favorites?: boolean;
}) {
  const list = new Map(products.map((p) => [p.id, p]));
  const total = Object.entries(items).reduce((sum, [id, n]) => {
    const p = list.get(id);
    return sum + (p?.available ? (p.promo ?? p.cents) * n : 0);
  }, 0);
  return (
    <>
      <ul className="selection-list">
        {Object.entries(items).map(([id, n]) => {
          const p = list.get(id);
          return (
            <li key={id}>
              {p?.image && (
                <img
                  src={"/media/" + p.image}
                  alt={p.imageAlt || p.name}
                  width="72"
                  height="72"
                />
              )}
              <div>
                {p ? (
                  <>
                    <Link href={"/produto/" + p.id}>{p.name}</Link>
                    <p>
                      Ref. {p.sku} · {price(p.promo ?? p.cents)}
                      {!p.available && " · Indisponível"}
                    </p>
                  </>
                ) : (
                  <p>Acessório removido ou indisponível no catálogo.</p>
                )}
                {!favorites &&
                  (onChange ? (
                    <label>
                      Quantidade
                      <input
                        type="number"
                        aria-label={"Quantidade de " + (p?.name || id)}
                        min={1}
                        max={99}
                        value={n}
                        onChange={(e) => {
                          const v = e.target.valueAsNumber;
                          if (Number.isInteger(v) && v >= 1 && v <= 99)
                            onChange(id, v);
                        }}
                      />
                    </label>
                  ) : (
                    <p>Quantidade: {n}</p>
                  ))}
                {!favorites && Boolean(p?.available) && p && (
                  <p>Subtotal: {price((p.promo ?? p.cents) * n)}</p>
                )}
              </div>
              {onChange && (
                <button className="outline" onClick={() => onChange(id, 0)}>
                  Remover
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {!favorites && (
        <>
          <strong>Total estimado dos itens disponíveis: {price(total)}</strong>
          <p>
            Preços, disponibilidade e condições comerciais serão confirmados
            pelo Instagram.
          </p>
        </>
      )}
    </>
  );
}
export function LocalSelection({
  kind,
  instagram,
}: {
  kind: "favoritos" | "sacola";
  instagram: string;
}) {
  const key = "gold-" + kind;
  const favorites = kind === "favoritos";
  const [items, setItems] = useState<Selection | null>(null);
  const [result, setResult] = useState<{
    query: string;
    products: Product[];
    error: boolean;
  } | null>(null);
  const [status, setStatus] = useState("");
  useEffect(() => {
    const refresh = () => setItems(read(key));
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [key]);
  const query = Object.keys(items || {}).join(",");
  useEffect(() => {
    if (!query) return;
    const abort = new AbortController();
    fetch("/api/catalogo?ids=" + encodeURIComponent(query), {
      signal: abort.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((products) => setResult({ query, products, error: false }))
      .catch(() => {
        if (!abort.signal.aborted)
          setResult({ query, products: [], error: true });
      });
    return () => abort.abort();
  }, [query]);
  function update(next: Selection) {
    if (persist(key, next)) setItems(next);
    else setStatus("Não foi possível salvar a seleção.");
  }
  if (!items) return <p role="status">Carregando seleção…</p>;
  if (!query)
    return (
      <div className="empty">
        <h2>
          {favorites ? "Seus favoritos ficam aqui" : "Sua sacola está vazia"}
        </h2>
        <Link className="button" href="/catalogo">
          Explorar catálogo
        </Link>
      </div>
    );
  if (result?.query !== query)
    return <p role="status">Consultando o catálogo…</p>;
  if (result.error)
    return (
      <p role="alert">
        Não foi possível consultar o catálogo. Recarregue a página.
      </p>
    );
  return (
    <>
      <Summary
        items={items}
        products={result.products}
        favorites={favorites}
        onChange={(id, n) => {
          const next = { ...items };
          if (n) next[id] = n;
          else delete next[id];
          update(next);
        }}
      />
      {!favorites && (
        <>
          <button
            className="outline"
            onClick={() => {
              if (confirm("Limpar todos os itens da sacola?")) update({});
            }}
          >
            Limpar sacola
          </button>
          <Share
            path={
              "/solicitacao?s=" + encodeURIComponent(encodeSelection(items))
            }
            instagram={instagram}
          />
        </>
      )}
      <p role="status">{status}</p>
    </>
  );
}
