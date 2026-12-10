import { notFound } from "next/navigation";
import { contents } from "@/lib/catalog";
import { email, instagram } from "@/lib/rules";
import { GoldIcon } from "@/components/gold-icon";
import { InstitutionalContent } from "@/components/institutional-content";
import type { Metadata } from "next";
export const dynamic = "force-dynamic";
const titles: Record<string, string> = {
  historia: "História da Gold",
  fundadora: "A fundadora",
  garantia: "Garantia",
  cuidados: "Cuidados com as peças",
  privacidade: "Política de privacidade",
  contato: "Contato e atendimento",
};
function ContentParagraphs({ text }: { text: string }) {
  return text.split(/\r?\n\s*\r?\n/).filter(Boolean).map((paragraph, index) => {
    const bold = paragraph.match(/^\*\*(.+)\*\*$/s);
    return <p key={index}>{bold ? <strong>{bold[1]}</strong> : paragraph}</p>;
  });
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string }>;
}): Promise<Metadata> {
  const { section } = await params;
  return {
    title: titles[section],
    alternates: { canonical: "/" + section },
  };
}
export default async function Institutional({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!Object.hasOwn(titles, section)) notFound();
  const content = await contents();
  const c = content.find((x) => x.id === section);
  const [social, contact] = content
    .find((x) => x.id === "canais")
    ?.body.split("\n") ?? [instagram, email];
  if (section === "fundadora" && c?.image_id) {
    return (
      <section className="section page editorial founder">
        <div className="founder-copy">
          <h1>{c.title}</h1>
          {c.body && <InstitutionalContent text={c.body} />}
        </div>
        <div className="founder-profile">
          <img
            className="founder-portrait"
            src={"/media/" + c.image_id}
            alt="Maria, fundadora da Gold Summer"
            width={1254}
            height={1254}
          />
          <section className="founder-connect" aria-labelledby="founder-connect-title">
            <h2 id="founder-connect-title">Conecte-se comigo</h2>
            <p>Acompanhe minha trajetória e conheça meus projetos.</p>
            <nav className="founder-links" aria-label="Redes profissionais da Maria">
              <a
                href="https://www.linkedin.com/in/mariacaetano2804"
                target="_blank"
                rel="noopener noreferrer"
              >
                LinkedIn
              </a>
              <a
                href="https://github.com/mariaacaetano"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub
              </a>
            </nav>
          </section>
        </div>
      </section>
    );
  }
  return (
    <section className="section page prose">
      <h1>{c?.title || titles[section]}</h1>
      <>
          {c?.image_id && (
            <img src={"/media/" + c.image_id} alt={c.title} loading="lazy" />
          )}
          {c?.body ? (
            section === "garantia" || section === "cuidados" || section === "fundadora" ? (
              <InstitutionalContent text={c.body} />
            ) : (
              <ContentParagraphs text={c.body} />
            )
          ) : section === "privacidade" ? (
            <>
              <p>Ao preparar um pedido, o site consulta as peças e as taxas para mostrar uma estimativa de entrega ou retirada. Não solicitamos dados pessoais ou de pagamento nessa etapa, nem registramos uma compra ou reserva. Em “Próximo passo”, você acessa o atendimento da Gold no Instagram e pode enviar o resumo da seleção para combinar os dados completos, a entrega e o pagamento.</p>
              <p>Ao solicitar uma visita em “Gold em sua casa”, usamos seu nome, e-mail, endereço, região, dia, horário e as peças que você optar por incluir para enviar a solicitação ao e-mail da Gold e uma cópia ao seu e-mail. A visita depende de confirmação. Esses dados ficam no conteúdo dos e-mails, sem aparecer no link compartilhável e sem serem salvos no navegador pelo formulário.</p>
              <p>Para controlar o envio e evitar duplicações, usamos um registro técnico válido por 24 horas, com um resumo de região, horário, taxas e peças, sem nome, e-mail ou endereço em texto aberto. Registros expirados são eliminados no próximo envio de solicitação. Os e-mails recebidos continuam nas caixas de entrada dos destinatários.</p>
              <p>
                O site guarda itens da sacola e a indicação de
                primeira visita no seu navegador. Você pode apagar esses dados
                nas configurações do navegador.
              </p>
              <p>
                Links de solicitação podem incluir referências técnicas dos
                produtos, quantidades, região e horário. A hospedagem pode
                manter registros técnicos, como IP, URL, horário de acesso e
                erros. A área administrativa usa um cookie de sessão.
              </p>
              <p>
                Ao abrir o Instagram, você acessa o serviço da Meta. Para
                dúvidas sobre privacidade, escreva para{" "}
                <a href={"mailto:" + (contact || email)}>{contact || email}</a>.
              </p>
            </>
          ) : section === "contato" ? (
            <p>Quer falar com a Gold? Escolha como prefere entrar em contato.</p>
          ) : (
            <p>
              Conteúdo em preparação. Fale com a Gold para mais informações.
            </p>
          )}
          {section === "contato" && (
            <div className="contact-channels">
              <section id="email" className="contact-card contact-card-email" aria-labelledby="contact-email-title">
                <span className="contact-card-icon"><GoldIcon name="mail" /></span>
                <h2 id="contact-email-title">Contato por e-mail</h2>
                <p>Escreva para a Gold. Será um prazer conversar com você.</p>
                <a className="contact-email-address" href={"mailto:" + (contact || email)}>{contact || email}</a>
                <a className="button" href={"mailto:" + (contact || email)}>Enviar e-mail</a>
              </section>
              <section className="contact-card" aria-labelledby="contact-instagram-title">
                <span className="contact-card-icon"><GoldIcon name="instagram" /></span>
                <h2 id="contact-instagram-title">Atendimento pelo Instagram</h2>
                <p>Para saber mais sobre as peças, tirar dúvidas ou fazer seu pedido, fale com a Gold pelo Instagram.</p>
                <a className="button outline" href={social || instagram}>Conversar no Instagram</a>
              </section>
            </div>
          )}
      </>
    </section>
  );
}
