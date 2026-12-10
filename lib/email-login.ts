import { randomInt, timingSafeEqual } from "node:crypto";
import type { RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { database } from "./db.ts";
import { hash, randomToken } from "./credentials.ts";
import { adminEmail, adminMailReady, sendAdminCode } from "./admin-mail.ts";

const invalid = { message: "Código inválido ou expirado. Solicite um novo código se necessário." };
const digest = (token: string, code: string) => hash("gold-email:" + token + ":" + code);

export async function requestAdminCode(previous?: string) {
  if (!adminMailReady()) return { message: "O envio do código ainda não está disponível." };
  const db = database();
  await db.execute("DELETE FROM attempts WHERE expires_at<=UTC_TIMESTAMP()");
  await db.execute("DELETE FROM admin_email_codes WHERE expires_at<=UTC_TIMESTAMP()");
  const [cooldown] = await db.execute<ResultSetHeader>(
    "INSERT IGNORE INTO attempts VALUES (?,1,UTC_TIMESTAMP()+INTERVAL 1 MINUTE)", [hash("gold-email-cooldown:" + adminEmail)],
  );
  if (cooldown.affectedRows !== 1) return { message: "Aguarde um minuto antes de solicitar outro código." };
  const bucket = hash("gold-email-send:" + adminEmail);
  await db.execute(
    "INSERT INTO attempts VALUES (?,1,UTC_TIMESTAMP()+INTERVAL 15 MINUTE) ON DUPLICATE KEY UPDATE attempts=LEAST(attempts+1,10000)", [bucket],
  );
  const [[limit]] = await db.execute<RowDataPacket[]>("SELECT attempts FROM attempts WHERE bucket=?", [bucket]);
  if (limit.attempts > 5) return { message: "Limite de envios atingido. Aguarde 15 minutos para tentar novamente." };
  const token = randomToken();
  const code = String(randomInt(0, 1000000)).padStart(6, "0");
  await db.execute(
    "INSERT INTO admin_email_codes (token_hash,email,code_hash,expires_at) VALUES (?,?,?,UTC_TIMESTAMP()+INTERVAL 10 MINUTE)",
    [hash(token), adminEmail, digest(token, code)],
  );
  try {
    await sendAdminCode(code);
    await db.execute("UPDATE admin_email_codes SET delivered=1 WHERE token_hash=?", [hash(token)]);
  } catch {
    await db.execute("DELETE FROM admin_email_codes WHERE token_hash=?", [hash(token)]);
    return { message: "Não foi possível enviar o código. Tente novamente em um minuto." };
  }
  if (previous && /^[a-f0-9]{64}$/.test(previous)) await db.execute("DELETE FROM admin_email_codes WHERE token_hash=?", [hash(previous)]);
  return { token, message: "Código enviado. Confira a caixa de entrada e o spam do e-mail da Gold." };
}

export async function verifyAdminCode(token: string, code: string) {
  if (!/^[a-f0-9]{64}$/.test(token) || !/^\d{6}$/.test(code)) return invalid;
  const db = await database().getConnection();
  try {
    await db.beginTransaction();
    const [[challenge]] = await db.execute<RowDataPacket[]>(
      "SELECT email,code_hash,attempts,delivered,expires_at>UTC_TIMESTAMP() AS valid FROM admin_email_codes WHERE token_hash=? FOR UPDATE", [hash(token)],
    );
    if (!challenge || challenge.email !== adminEmail || !challenge.valid || !challenge.delivered || challenge.attempts >= 5) {
      await db.rollback();
      return invalid;
    }
    await db.execute("UPDATE admin_email_codes SET attempts=attempts+1 WHERE token_hash=?", [hash(token)]);
    if (!timingSafeEqual(Buffer.from(challenge.code_hash, "hex"), Buffer.from(digest(token, code), "hex"))) {
      await db.commit();
      return invalid;
    }
    await db.execute("DELETE FROM admin_email_codes WHERE token_hash=?", [hash(token)]);
    await db.execute("INSERT INTO admins (email) VALUES (?) ON DUPLICATE KEY UPDATE email=VALUES(email)", [adminEmail]);
    const [[admin]] = await db.execute<RowDataPacket[]>("SELECT id FROM admins WHERE email=?", [adminEmail]);
    await db.execute("INSERT INTO audit (admin_id,action) VALUES (?,?)", [admin.id, "login-email"]);
    await db.commit();
    return { adminId: Number(admin.id) };
  } catch (error) {
    await db.rollback();
    throw error;
  } finally { db.release(); }
}
