import { spawn, type ChildProcess } from "node:child_process";
import { createPublicKey, randomBytes } from "node:crypto";
import { createWriteStream, existsSync } from "node:fs";
import { chmod, copyFile, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { createGzip } from "node:zlib";

const root = fileURLToPath(new URL("../", import.meta.url));
const secretDir = join(root, ".local/mysql");
const envPath = join(root, ".env.local");

function stamp() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).format(new Date()).replace(/\D/g, "");
}

function completed(child: ChildProcess, name: string) {
  return new Promise<void>((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${name} terminou com código ${code}.`));
    });
  });
}

function compose(args: string[]) {
  const child = spawn("docker", ["compose", ...args], { cwd: root, stdio: "inherit" });
  return completed(child, "Docker Compose");
}

async function composeOutput(args: string[]) {
  const child = spawn("docker", ["compose", ...args], {
    cwd: root,
    stdio: ["ignore", "pipe", "inherit"],
  });
  const chunks: Buffer[] = [];
  child.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
  await completed(child, "Docker Compose");
  return Buffer.concat(chunks).toString("utf8");
}

async function passwordFile(name: string) {
  const path = join(secretDir, name);
  try {
    await writeFile(path, randomBytes(32).toString("hex") + "\n", { flag: "wx", mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  const value = (await readFile(path, "utf8")).trim();
  if (!/^[a-f0-9]{64}$/.test(value)) throw new Error(`Arquivo de credencial inválido: ${name}.`);
  await chmod(path, 0o600);
  return value;
}

function envValue(source: string, key: string, value: string) {
  const pattern = new RegExp("^\\s*" + key + "\\s*=.*$", "gm");
  return pattern.test(source)
    ? source.replace(pattern, () => key + "=" + value)
    : source.trimEnd() + "\n" + key + "=" + value + "\n";
}

async function setup() {
  const source = existsSync(envPath)
    ? await readFile(envPath, "utf8")
    : await readFile(join(root, ".env.example"), "utf8");
  const env = parseEnv(source);
  const totp = env.TOTP_KEY || randomBytes(32).toString("hex");
  if (!/^[a-f0-9]{64}$/i.test(totp)) {
    throw new Error("TOTP_KEY inválida. A chave existente não foi substituída.");
  }
  await mkdir(secretDir, { recursive: true, mode: 0o700 });
  await chmod(join(root, ".local"), 0o700);
  await chmod(secretDir, 0o700);
  const rootPassword = await passwordFile("root-password");
  const appPassword = await passwordFile("app-password");
  for (const [name, user, password, protocol] of [
    ["root.cnf", "root", rootPassword, "SOCKET"],
    ["app.cnf", "gold_app", appPassword, "TCP"],
  ]) {
    await writeFile(join(secretDir, name),
      `[client]\nuser=${user}\npassword=${password}\nhost=${protocol === "SOCKET" ? "localhost" : "127.0.0.1"}\nprotocol=${protocol}\ndefault-character-set=utf8mb4\n`,
      { mode: 0o600 },
    );
    await chmod(join(secretDir, name), 0o600);
  }
  console.log("Iniciando o MySQL exclusivo da Gold em 127.0.0.1:3308…");
  await compose(["up", "-d", "--wait", "--wait-timeout", "120", "db"]);
  const publicKey = (await composeOutput([
    "exec", "-T", "db", "cat", "/var/lib/mysql/public_key.pem",
  ])).trim();
  if (createPublicKey(publicKey).asymmetricKeyType !== "rsa") {
    throw new Error("A chave pública do MySQL local não é válida.");
  }
  await writeFile(join(secretDir, "server-public-key.pem"), publicKey + "\n", { mode: 0o600 });
  const uri = `mysql://gold_app:${appPassword}@127.0.0.1:3308/gold_summer?serverPublicKey=${encodeURIComponent(publicKey)}`;
  console.log("Aplicando as migrações versionadas…");
  const migrate = spawn(process.execPath,
    ["--experimental-strip-types", join(root, "scripts/setup.ts"), "migrate"],
    { cwd: root, stdio: "inherit", env: { ...process.env, DATABASE_URL: uri, TOTP_KEY: totp } },
  );
  await completed(migrate, "Migração");
  const current = existsSync(envPath) ? await readFile(envPath, "utf8") : null;
  if (current !== null && current !== source) {
    throw new Error(".env.local mudou durante a preparação e foi preservado. Execute novamente para configurar a conexão.");
  }
  if (current !== null && env.DATABASE_URL !== uri) {
    const previous = join(root, ".local", `env-anterior-${stamp()}-${randomBytes(3).toString("hex")}`);
    await copyFile(envPath, previous);
    await chmod(previous, 0o600);
  }
  let updated = envValue(source, "DATABASE_URL", uri);
  updated = envValue(updated, "TOTP_KEY", totp);
  if (!env.APP_URL) updated = envValue(updated, "APP_URL", "http://localhost:3000");
  const temporary = envPath + ".local-db.tmp";
  await writeFile(temporary, updated, { mode: 0o600 });
  await rename(temporary, envPath);
  await chmod(envPath, 0o600);
  console.log("Banco gold_summer pronto. .env.local configurado; senhas e chave não foram exibidas.");
  console.log("Configure o envio do código no seu terminal: npm run admin:email");
}

async function backup() {
  const directory = join(root, "backups");
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const path = join(directory, `gold-summer-${stamp()}-${randomBytes(3).toString("hex")}.sql.gz`);
  const temporary = path + ".partial";
  const dump = spawn("docker", [
    "compose", "exec", "-T", "db", "mysqldump",
    "--defaults-extra-file=/run/secrets/mysql_root_client",
    "--single-transaction", "--quick", "--no-tablespaces", "--hex-blob",
    "--set-gtid-purged=OFF", "--column-statistics=0", "--default-character-set=utf8mb4",
    "--routines", "--events", "--triggers", "--skip-add-drop-table", "gold_summer",
  ], { cwd: root, stdio: ["ignore", "pipe", "inherit"] });
  try {
    await Promise.all([
      completed(dump, "Exportação do banco"),
      pipeline(dump.stdout!, createGzip(), createWriteStream(temporary, { flags: "wx", mode: 0o600 })),
    ]);
    await rename(temporary, path);
    console.log("Backup SQL com banco e imagens: " + relative(root, path));
    console.log("Guarde TOTP_KEY separadamente para preservar o acesso administrativo na migração.");
  } catch (error) {
    dump.kill();
    await rm(temporary, { force: true });
    throw error;
  }
}

try {
  const command = process.argv[2];
  if (command === "setup") await setup();
  else if (command === "backup") await backup();
  else throw new Error("Comandos disponíveis: setup e backup.");
} catch (error) {
  console.error(error instanceof Error ? error.message : "Não foi possível preparar o banco local.");
  process.exitCode = 1;
}
