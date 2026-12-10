import Link from "next/link";
import { GoldIcon } from "./gold-icon";
import { signOut } from "@/app/admin/actions";

export const adminSections = [
  { id: "painel", label: "Painel", icon: "dashboard", description: "Uma visão geral da sua Gold, com tudo o que precisa de atenção." },
  { id: "produtos", label: "Produtos", icon: "bag", description: "Cadastre suas peças, escolha as fotos e cuide do catálogo." },
  { id: "categorias", label: "Categorias", icon: "grid", description: "Organize suas peças para facilitar a descoberta na loja." },
  { id: "colecoes", label: "Coleções", icon: "layers", description: "Reúna peças que contam a mesma história." },
  { id: "conteudo", label: "Conteúdo", icon: "document", description: "Sua voz em cada página. Edite textos, imagens e informações." },
  { id: "visitas", label: "Visitas e entregas", icon: "calendar", description: "Cuide das regiões atendidas, das taxas e dos seus horários." },
] as const;

export function AdminShell({ tab, children }: { tab: string; children: React.ReactNode }) {
  const section = adminSections.find(item => item.id === tab) || adminSections[0];
  return (
    <div className="admin-workspace">
      <aside className="admin-sidebar">
        <Link href="/admin" className="admin-brand" aria-label="Gold Admin, início"><img src="/marca/flor.webp" alt="" width={48} height={48} /><span>Gold Summer<small>Seu espaço de gestão</small></span></Link>
        <p className="admin-nav-label">SUA LOJA</p>
        <nav className="admin-navigation" aria-label="Gerenciamento">{adminSections.map(item => <Link key={item.id} href={"/admin?area=" + item.id} aria-current={tab === item.id ? "page" : undefined}><GoldIcon name={item.icon} /><span>{item.label}</span>{tab === item.id && <span className="admin-nav-dot" aria-hidden="true" />}</Link>)}</nav>
        <div className="admin-sidebar-bottom"><Link href="/" className="admin-store-link"><GoldIcon name="external" />Ver minha loja</Link><form action={signOut}><button className="admin-signout"><GoldIcon name="logout" />Sair do painel</button></form></div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar"><span>GOLD SUMMER <span aria-hidden="true">/</span> <strong>{section.label}</strong></span><Link className="admin-mobile-store" href="/" target="_blank" rel="noopener noreferrer">Ver minha loja <GoldIcon name="external" /></Link><div className="admin-account"><span className="admin-avatar" aria-hidden="true">M</span><span>Maria<small>Proprietária</small></span></div></header>
        <div className="admin-page-content">
          <div className="admin-page-heading"><div><p className="admin-overline">DO SEU JEITO, SEMPRE GOLD</p><h1>{section.label}</h1><p>{section.description}</p></div>{tab === "produtos" && <Link className="button admin-primary" href="/admin?area=produtos&novo=1"><GoldIcon name="plus" />Novo produto</Link>}</div>
          {children}
          <footer className="admin-session-footer"><span>Feito para cuidar da sua Gold.</span><form action={signOut}><button className="admin-quiet-button" name="all" value="1">Encerrar todas as sessões</button></form></footer>
        </div>
      </div>
    </div>
  );
}
