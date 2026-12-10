import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import mysql from "mysql2/promise";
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
  } else throw new Error("Use migrate. Para configurar o admin, execute npm run admin:email.");
} finally {
  await db.end();
}
