import Link from "next/link";
import { cookies } from "next/headers";
import { adminEmail } from "@/lib/admin-mail";
import { currentAdmin } from "@/lib/auth";
import { hasDb, rows } from "@/lib/db";
import { categories, contents, products, productPrice, regions, schedule } from "@/lib/catalog";
import { dateKey, openSlots, price, validDate } from "@/lib/rules";
import { Login } from "@/components/admin-form";
import { ContentForm, GroupForm, ProductForm, RegionForm, ScheduleForm } from "@/components/admin-fields";
import { AdminShell, adminSections } from "@/components/admin-shell";
import { adminSortOptions, resolveAdminSort } from "@/lib/admin-sort";
import { AdminCollection, AdminProductSort } from "@/components/admin-inputs";
import { AdminCalendar } from "@/components/admin-calendar";
import { isCalendarMonth, scheduleRuleKey, scheduleRuleLabel, scheduleRuleSummary } from "@/lib/visit-calendar";
import { GoldIcon } from "@/components/gold-icon";
import { AdminLoginFlorals } from "@/components/admin-login-florals";
export const dynamic = "force-dynamic";

function Badge({ children, active = false }: { children: React.ReactNode; active?: boolean }) {
  return <span className={"admin-badge" + (active ? " admin-badge-active" : "")}>{children}</span>;
}
function Arrow() { return <GoldIcon name="arrow" />; }

