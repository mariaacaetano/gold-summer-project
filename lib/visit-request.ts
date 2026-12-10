import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { adminEmail, adminMailReady, sendGoldMail } from "./admin-mail";
import { transaction } from "./admin-data";
import { products, regions, schedule } from "./catalog";
import { hash } from "./credentials";
import { hasDb, requireProductionUrl, rows } from "./db";
import { encodeSelection, itemId, openSlots, price, selection, validDate, validTime } from "./rules";

const line = (max: number) => z.string().trim().min(2).max(max).refine(value => !/[\r\n\x00-\x1f]/.test(value));
export const visitRequestSchema = z.object({
  id: z.uuid(), name: line(120), email: z.email().max(254).transform(value => value.toLowerCase()),
  address: z.string().trim().min(10).max(600).refine(value => !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value)),
  region: itemId, day: validDate, time: validTime, items: selection,
  company: z.literal(""),
});
type VisitInput = z.infer<typeof visitRequestSchema>;
type VisitSummary = {
  day: string; time: string; region: string; feeMin: number; feeMax: number;
  items: {name: string; sku: string | null; quantity: number; cents: number; available: boolean}[];
  total: number; link: string;
};
type Delivery = {
  id: string; payload_hash: string; summary: VisitSummary; gold_sent: number; customer_sent: number; busy?: number;
};
export type VisitRequestState = { message: string; id?: string; ok?: boolean; code?: "unavailable" | "partial" };
class VisitError extends Error { constructor(message: string, public code?: "unavailable") { super(message); } }
const fingerprint = (input: VisitInput) => hash(JSON.stringify({
  ...input, items: Object.fromEntries(Object.entries(input.items).sort(([a],[b]) => a.localeCompare(b))),
}));

async function snapshot(input: VisitInput): Promise<VisitSummary> {
  const [places, rules, list] = await Promise.all([
    regions(), schedule(), Object.keys(input.items).length ? products({ids: Object.keys(input.items)}) : [],
  ]);
  const region = places.find(region => region.id === input.region);
  if (!region) throw new VisitError("Escolha uma região atendida pela Gold.");
  if (!openSlots(rules).some(slot => slot.day === input.day && slot.time === input.time))
    throw new VisitError("Esse horário não está mais disponível. Escolha outro no calendário.", "unavailable");
  const items = Object.entries(input.items).map(([id,quantity]) => {
    const product = list.find(product => product.id === id);
    return {name: product?.name || "Item removido ou indisponível no catálogo", sku: product?.sku || null,
      quantity, cents: product ? product.promo ?? product.cents : 0, available: Boolean(product?.available)};
  });
  const query = new URLSearchParams({r: input.region, d: input.day, t: input.time});
  if (Object.keys(input.items).length) query.set("s", encodeSelection(input.items));
  return {day: input.day, time: input.time,
    region: [region.neighborhood,region.city].filter(Boolean).join(" · "), feeMin: region.min_fee, feeMax: region.max_fee,
    items, total: items.reduce((sum,item) => sum + (item.available ? item.cents*item.quantity : 0),0),
    link: new URL("/solicitacao?"+query,requireProductionUrl()).href};
}

export function visitRequestMessage(input: Pick<VisitInput,"id"|"name"|"email"|"address">, summary: VisitSummary) {
  const fee = summary.feeMax === 0 ? "Gratuita" : summary.feeMin === summary.feeMax ? price(summary.feeMax) : `${price(summary.feeMin)} a ${price(summary.feeMax)} (valor final a confirmar)`;
  return {
    subject: `Solicitação de visita Gold — ${input.id.slice(0,8)}`,
    text: ["Gold em sua casa", "SOLICITAÇÃO PENDENTE DE CONFIRMAÇÃO", "",
      "Recebemos esta solicitação. O horário ainda não está reservado: a visita depende da confirmação da Gold.", "",
      `Referência: ${input.id.slice(0,8)}`, `Nome: ${input.name}`, `E-mail: ${input.email}`, `Endereço: ${input.address}`,
      `Região: ${summary.region}`, `Data: ${summary.day.split("-").reverse().join("/")}`, `Horário: ${summary.time} (São Paulo)`, `Taxa de visita: ${fee}`, "",
      summary.items.length ? "Peças selecionadas:" : "Visita solicitada sem peças selecionadas.",
      ...summary.items.map(item => `- ${item.quantity} × ${item.name}${item.sku ? ` (ref. ${item.sku})` : ""}${item.available ? ` — ${price(item.cents)} cada · subtotal ${price(item.cents*item.quantity)}` : " — indisponível, consultar a Gold"}`),
      ...(summary.items.length ? [`Total estimado das peças disponíveis: ${price(summary.total)}`, "Preços e disponibilidade serão confirmados no atendimento. A taxa de visita é informada separadamente."] : []), "",
      `Consultar seleção e visita: ${summary.link}`, "",
      "Uma cópia desta solicitação é enviada à cliente e à Gold. Para conversar sobre a solicitação, responda a este e-mail.",
      "Gold Summer Store · Permita-se ser sempre o verão.",
    ].join("\n"),
  };
}

