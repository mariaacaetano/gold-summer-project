import { existsSync } from "node:fs";
import { readFile, writeFile, rename } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import mysql from "mysql2/promise";
import { adminEmail } from "../lib/admin-mail.ts";

for (const path of [".env.local", ".env"]) if (existsSync(path)) process.loadEnvFile(path);

if (process.argv[2] === "recover") {
  if (!process.env.DATABASE_URL) throw new Error("Configure DATABASE_URL.");
  const db = await mysql.createConnection(process.env.DATABASE_URL);
  try {
    await db.beginTransaction();
    await db.execute("DELETE s FROM sessions s JOIN admins a ON a.id=s.admin_id WHERE a.email=?", [adminEmail]);
    await db.execute("DELETE FROM admin_email_codes WHERE email=?", [adminEmail]);
    await db.commit();
    console.log("Sessões e códigos da Gold encerrados. Solicite um novo código em /admin.");
  } finally { await db.end(); }
} else {
  if (!process.stdin.isTTY) throw new Error("Execute no seu terminal privado: npm run admin:email");
  const path = ".env.local";
  const source = existsSync(path) ? await readFile(path, "utf8") : await readFile(".env.example", "utf8");
  let hidden = false;
  const output = new Writable({ write(chunk, _encoding, done) { if (!hidden) process.stdout.write(chunk); done(); } });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  try {
    console.log("Acesso por código enviado somente para " + adminEmail);
    console.log("Na conta Google da Gold, ative a verificação em duas etapas e crie uma senha de app:");
    console.log("https://myaccount.google.com/apppasswords");
    process.stdout.write("Cole a senha de app de 16 caracteres (entrada oculta): ");
    hidden = true;
    const password = (await rl.question("")).replace(/\s/g, "");
    hidden = false;
    console.log();
    if (!/^[a-zA-Z0-9]{16}$/.test(password)) throw new Error("Senha de app inválida. Nenhuma configuração foi alterada.");
    const current = existsSync(path) ? await readFile(path, "utf8") : null;
    if (current !== null && current !== source) throw new Error(".env.local mudou. Execute novamente para preservar as alterações.");
    let updated = source;
    for (const [key, value] of Object.entries({ SMTP_HOST: "smtp.gmail.com", SMTP_PORT: "465", SMTP_USER: adminEmail, SMTP_PASSWORD: password })) {
      const pattern = new RegExp("^\\s*" + key + "\\s*=.*$", "gm");
      updated = pattern.test(updated) ? updated.replace(pattern, () => key + "=" + value) : updated.trimEnd() + "\n" + key + "=" + value + "\n";
    }
    const temporary = path + ".email.tmp";
    await writeFile(temporary, updated, { mode: 0o600 });
    await rename(temporary, path);
    console.log("Configuração salva com acesso restrito. A senha não foi exibida.");
    console.log("Aplique npm run db:migrate, reinicie o site e abra /admin para solicitar seu código.");
    console.log("A conta administrativa será criada após a confirmação do primeiro código recebido por e-mail.");
  } finally { rl.close(); }
}
