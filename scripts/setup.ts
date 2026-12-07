import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import mysql from "mysql2/promise";
import { Secret, TOTP } from "otpauth";
import { hash, passwordHash, randomToken, seal } from "../lib/credentials.ts";
for (const path of [".env.local", ".env"])
  if (existsSync(path)) process.loadEnvFile(path);
if (!process.env.DATABASE_URL) throw new Error("Configure DATABASE_URL.");
const command = process.argv[2];
const db = await mysql.createConnection(process.env.DATABASE_URL);
try {
  if (command === "migrate") {
    const [[lock]] = await db.query<mysql.RowDataPacket[]>(
      "SELECT GET_LOCK(CONCAT('gold:',DATABASE()),15) AS locked",
    );
    if (lock.locked !== 1)
      throw new Error("Não foi possível obter o bloqueio de migração.");
    await db.execute(
      "CREATE TABLE IF NOT EXISTS migrations (version VARCHAR(80) PRIMARY KEY, applied_at DATETIME DEFAULT CURRENT_TIMESTAMP)",
    );
    for (const file of (await readdir("db"))
      .filter((f) => /^\d+.*\.sql$/.test(f))
      .sort()) {
      const [applied] = await db.execute<mysql.RowDataPacket[]>(
        "SELECT version FROM migrations WHERE version=?",
        [file],
      );
      if (applied.length) continue;
      const sql = await readFile("db/" + file, "utf8");
      for (const statement of sql
        .split(/;\s*(?:\r?\n|$)/)
        .map((x) => x.trim())
        .filter(Boolean))
        await db.query(statement);
      await db.execute("INSERT INTO migrations (version) VALUES (?)", [file]);
      console.log("Aplicada", file);
    }
  } else if (command === "admin" || command === "recover") {
    if (!process.stdin.isTTY)
      throw new Error("Execute em um terminal interativo autorizado.");
    let hidden = false;
    const output = new Writable({
      write(chunk, _encoding, callback) {
        if (!hidden) process.stdout.write(chunk);
        callback();
      },
    });
    const rl = createInterface({
      input: process.stdin,
      output,
      terminal: true,
    });
    try {
      const email = (await rl.question("E-mail administrativo: "))
        .trim()
        .toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
        throw new Error("E-mail inválido.");
      const [matches] = await db.execute<mysql.RowDataPacket[]>(
        "SELECT id FROM admins WHERE email=?",
        [email],
      );
      if (command === "recover" && !matches.length)
        throw new Error("Conta não localizada.");
      if (command === "admin" && matches.length)
        throw new Error("A conta já existe.");
      process.stdout.write("Senha nova, mínimo de 14 caracteres: ");
      hidden = true;
      const password = await rl.question("");
      hidden = false;
      console.log();
      if (password.length < 14 || password.length > 160)
        throw new Error("Senha deve ter de 14 a 160 caracteres.");
      const totp = new TOTP({
        issuer: "Gold Summer Store",
        label: email,
        secret: new Secret({ size: 20 }),
      });
      console.log(
        "Adicione este segredo ao autenticador em um terminal privado:",
        totp.secret.base32,
      );
      const code = (
        await rl.question("Primeiro código do autenticador: ")
      ).trim();
      if (totp.validate({ token: code, window: 1 }) === null)
        throw new Error("Código do autenticador inválido.");
      const digest = await passwordHash(password);
      const encrypted = seal(totp.secret.base32);
      const recovery = Array.from({ length: 10 }, () => randomToken(12));
      await db.beginTransaction();
      const id =
        matches[0]?.id ??
        (
          await db.execute<mysql.ResultSetHeader>(
            "INSERT INTO admins (email,password_hash,totp_encrypted) VALUES (?,?,?)",
            [email, digest, encrypted],
          )
        )[0].insertId;
      if (matches.length) {
        await db.execute(
          "UPDATE admins SET password_hash=?,totp_encrypted=?,last_totp=0 WHERE id=?",
          [digest, encrypted, id],
        );
        await db.execute("DELETE FROM sessions WHERE admin_id=?", [id]);
        await db.execute("DELETE FROM recovery_codes WHERE admin_id=?", [id]);
        await db.execute("DELETE FROM attempts WHERE bucket=?", [
          hash("gold:" + id),
        ]);
      }
      for (const token of recovery)
        await db.execute("INSERT INTO recovery_codes VALUES (?,?)", [
          hash(token),
          id,
        ]);
      await db.execute("INSERT INTO audit (admin_id,action) VALUES (?,?)", [
        id,
        command === "recover" ? "admin-recovery" : "admin-provision",
      ]);
      await db.commit();
      console.log(
        "Guarde os códigos de recuperação offline. Cada código pode ser usado uma única vez.",
      );
      console.log(recovery.join("\n"));
    } finally {
      rl.close();
    }
  } else throw new Error("Comandos: migrate, admin e recover.");
} finally {
  await db.end();
}