async function rate(db: PoolConnection, key: string, max: number, seconds: number) {
  const bucket = hash(key);
  await db.execute("INSERT INTO attempts (bucket,attempts,expires_at) VALUES (?,1,TIMESTAMPADD(SECOND,?,UTC_TIMESTAMP())) ON DUPLICATE KEY UPDATE attempts=LEAST(attempts+1,10000)",[bucket,seconds]);
  const [[limit]] = await db.execute<RowDataPacket[]>("SELECT attempts FROM attempts WHERE bucket=?",[bucket]);
  return Number(limit.attempts) <= max;
}

export async function submitVisitRequest(raw: unknown, ip: string): Promise<VisitRequestState> {
  const parsed = visitRequestSchema.safeParse(raw);
  if (!parsed.success) return {message:"Confira nome, e-mail, endereço, região e horário antes de enviar."};
  const input = parsed.data, payloadHash = fingerprint(input);
  if (!hasDb() || !adminMailReady()) return {id:input.id,message:"O envio por e-mail está indisponível agora. Tente novamente mais tarde ou fale com a Gold pelo Instagram."};
  let token: string | undefined;
  try {
    await transaction(async db => {
      await db.execute("DELETE FROM visit_requests WHERE created_at < UTC_TIMESTAMP()-INTERVAL 1 DAY AND (processing_until IS NULL OR processing_until<UTC_TIMESTAMP())");
      await db.execute("DELETE FROM attempts WHERE expires_at<=UTC_TIMESTAMP()");
    });
    const [existing] = await rows<Delivery>("SELECT * FROM visit_requests WHERE id=?",[input.id]);
    if (existing && existing.payload_hash !== payloadHash) throw new VisitError("Os dados desta solicitação foram alterados. Faça uma nova solicitação.");
    const summary = existing?.summary || await snapshot(input);
    const lease = randomUUID();
    const claim = await transaction(async db => {
      await db.execute("INSERT IGNORE INTO visit_requests (id,payload_hash,summary) VALUES (?,?,?)",[input.id,payloadHash,JSON.stringify(summary)]);
      const [[row]] = await db.execute<RowDataPacket[]>("SELECT *,processing_until>UTC_TIMESTAMP() AS busy FROM visit_requests WHERE id=? FOR UPDATE",[input.id]);
      if (row.payload_hash !== payloadHash) throw new VisitError("Os dados desta solicitação foram alterados. Faça uma nova solicitação.");
      if (row.gold_sent && row.customer_sent) return {delivery: row as Delivery};
      if (row.busy) return {message:"Sua solicitação está sendo enviada. Aguarde alguns instantes antes de tentar novamente."};
      const limits = [
        await rate(db,"gold-visit-email:"+input.email,5,900), await rate(db,"gold-visit-ip:"+ip,10,900), await rate(db,"gold-visit-global",50,3600),
      ];
      if (!limits.every(Boolean)) return {message:"Muitas solicitações em poucos minutos. Aguarde para tentar novamente."};
      await db.execute("UPDATE visit_requests SET lease_token=?,processing_until=UTC_TIMESTAMP()+INTERVAL 2 MINUTE WHERE id=?",[lease,input.id]);
      return {delivery: row as Delivery, lease};
    });
    if ("message" in claim) return {id:input.id,message:claim.message!};
    if (!claim.lease) return {id:input.id,ok:true,message:"Solicitação enviada à Gold e ao seu e-mail. Aguarde a confirmação da visita."};
    token = claim.lease;
    const delivery = claim.delivery;
    const message = visitRequestMessage(input,delivery.summary);
    for (const recipient of ["gold","customer"] as const) {
      if (delivery[recipient+"_sent" as "gold_sent"|"customer_sent"]) continue;
      if (recipient === "customer" && input.email === adminEmail && delivery.gold_sent) {
        await transaction(db => db.execute("UPDATE visit_requests SET customer_sent=1 WHERE id=? AND lease_token=?",[input.id,token!]));
        continue;
      }
      await sendGoldMail({...message, to: recipient === "gold" ? adminEmail : input.email,
        replyTo: recipient === "gold" ? {name: input.name,address: input.email} : adminEmail,
        textEncoding:"base64", messageId:`<gold-visit-${input.id}-${recipient}@gmail.com>`});
      await transaction(db => db.execute(`UPDATE visit_requests SET ${recipient === "gold" ? "gold_sent" : "customer_sent"}=1 WHERE id=? AND lease_token=?`,[input.id,token!]));
      delivery[recipient+"_sent" as "gold_sent"|"customer_sent"] = 1;
    }
    return {id:input.id,ok:true,message:"Solicitação enviada à Gold e ao seu e-mail. Aguarde a confirmação da visita."};
  } catch(error) {
    if (error instanceof VisitError) return {id:input.id,message:error.message,code:error.code};
    // No customer data or SMTP error details are logged or returned.
    const [delivery] = await rows<Delivery>("SELECT gold_sent,customer_sent FROM visit_requests WHERE id=? AND payload_hash=?",[input.id,payloadHash]).catch(()=>[]);
    return {id:input.id,code:"partial",message:delivery?.gold_sent ? "A Gold recebeu sua solicitação, mas não conseguimos enviar sua cópia. Tente novamente para receber o e-mail, sem reenviar à Gold." : "Não foi possível enviar a solicitação agora. Tente novamente ou fale com a Gold pelo Instagram."};
  } finally {
    if (token) await transaction(db=>db.execute("UPDATE visit_requests SET processing_until=NULL,lease_token=NULL WHERE id=? AND lease_token=?",[input.id,token!])).catch(()=>{});
  }
}
