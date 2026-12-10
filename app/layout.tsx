import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource-variable/lora";
import "@fontsource-variable/lora/wght-italic.css";
import "./style.css";
import "./editorial.css";
import "./search.css";
import { instagram } from "@/lib/rules";
import { requireProductionUrl } from "@/lib/db";
import { categories, contents } from "@/lib/catalog";
import { storeSections } from "@/lib/store-sections";
import BrandImage from "@/components/brand-image";
import { GoldIcon } from "@/components/gold-icon";
import { SiteSearch } from "@/components/site-search";
import { SiteFooter } from "@/components/site-footer";
import { GoldMenu } from "@/components/gold-menu";
export const metadata: Metadata = {
  metadataBase: requireProductionUrl(),
  title: {
    default: "Gold Summer Store | Acessórios femininos",
    template: "%s | Gold Summer Store",
  },
  description:
    "Conheça a boutique de acessórios femininos Gold Summer Store e descubra o atendimento Gold em sua casa.",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Gold Summer Store",
    images: ["/marca/assinatura.png"],
  },
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sections, groups] = await Promise.all([contents(), categories()]);
  const settings = sections.find((c) => c.id === "canais");
  const [social] = settings?.body.split("\n") ?? [instagram];
  return (
    <html lang="pt-BR">
      <body>
        <a className="skip" href="#principal">
          Ir para o conteúdo
        </a>
        <header className="gold-header">
          <Link
            className="brand"
            href="/"
            aria-label="Gold Summer Store, início"
          >
            <BrandImage />
          </Link>
          <nav className="gold-primary" aria-label="Menu principal">
            <Link href="/">Home</Link>
            {storeSections.map(({ id, name }) => (
              <Link href={"/catalogo?linha=" + id} key={id}>
                {name}
              </Link>
            ))}
          </nav>
          <div className="gold-header-actions">
            <nav aria-label="Minha seleção">
              <SiteSearch categories={groups.map(({ id, name }) => ({ id, name }))} />
              <Link href="/favoritos" aria-label="Favoritos">
                <GoldIcon name="heart" />
              </Link>
              <Link href="/sacola" aria-label="Sacola">
                <GoldIcon name="bag" />
              </Link>
            </nav>
            <GoldMenu />
          </div>
        </header>
        <main id="principal" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter social={social || instagram} />
      </body>
    </html>
  );
}
