import Link from "next/link";
import { cookies } from "next/headers";
import { adminEmail } from "@/lib/admin-mail";
import { currentAdmin } from "@/lib/auth";
import { hasDb, rows } from "@/lib/db";
import {
  categories,
  contents,
  products,
  regions,
  schedule,
} from "@/lib/catalog";
import { openSlots } from "@/lib/rules";
import { Login } from "@/components/admin-form";
import {
  ContentForm,
  GroupForm,
  ProductForm,
  RegionForm,
  ScheduleForm,
} from "@/components/admin-fields";
import { signOut } from "./actions";
export const dynamic = "force-dynamic";
const tabs = [
  ["painel", "Painel"],
  ["produtos", "Produtos"],
  ["categorias", "Categorias"],
  ["colecoes", "Coleções"],
  ["conteudo", "Conteúdo"],
  ["visitas", "Visitas"],
];
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await currentAdmin();
  if (!admin)
    return (
      <section className="section page">
        <h1>Gold Admin</h1>
        <div className="panel">
          {hasDb() ? (
            <Login email={adminEmail} sent={Boolean((await cookies()).get("gold_admin_challenge")?.value)} />
          ) : (
            <p>O painel requer a configuração do banco de dados.</p>
          )}
        </div>
      </section>
    );
  const query = await searchParams;
  const get = (k: string) =>
    typeof query[k] === "string" ? query[k].slice(0, 120) : "";
  const tab = tabs.some(([id]) => id === get("area")) ? get("area") : "painel";
  const page = Math.max(1, Math.min(10000, parseInt(get("pagina"), 10) || 1));
  let view: React.ReactNode;
  if (tab === "produtos") {
    const [items, groups, collections] = await Promise.all([
      products({
        all: true,
        search: get("q"),
        category: get("categoria"),
        availability: get("disponibilidade"),
        limit: 13,
        offset: (page - 1) * 12,
      }),
      categories("categories", true),
      categories("collections", true),
    ]);
    const pageLink = (n: number) =>
      "/admin?" +
      new URLSearchParams({
        area: tab,
        q: get("q"),
        categoria: get("categoria"),
        disponibilidade: get("disponibilidade"),
        pagina: String(n),
      });
    view = (
      <>
        <form className="filters" action="/admin">
          <input type="hidden" name="area" value={tab} />
          <label>
            Busca por nome ou referência
            <input name="q" defaultValue={get("q")} />
          </label>
          <label>
            Categoria
            <select name="categoria" defaultValue={get("categoria")}>
              <option value="">Todas</option>
              {groups.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Disponibilidade
            <select
              name="disponibilidade"
              defaultValue={get("disponibilidade")}
            >
              <option value="">Todas</option>
              <option value="sim">Disponível</option>
              <option value="nao">Indisponível</option>
            </select>
          </label>
          <button>Filtrar</button>
        </form>
        <div className="admin-list">
          <details>
            <summary>Novo produto</summary>
            <ProductForm groups={groups} collections={collections} />
          </details>
          {items.length === 0 && <p>Nenhum produto encontrado.</p>}
          {items.slice(0, 12).map((p) => (
            <details key={p.id}>
              <summary>
                {p.name} · {p.sku} · {p.published ? "Publicado" : "Rascunho"}
              </summary>
              <ProductForm p={p} groups={groups} collections={collections} />
            </details>
          ))}
        </div>
        <div className="actions">
          {page > 1 && <Link href={pageLink(page - 1)}>Anterior</Link>}
          {items.length > 12 && <Link href={pageLink(page + 1)}>Próxima</Link>}
        </div>
      </>
    );
  } else if (tab === "categorias" || tab === "colecoes") {
    const table = tab === "categorias" ? "categories" : "collections";
    const list = await categories(table, true);
    view = (
      <div className="admin-list">
        <details>
          <summary>Novo registro</summary>
          <GroupForm table={table} />
        </details>
        {list.map((group) => (
          <details key={group.id}>
            <summary>
              {group.name}
              {!group.active && " · Inativo"}
            </summary>
            <GroupForm group={group} table={table} />
          </details>
        ))}
      </div>
    );
  } else if (tab === "conteudo") {
    const list = await contents(true);
    view = (
      <div className="admin-list">
        <details>
          <summary>Nova seção</summary>
          <ContentForm />
        </details>
        {list.map((item) => (
          <details key={item.id}>
            <summary>
              {item.title} · {item.visible ? "Visível" : "Oculto"}
            </summary>
            <ContentForm item={item} />
          </details>
        ))}
      </div>
    );
  } else if (tab === "visitas") {
    const [places, rules] = await Promise.all([regions(true), schedule()]);
    view = (
      <>
        <h3>Regiões e taxas</h3>
        <div className="admin-list">
          <details>
            <summary>Nova região</summary>
            <RegionForm />
          </details>
          {places.map((region) => (
            <details key={region.id}>
              <summary>{region.neighborhood || region.city}</summary>
              <RegionForm region={region} />
            </details>
          ))}
        </div>
        <h3 className="actions">Agenda</h3>
        <ScheduleForm />
        {rules.map((rule) => (
          <ScheduleForm key={rule.kind + rule.day + rule.time} rule={rule} />
        ))}
      </>
    );
  } else {
    const [[count], collections, rules, content] = await Promise.all([
      rows<{
        total: number;
        published: number;
        available: number;
        unavailable: number;
      }>(
        "SELECT COUNT(*) total,COALESCE(SUM(published=1),0) published,COALESCE(SUM(available=1),0) available,COALESCE(SUM(available=0),0) unavailable FROM products",
      ),
      categories("collections", true),
      schedule(),
      contents(true),
    ]);
    const metrics = [
      ["Produtos", count.total],
      ["Publicados", count.published],
      ["Rascunhos", count.total - count.published],
      ["Disponíveis", count.available],
      ["Indisponíveis", count.unavailable],
      ["Coleções", collections.length],
      ["Horários nos próximos 30 dias", openSlots(rules).length],
      [
        "Conteúdos pendentes",
        content.filter((c) => !c.visible || !c.body.trim()).length,
      ],
    ];
    view = (
      <div className="metrics">
        {metrics.map(([label, n]) => (
          <div key={label}>
            <strong>{n}</strong>
            {label}
          </div>
        ))}
      </div>
    );
  }
  return (
    <section className="section page">
      <h1>Gold Admin</h1>
      <nav className="admin-nav" aria-label="Gerenciamento">
        {tabs.map(([id, label]) => (
          <Link
            key={id}
            href={"/admin?area=" + id}
            aria-current={id === tab ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="panel">{view}</div>
      <form className="actions" action={signOut}>
        <button className="outline">Sair</button>
        <button className="outline" name="all" value="1">
          Encerrar todas as sessões
        </button>
      </form>
    </section>
  );
}