export default async function Admin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const admin = await currentAdmin();
  if (!admin) return (
    <section className="admin-login-page">
      <div className="admin-login-story"><AdminLoginFlorals /><Link href="/" className="admin-login-brand"><img src="/marca/flor.webp" alt="" width={64} height={64} />Gold Summer Store</Link><div><p className="admin-overline">UM ESPAÇO SÓ SEU</p><h2>Por trás de cada detalhe, <br />tem você.</h2><p>Cuide das suas peças, conte sua história e deixe a sua Gold pronta para encantar.</p></div><span>Permita-se ser sempre o verão.</span></div>
      <div className="admin-login-side"><div className="admin-login-card"><span className="admin-login-symbol"><GoldIcon name="shield" /></span><p className="admin-overline">BEM-VINDA DE VOLTA</p><h1>Gold Admin</h1><p className="admin-login-intro">Sua loja, organizada. Seu dia, mais leve.</p>{hasDb() ? <Login email={adminEmail} sent={Boolean((await cookies()).get("gold_admin_challenge")?.value)} /> : <p>O acesso administrativo ainda não está disponível.</p>}<Link className="admin-back-link" href="/">Voltar para a loja <Arrow /></Link></div></div>
    </section>
  );
  const query = await searchParams;
  const get = (key: string) => typeof query[key] === "string" ? query[key].slice(0, 120) : "";
  const tab = adminSections.some(section => section.id === get("area")) ? get("area") : "painel";
  const page = Math.max(1, Math.min(10000, parseInt(get("pagina"), 10) || 1));
  let view: React.ReactNode;
  if (tab === "produtos") {
    const sort = resolveAdminSort(get("ordem"), adminSortOptions.produtos, "recentes");
    const [items, groups, collections] = await Promise.all([
      products({ all: true, search: get("q"), category: get("categoria"), availability: get("disponibilidade"), publication: get("publicacao"), sort, limit: 13, offset: (page - 1) * 12 }),
      categories("categories", true), categories("collections", true),
    ]);
    const pageLink = (n: number) => "/admin?" + new URLSearchParams({ area: tab, q: get("q"), categoria: get("categoria"), disponibilidade: get("disponibilidade"), publicacao: get("publicacao"), ordem: sort, pagina: String(n) });
    const clearLink = "/admin?" + new URLSearchParams({area: "produtos", ordem: sort});
    const filtered = Boolean(get("q") || get("categoria") || get("disponibilidade") || get("publicacao"));
    view = <>
      <form className="admin-filters" action="/admin"><input type="hidden" name="area" value={tab} />
        <label className="admin-search-field">Buscar produto<input name="q" placeholder="Nome da peça ou referência…" defaultValue={get("q")} /></label>
        <label>Categoria<select name="categoria" defaultValue={get("categoria")}><option value="">Todas as categorias</option>{groups.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}</select></label>
        <label>Status<select name="publicacao" defaultValue={get("publicacao")}><option value="">Todos os status</option><option value="publicado">Publicado</option><option value="rascunho">Rascunho</option></select></label>
        <label>Disponibilidade<select name="disponibilidade" defaultValue={get("disponibilidade")}><option value="">Todas</option><option value="sim">Disponível</option><option value="nao">Indisponível</option></select></label>
        <AdminProductSort value={sort} />
        <button type="submit"><GoldIcon name="search" />Buscar</button>{filtered && <Link className="admin-clear-filters" href={clearLink}>Limpar filtros</Link>}
      </form>
      <details className="admin-record admin-create" open={get("novo") === "1"}><summary><span className="admin-record-icon"><GoldIcon name="plus" /></span><span><strong>Novo produto</strong><small>Uma nova peça para encantar</small></span><GoldIcon name="chevron" /></summary><div className="admin-record-body"><ProductForm groups={groups} collections={collections} /></div></details>
      {items.length === 0 ? <div className="admin-empty"><span className="admin-empty-icon"><GoldIcon name="bag" /></span><h2>{filtered ? "Nenhuma peça com esses filtros" : "Seu catálogo começa com a primeira peça"}</h2><p>{filtered ? "Experimente outro nome ou remova os filtros para ver todas as peças." : "Adicione fotos, conte os detalhes e salve como rascunho. Publique quando estiver tudo do seu jeito."}</p><Link className="button outline" href={filtered ? clearLink : "/admin?area=produtos&novo=1"}>{filtered ? "Limpar filtros" : "Cadastrar minha primeira peça"}<Arrow /></Link></div> : <div className="admin-list">{items.slice(0, 12).map(product => <details className="admin-record admin-product" key={product.id} open={get("editar") === product.id}><summary>
        <span className="admin-product-thumb">{product.image ? <img src={"/media/" + product.image} alt="" width={64} height={64} /> : <GoldIcon name="bag" />}</span>
        <span className="admin-record-title"><strong>{product.name}</strong><small>{product.sku} · {product.cents ? price(productPrice(product)) : "Preço a definir"}</small></span>
        <span className="admin-record-badges"><Badge active={Boolean(product.published)}>{product.published ? "Publicado" : "Rascunho"}</Badge>{!product.available && <Badge>Indisponível</Badge>}</span><GoldIcon name="chevron" />
      </summary><div className="admin-record-body"><ProductForm p={product} groups={groups} collections={collections} /></div></details>)}</div>}
      {(page > 1 || items.length > 12) && <nav className="admin-pagination" aria-label="Páginas de produtos">{page > 1 && <Link className="button outline" href={pageLink(page - 1)}>Anterior</Link>}<span>Página {page}</span>{items.length > 12 && <Link className="button outline" href={pageLink(page + 1)}>Próxima</Link>}</nav>}
    </>;
  } else if (tab === "categorias" || tab === "colecoes") {
    const table = tab === "categorias" ? "categories" : "collections";
    const list = await categories(table, true);
    const singular = tab === "categorias" ? "categoria" : "coleção";
    view = <>
      <details className="admin-record admin-create"><summary><span className="admin-record-icon"><GoldIcon name="plus" /></span><span><strong>Nova {singular}</strong><small>Organize as peças da sua loja</small></span><GoldIcon name="chevron" /></summary><div className="admin-record-body"><GroupForm table={table} /></div></details>
      <AdminCollection key={table} sortOptions={tab === "categorias" ? adminSortOptions.categorias : adminSortOptions.colecoes} defaultSort="nome-az" initialSort={get("ordem")} label={"Buscar " + singular} placeholder={"Digite o nome da " + singular} items={list.map(group => ({ id: group.id, text: group.name + ("description" in group ? " " + group.description : ""), sort: {name: group.name, createdAt: group.created_at, active: group.active}, children: <details className="admin-record"><summary><span className="admin-record-icon"><GoldIcon name={tab === "categorias" ? "grid" : "layers"} /></span><span className="admin-record-title"><strong>{group.name}</strong>{"description" in group && <small className="admin-group-description">{group.description || "Adicione uma descrição para esta coleção."}</small>}</span><Badge active={Boolean(group.active)}>{group.active ? "Ativo" : "Inativo"}</Badge><GoldIcon name="chevron" /></summary><div className="admin-record-body"><GroupForm group={group} table={table} /></div></details> }))} />
    </>;
  } else if (tab === "conteudo") {
    const list = await contents(true);
    view = <>
      <div className="admin-help-banner"><GoldIcon name="document" /><div><strong>A história da sua marca mora aqui.</strong><p>Abra uma página para editar o texto e a foto. Use a prévia para conferir antes de salvar.</p></div></div>
      <AdminCollection key="conteudo" sortOptions={adminSortOptions.conteudo} defaultSort="posicao-asc" initialSort={get("ordem")} label="Buscar página ou seção" placeholder="Ex.: fundadora, garantia, cuidados…" items={list.map(item => ({ id: item.id, text: item.title + " " + item.id, sort: {name: item.title, createdAt: item.created_at, position: item.position, active: item.visible}, children: <details className="admin-record" open={get("editar") === item.id}><summary><span className="admin-record-icon"><GoldIcon name={item.id === "canais" ? "instagram" : "document"} /></span><span className="admin-record-title"><strong>{item.title}</strong><small>{item.id === "canais" ? "Canais de atendimento" : item.on_home ? "Página inicial" : "Conteúdo institucional"}</small></span><Badge active={Boolean(item.visible)}>{item.visible ? "Visível" : "Oculto"}</Badge><GoldIcon name="chevron" /></summary><div className="admin-record-body">{["historia", "fundadora", "garantia", "cuidados", "privacidade", "contato"].includes(item.id) && <Link className="admin-page-preview-link" href={"/" + item.id} target="_blank" rel="noopener noreferrer">Ver página na loja <GoldIcon name="external" /></Link>}<ContentForm item={item} /></div></details> }))} />
      <details className="admin-record admin-create"><summary><span className="admin-record-icon"><GoldIcon name="plus" /></span><span><strong>Nova seção</strong><small>Adicione conteúdo à página inicial</small></span><GoldIcon name="chevron" /></summary><div className="admin-record-body"><ContentForm /></div></details>
    </>;
  } else if (tab === "visitas") {
    const [places, rules] = await Promise.all([regions(true), schedule()]);
    const calendarNow = new Date();
    const calendarDay = validDate.safeParse(get("dia")).success && isCalendarMonth(get("dia").slice(0,7)) ? get("dia") : dateKey(calendarNow);
    view = <>
      <div className="admin-section-heading"><div><h2>Agenda de visitas</h2><p>Escolha um dia para ver, adicionar ou bloquear horários.</p></div></div>
      <AdminCalendar rules={rules} now={calendarNow.toISOString()} initialDay={calendarDay} />
      {rules.length > 0 && <details className="admin-calendar-all-rules"><summary>Todos os horários cadastrados <span>{rules.length} registros</span></summary><div className="admin-schedule-list"><h3>Horários cadastrados</h3><AdminCollection key="agenda" sortOptions={adminSortOptions.agenda} defaultSort="dia-asc" initialSort={get("ordem_agenda")} sortParam="ordem_agenda" label="Buscar horário" placeholder="Ex.: segunda, especial, bloqueio…" items={rules.map(rule => {
        const description = scheduleRuleLabel(rule) + " " + scheduleRuleSummary(rule);
        return {id: scheduleRuleKey(rule), text: description, sort: {name: description, createdAt: rule.created_at, day: rule.day + " " + rule.time + " " + rule.kind}, children: <ScheduleForm rule={rule} />};
      })} /></div></details>}

      <div className="admin-help-banner"><GoldIcon name="calendar" /><div><strong>As mesmas taxas, em dois lugares.</strong><p>Os valores por bairro aparecem nas entregas e na Gold em sua casa. Preencha em reais: 15,00 para uma taxa de R$ 15.</p></div></div>
      <div className="admin-section-heading"><div><h2>Regiões e taxas</h2><p>Defina onde a Gold chega e o valor para cada região.</p></div><Link href="/entregas" target="_blank" rel="noopener noreferrer">Ver na loja <GoldIcon name="external" /></Link></div>
      <details className="admin-record admin-create"><summary><span className="admin-record-icon"><GoldIcon name="plus" /></span><span><strong>Nova região</strong><small>Amplie os caminhos da Gold</small></span><GoldIcon name="chevron" /></summary><div className="admin-record-body"><RegionForm /></div></details>
      <AdminCollection key="regioes" sortOptions={adminSortOptions.regioes} defaultSort="cidade-az" initialSort={get("ordem")} label="Buscar bairro ou cidade" placeholder="Ex.: Paulas, Centro, Barra do Sul…" items={places.map(region => ({ id: region.id, text: region.neighborhood + " " + region.city, sort: {name: region.neighborhood || region.city, city: region.city, createdAt: region.created_at, price: region.max_fee, active: region.active}, children: <details className="admin-record"><summary><span className="admin-record-icon"><GoldIcon name="external" /></span><span className="admin-record-title"><strong>{region.neighborhood || region.city}</strong><small>{region.neighborhood ? region.city + " · " : ""}{region.max_fee === 0 ? "Gratuita" : region.min_fee === region.max_fee ? price(region.max_fee) : price(region.min_fee) + " a " + price(region.max_fee)}</small></span><Badge active={Boolean(region.active)}>{region.active ? "Atendida" : "Inativa"}</Badge><GoldIcon name="chevron" /></summary><div className="admin-record-body"><RegionForm region={region} /></div></details> }))} />

    </>;
  } else {
    const [[count], collectionList, rules, content, latest, places] = await Promise.all([
      rows<{ total: number; published: number; available: number; unavailable: number }>("SELECT COUNT(*) total,COALESCE(SUM(published=1),0) published,COALESCE(SUM(available=1),0) available,COALESCE(SUM(available=0),0) unavailable FROM products"),
      categories("collections", true), schedule(), contents(true), products({ all: true, limit: 4 }), regions(),
    ]);
    const metrics = [
      { label: "Peças no catálogo", value: count.total, icon: "bag" as const, href: "/admin?area=produtos", help: "Todas as suas peças" },
      { label: "Publicadas", value: count.published, icon: "check" as const, href: "/admin?area=produtos&publicacao=publicado", help: "Visíveis na sua loja" },
      { label: "Em rascunho", value: count.total - count.published, icon: "document" as const, href: "/admin?area=produtos&publicacao=rascunho", help: "Para revisar com calma" },
      { label: "Disponíveis", value: count.available, icon: "heart" as const, href: "/admin?area=produtos&disponibilidade=sim", help: "Prontas para encantar" },
    ];
    const pending = content.filter(item => !item.visible || !item.body.trim());
    const ready = [
      { label: "Adicione suas primeiras peças", done: count.total > 0, href: "/admin?area=produtos&novo=1" },
      { label: "Conte a história da sua marca", done: Boolean(content.find(item => item.id === "historia" && item.visible && item.body.trim())), href: "/admin?area=conteudo&editar=historia" },
      { label: "Confira as regiões e taxas", done: places.length > 0, href: "/admin?area=visitas" },
      { label: "Abra horários para as visitas", done: openSlots(rules).length > 0, href: "/admin?area=visitas" },
    ];
    view = <>
      <section className="admin-welcome"><div><span className="admin-welcome-tag">SEU CUIDADO FAZ A DIFERENÇA</span><h2>Olá, Maria.<br />Vamos cuidar da sua Gold?</h2><p>Uma nova peça, uma história ou um detalhe.<br />Escolha por onde quer começar hoje.</p><Link className="button" href="/admin?area=produtos&novo=1"><GoldIcon name="plus" />Adicionar uma peça</Link></div><img src="/marca/flor.webp" alt="" width={220} height={220} /></section>
      <div className="admin-metrics">{metrics.map(metric => <Link key={metric.label} href={metric.href}><div><span>{metric.label}</span><span className="admin-metric-icon"><GoldIcon name={metric.icon} /></span></div><strong>{metric.value}</strong><small>{metric.help}<GoldIcon name="chevron" /></small></Link>)}</div>
      <div className="admin-section-heading"><div><h2>O que vamos fazer hoje?</h2><p>Os caminhos mais rápidos para cuidar da loja.</p></div></div>
      <div className="admin-shortcuts">{[
        { title: "Atualizar as páginas", text: "Textos, imagens e a história da Gold.", icon: "document" as const, href: "/admin?area=conteudo" },
        { title: "Organizar as coleções", text: collectionList.length + " coleções para reunir suas peças.", icon: "layers" as const, href: "/admin?area=colecoes" },
        { title: "Cuidar das visitas", text: openSlots(rules).length + " horários disponíveis nos próximos 30 dias.", icon: "calendar" as const, href: "/admin?area=visitas" },
      ].map(shortcut => <Link key={shortcut.title} href={shortcut.href}><span className="admin-shortcut-icon"><GoldIcon name={shortcut.icon} /></span><strong>{shortcut.title}</strong><p>{shortcut.text}</p><Arrow /></Link>)}</div>
      <div className="admin-dashboard-bottom"><section className="admin-card"><div className="admin-card-heading"><h2>Últimas peças adicionadas</h2><Link href="/admin?area=produtos">Ver todas <Arrow /></Link></div>{latest.length ? <div className="admin-recent-list">{latest.map(product => <Link key={product.id} href={"/admin?area=produtos&editar=" + product.id}><span className="admin-product-thumb">{product.image ? <img src={"/media/" + product.image} alt="" width={48} height={48} /> : <GoldIcon name="bag" />}</span><span><strong>{product.name}</strong><small>{product.cents ? price(productPrice(product)) : "Preço a definir"}</small></span><Badge active={Boolean(product.published)}>{product.published ? "Publicado" : "Rascunho"}</Badge></Link>)}</div> : <div className="admin-small-empty"><GoldIcon name="bag" /><h3>Um espaço esperando suas peças</h3><p>Quando você cadastrar a primeira, ela aparece aqui.</p><Link href="/admin?area=produtos&novo=1">Adicionar meu primeiro produto <Arrow /></Link></div>}</section>
      <section className="admin-card"><div className="admin-card-heading"><h2>Sua loja, pronta para brilhar</h2><span>{ready.filter(item => item.done).length}/{ready.length}</span></div><div className="admin-checklist">{ready.map(item => <Link key={item.label} href={item.href}><span className={item.done ? "admin-step-done" : "admin-step-pending"}>{item.done ? <GoldIcon name="check" /> : <span />}</span><span>{item.label}</span><GoldIcon name="chevron" /></Link>)}</div><p className="admin-card-note">{pending.length ? pending.length + " conteúdos ainda precisam de revisão." : "Seus conteúdos estão preenchidos e visíveis."} <Link href="/admin?area=conteudo">Conferir páginas</Link></p></section></div>
    </>;
  }
  return <AdminShell tab={tab}>{view}</AdminShell>;
}
