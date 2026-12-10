import nodemailer from "nodemailer";
import { email } from "./rules.ts";

// The allowlist is independent of editable store content.
export const adminEmail = email;

function mailOptions() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;
  const port = Number(process.env.SMTP_PORT || 465);
  if (!host || !user || !pass || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  const secure = port === 465;
  return {
    host, port, secure,
    requireTLS: !secure && !["localhost", "127.0.0.1", "::1"].includes(host),
    auth: { user, pass },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    logger: false, debug: false,
  };
}

export const adminMailReady = () => mailOptions() !== null;

export async function sendGoldMail(message: {
  to: string; replyTo?: string | {name: string; address: string}; subject: string; text: string;
  messageId?: string; textEncoding?: "base64";
}) {
  const options = mailOptions();
  if (!options) throw new Error("Envio de e-mail não configurado.");
  const result = await nodemailer.createTransport(options).sendMail({
    ...message,
    from: { name: "Gold Summer Store", address: adminEmail },
  });
  if (!result.accepted.map(value => String(value).toLowerCase()).includes(message.to.toLowerCase()))
    throw new Error("Mensagem não aceita pelo servidor de e-mail.");
}

export async function sendAdminCode(code: string) {
  await sendGoldMail({
    to: adminEmail,
    subject: "Seu código de acesso ao Gold Admin",
    text: `Seu código de acesso é: ${code}\n\nEle vale por 10 minutos e só pode ser usado uma vez, no navegador em que você solicitou o acesso.\n\nSe você não solicitou este código, ignore esta mensagem.`,
  });
}
