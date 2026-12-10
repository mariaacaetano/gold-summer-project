import { beforeAll, afterAll, beforeEach, describe, expect, it } from "vitest";
import mysql from "mysql2/promise";
import { SMTPServer } from "smtp-server";
import { hash, randomToken } from "../lib/credentials";
import { requestAdminCode, verifyAdminCode } from "../lib/email-login";
import { adminEmail } from "../lib/admin-mail";
import { database } from "../lib/db";

const uri = process.env.GOLD_E2E_DATABASE_URL;
describe.skipIf(!uri)("Acesso por e-mail com MySQL descartável e SMTP local", () => {
  let db: mysql.Connection;
  const messages: { code: string; recipients: string[] }[] = [];
  let rejectMail = false;
  const smtp = new SMTPServer({
    disabledCommands: ["STARTTLS"], allowInsecureAuth: true,
    onAuth(auth, _session, callback) { callback(null, { user: auth.username }); },
    onData(stream, session, callback) {
      let source = "";
      stream.on("data", (chunk) => { source += chunk.toString(); });
      stream.on("end", () => {
        if (rejectMail) return callback(new Error("Falha simulada"));
        const body = source.split("\r\n\r\n").slice(1).join("\r\n\r\n");
        const code = body.match(/\b(\d{6})\b/)?.[1];
        if (!code) return callback(new Error("Código ausente"));
        messages.push({ code, recipients: session.envelope.rcptTo.map((to) => to.address) });
        callback();
      });
    },
  });
  beforeAll(async () => {
    const url = new URL(uri!);
    if (!["localhost", "127.0.0.1"].includes(url.hostname) || !url.pathname.startsWith("/gold_test_")) throw new Error("Use somente um banco local descartável gold_test_.");
    process.env.DATABASE_URL = uri;
    await new Promise<void>((resolve) => smtp.listen(0, "127.0.0.1", resolve));
    const address = smtp.server.address();
    if (!address || typeof address === "string") throw new Error("SMTP local indisponível");
    Object.assign(process.env, { SMTP_HOST: "127.0.0.1", SMTP_PORT: String(address.port), SMTP_USER: "test", SMTP_PASSWORD: "test" });
    db = await mysql.createConnection(uri!);
  });
  beforeEach(async () => {
    messages.length = 0;
    rejectMail = false;
    for (const table of ["sessions", "audit", "recovery_codes", "admin_email_codes", "attempts", "admins"]) await db.query("DELETE FROM " + table);
  });
  afterAll(async () => {
    if (db) await db.end();
    await database().end();
    await new Promise<void>((resolve) => smtp.close(resolve));
  });
  async function sent() {
    const result = await requestAdminCode();
    expect(result.token).toMatch(/^[a-f0-9]{64}$/);
    return { token: result.token!, code: messages.at(-1)!.code };
  }
  it("envia só para a Gold, armazena hashes e aceita o código uma única vez", async () => {
    const { token, code } = await sent();
    expect(messages[0].recipients).toEqual([adminEmail]);
    const [[saved]] = await db.query<mysql.RowDataPacket[]>("SELECT * FROM admin_email_codes");
    expect(saved.token_hash).toBe(hash(token));
    expect(saved.code_hash).not.toBe(code);
    const result = await verifyAdminCode(token, code);
    expect(result).toHaveProperty("adminId");
    expect(await verifyAdminCode(token, code)).toHaveProperty("message");
    const [[admin]] = await db.query<mysql.RowDataPacket[]>("SELECT * FROM admins");
    expect(admin.email).toBe(adminEmail);
    expect(admin.password_hash).toBeNull();
    expect(admin.totp_encrypted).toBeNull();
  });
  it("não aceita código em outro navegador", async () => {
    const { token, code } = await sent();
    expect(await verifyAdminCode(randomToken(), code)).toHaveProperty("message");
    expect(await verifyAdminCode(token, code)).toHaveProperty("adminId");
  });
  it("bloqueia o código após cinco tentativas incorretas", async () => {
    const { token, code } = await sent();
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i++) expect(await verifyAdminCode(token, wrong)).toHaveProperty("message");
    expect(await verifyAdminCode(token, code)).toHaveProperty("message");
  });
  it("rejeita códigos expirados", async () => {
    const { token, code } = await sent();
    await db.query("UPDATE admin_email_codes SET expires_at=UTC_TIMESTAMP()-INTERVAL 1 SECOND");
    expect(await verifyAdminCode(token, code)).toHaveProperty("message");
  });
  it("reenvio substitui o código anterior do navegador", async () => {
    const { token, code } = await sent();
    await db.execute("DELETE FROM attempts WHERE bucket=?", [hash("gold-email-cooldown:" + adminEmail)]);
    const resent = await requestAdminCode(token);
    expect(resent.token).toBeDefined();
    expect(await verifyAdminCode(token, code)).toHaveProperty("message");
    expect(await verifyAdminCode(resent.token!, messages.at(-1)!.code)).toHaveProperty("adminId");
  });
  it("impede dois acessos concorrentes usando o mesmo código", async () => {
    const { token, code } = await sent();
    const results = await Promise.all([verifyAdminCode(token, code), verifyAdminCode(token, code)]);
    expect(results.filter((result) => "adminId" in result)).toHaveLength(1);
  });
  it("limita reenvios por minuto sem gastar a cota de envio", async () => {
    await sent();
    for (let i = 0; i < 6; i++) expect((await requestAdminCode()).message).toContain("um minuto");
    expect(messages).toHaveLength(1);
    const [[row]] = await db.execute<mysql.RowDataPacket[]>("SELECT attempts FROM attempts WHERE bucket=?", [hash("gold-email-send:" + adminEmail)]);
    expect(row.attempts).toBe(1);
  });
  it("limita envios a cinco por quinze minutos", async () => {
    for (let i = 0; i < 5; i++) {
      await db.execute("DELETE FROM attempts WHERE bucket=?", [hash("gold-email-cooldown:" + adminEmail)]);
      await sent();
    }
    await db.execute("DELETE FROM attempts WHERE bucket=?", [hash("gold-email-cooldown:" + adminEmail)]);
    expect((await requestAdminCode()).message).toContain("Limite de envios");
    expect(messages).toHaveLength(5);
  });
  it("falha de entrega não deixa código utilizável", async () => {
    rejectMail = true;
    const result = await requestAdminCode();
    expect(result.token).toBeUndefined();
    const [[row]] = await db.query<mysql.RowDataPacket[]>("SELECT COUNT(*) AS total FROM admin_email_codes");
    expect(row.total).toBe(0);
    expect(messages).toHaveLength(0);
  });
  it("não aceita destinatário diferente da lista autorizada", async () => {
    const { token, code } = await sent();
    await db.query("UPDATE admin_email_codes SET email='outro@example.invalid'");
    expect(await verifyAdminCode(token, code)).toHaveProperty("message");
  });
  it("não aceita código cuja entrega ainda não foi confirmada", async () => {
    const { token, code } = await sent();
    await db.query("UPDATE admin_email_codes SET delivered=0");
    expect(await verifyAdminCode(token, code)).toHaveProperty("message");
  });
});
