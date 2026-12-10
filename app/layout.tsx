import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import "@fontsource-variable/lora";
import "@fontsource-variable/lora/wght-italic.css";
import "./style.css";
import "./editorial.css";
import { email, instagram } from "@/lib/rules";
import { requireProductionUrl } from "@/lib/db";
import { contents } from "@/lib/catalog";
import { storeSections } from "@/lib/store-sections";
import BrandImage from "@/components/brand-image";
import { GoldIcon } from "@/components/gold-icon";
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
  const sections = await contents();
  const settings = sections.find((c) => c.id === "canais");
  const [social, contact] = settings?.body.split("\n") ?? [instagram, email];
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
              <Link href="/catalogo#filtros" aria-label="Buscar no catálogo">
                <GoldIcon name="search" />
              </Link>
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
        <footer className="gold-footer">
          <Link
            href="/"
            className="gold-footer-brand"
            aria-label="Gold Summer Store, início"
          >
            <Image
              src="/marca/assinatura.png"
              alt="Gold Summer Store"
              width={132}
              height={95}
              unoptimized
            />
          </Link>
          <nav aria-label="Informações da Gold">
            <h2>A Gold</h2>
            <Link href="/historia">História da Gold</Link>
            <Link href="/fundadora">Fundadora</Link>
            <Link href="/catalogo">Catálogo</Link>
          </nav>
          <nav aria-label="Atendimento">
            <h2>Atendimento</h2>
            <Link href="/gold-em-sua-casa">Gold em sua casa</Link>
            <Link href="/contato">Contato e atendimento</Link>
            <Link href="/garantia">Garantia</Link>
            <Link href="/cuidados">Cuidados</Link>
            <Link href="/privacidade">Privacidade</Link>
          </nav>
          <div>
            <h2>Siga a Gold</h2>
            <a className="gold-social" href={social || instagram}>
              <GoldIcon name="instagram" /> Instagram
            </a>
            <a href={"mailto:" + (contact || email)}>{contact || email}</a>
          </div>
          <p className="gold-copyright">
            © {new Date().getFullYear()} Gold Summer Store
          </p>
        </footer>
      </body>
    </html>
  );
}
