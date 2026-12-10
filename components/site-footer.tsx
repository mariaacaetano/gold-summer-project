import Image from "next/image";
import Link from "next/link";
import { GoldIcon } from "./gold-icon";

export function SiteFooter({ social }: { social: string }) {
  const profile = social.match(/instagram\.com\/([^/?#]+)/)?.[1];
  const year = new Intl.DateTimeFormat("pt-BR", {
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  }).format(new Date());

  return (
    <footer className="gold-footer">
      <div className="gold-footer-main">
        <div className="gold-footer-brand-column">
          <Link href="/" className="gold-footer-brand" aria-label="Gold Summer Store, início">
            <svg className="gold-logo-filter" aria-hidden="true" focusable="false">
              <defs>
                <filter id="gold-footer-logo-colors" colorInterpolationFilters="sRGB">
                  <feColorMatrix type="saturate" values="0" />
                  <feComponentTransfer>
                    <feFuncR type="table" tableValues="0.9569 0.9569 1 1" />
                    <feFuncG type="table" tableValues="0.7765 0.7765 1 1" />
                    <feFuncB type="table" tableValues="0.851 0.851 1 1" />
                  </feComponentTransfer>
                </filter>
              </defs>
            </svg>
            <Image
              src="/marca/assinatura.png"
              alt="Gold Summer Store"
              width={196}
              height={141}
              unoptimized
            />
          </Link>
          <p className="gold-footer-tagline">Permita-se ser sempre o verão.</p>
        </div>

        <section className="gold-footer-column" aria-labelledby="footer-contact-title">
          <h2 id="footer-contact-title">Entre em contato</h2>
          <Link href="/contato">Contato e atendimento</Link>
          <h3 className="gold-footer-subheading">Siga a Gold</h3>
          <a className="gold-footer-social" href={social} aria-label={profile ? "Instagram da Gold: @" + profile : "Instagram da Gold"}>
            <span className="gold-footer-social-icon"><GoldIcon name="instagram" /></span>
            <span>Instagram</span>
          </a>
          <a className="gold-footer-social" href="https://www.tiktok.com/@goldsummerstore" aria-label="TikTok da Gold">
            <span className="gold-footer-social-icon"><GoldIcon name="tiktok" /></span>
            <span>TikTok</span>
          </a>
        </section>

        <section className="gold-footer-column" aria-labelledby="footer-payment-title">
          <h2 id="footer-payment-title">Formas de pagamento</h2>
          <ul className="gold-payment-badges" aria-label="Formas de pagamento aceitas">
            <li className="gold-payment-badge gold-payment-badge--pix">Pix</li>
            <li className="gold-payment-badge gold-payment-badge--visa" aria-label="Cartão de crédito Visa">Visa</li>
            <li className="gold-payment-badge gold-payment-badge--mastercard" aria-label="Cartão de crédito Mastercard">
              <span className="gold-mastercard-mark" aria-hidden="true" />Mastercard
            </li>
            <li className="gold-payment-badge gold-payment-badge--elo" aria-label="Cartão de crédito Elo">Elo</li>
            <li className="gold-payment-badge">Débito</li>
            <li className="gold-payment-badge">Dinheiro</li>
          </ul>
          <h3 className="gold-footer-subheading">Opções de entrega</h3>
          <ul className="gold-footer-delivery">
            <li><Link href="/entregas#retirada">Retirada na Gold</Link></li>
            <li><Link href="/entregas#sao-francisco-do-sul">Entregas em São Francisco do Sul</Link></li>
            <li><Link href="/entregas#barra-do-sul">Entregas em Barra do Sul</Link></li>
            <li><Link href="/entregas#envios">Envios por transportadora/correios</Link></li>
          </ul>
        </section>

        <nav className="gold-footer-column" aria-label="Informações da Gold">
          <h2>Institucional</h2>
          <Link href="/historia">História da Gold</Link>
          <Link href="/fundadora">A fundadora</Link>
          <Link href="/contato">Contato e atendimento</Link>
          <Link href="/gold-em-sua-casa">Gold em sua casa</Link>
          <Link href="/garantia">Garantia</Link>
          <Link href="/cuidados">Cuidados com as peças</Link>
          <Link href="/privacidade">Política de privacidade</Link>
        </nav>

        <section className="gold-footer-column gold-footer-security" aria-labelledby="footer-security-title">
          <h2 id="footer-security-title">Segurança</h2>
          <span className="gold-footer-security-icon" aria-hidden="true"><GoldIcon name="shield" /></span>
          <p>Sua sacola fica salva no seu navegador.</p>
          <Link href="/privacidade">Conheça nossa política de privacidade</Link>
        </section>
      </div>
      <div className="gold-footer-bottom">
        <div className="gold-footer-bottom-inner">
          <p>© {year} Gold Summer Store. Todos os direitos reservados.</p>
          <Link href="/privacidade">Política de privacidade</Link>
        </div>
      </div>
    </footer>
  );
}
