"use server";
import { redirect } from "next/navigation";
import { TOTP } from "otpauth";
import { z } from "zod";
import { database, hasDb, rows } from "@/lib/db";
import { hash, passwordMatches, unseal } from "@/lib/credentials";
import { createSession, endSession } from "@/lib/auth";
import type { ResultSetHeader } from "mysql2/promise";
type AuthState = { message: string };
const credentials = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(160),
  code: z.string().regex(/^(?:\d{6}|[a-f0-9]{24})$/),
});
export async function signIn(
  _prev: AuthState,
  form: FormData,
): Promise<AuthState> {
  if (!hasDb())
    return { message: "Configure o banco de dados para acessar o painel." };
  const invalid = {
    message:
      "Credenciais inválidas ou limite de tentativas atingido. Tente novamente mais tarde.",
  };
  const input = credentials.safeParse({
    email: String(form.get("email") || "")
      .trim()
      .toLowerCase(),
    password: form.get("password"),
    code: String(form.get("code") || "")
      .trim()
      .toLowerCase(),
  });
  if (!input.success) return invalid;
  const { email, password, code } = input.data;
  const db = database();
  const [admin] = await rows<{
    id: number;
    password_hash: string;
    totp_encrypted: string;
  }>("SELECT id,password_hash,totp_encrypted FROM admins WHERE email=?", [
    email,
  ]);
  // Cap attempts across all accounts and processes, including unknown identities.
  const buckets = [
    hash("gold:global"),
    ...(admin ? [hash("gold:" + admin.id)] : []),
  ];
  await db.execute("DELETE FROM attempts WHERE expires_at<UTC_TIMESTAMP()");
  for (const [index, bucket] of buckets.entries()) {
    await db.execute(
      "INSERT INTO attempts VALUES (?,1,UTC_TIMESTAMP()+INTERVAL 15 MINUTE) ON DUPLICATE KEY UPDATE attempts=LEAST(attempts+1,10000)",
      [bucket],
    );
    const [check] = await rows<{ attempts: number }>(
      "SELECT attempts FROM attempts WHERE bucket=?",
      [bucket],
    );
    if (!check || check.attempts > (index === 0 ? 80 : 8)) return invalid;
  }
  const match = await passwordMatches(
    password,
    admin?.password_hash ||
      "00000000000000000000000000000000:" + "0".repeat(128),
  );
  if (!match || !admin) return invalid;
  let result: ResultSetHeader;
  if (code.length === 6) {
    const now = Date.now();
    const delta = new TOTP({ secret: unseal(admin.totp_encrypted) }).validate({
      token: code,
      timestamp: now,
      window: 1,
    });
    if (delta === null) return invalid;
    const step = Math.floor(now / 30000) + delta;
    [result] = await db.execute<ResultSetHeader>(
      "UPDATE admins SET last_totp=? WHERE id=? AND last_totp<?",
      [step, admin.id, step],
    );
  } else {
    [result] = await db.execute<ResultSetHeader>(
      "DELETE FROM recovery_codes WHERE hash=? AND admin_id=?",
      [hash(code), admin.id],
    );
  }
  if (result.affectedRows !== 1) return invalid;
  await db.execute("DELETE FROM attempts WHERE bucket=?", [
    hash("gold:" + admin.id),
  ]);
  await db.execute("DELETE FROM sessions WHERE expires_at<=UTC_TIMESTAMP()");
  await db.execute("INSERT INTO audit (admin_id,action) VALUES (?,?)", [
    admin.id,
    code.length === 6 ? "login" : "login-recovery",
  ]);
  await createSession(admin.id);
  redirect("/admin");
}
export async function signOut(form: FormData) {
  await endSession(form.has("all"));
  redirect("/admin");
}
