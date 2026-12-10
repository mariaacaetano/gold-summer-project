import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { database, hasDb, rows, requireProductionUrl } from "./db";
import { hash, randomToken } from "./credentials";
import { email } from "./rules";
const cookie = "gold_admin";
export async function currentAdmin() {
  if (!hasDb()) return null;
  const token = (await cookies()).get(cookie)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const [admin] = await rows<{ id: number; email: string }>(
    "SELECT a.id,a.email FROM admins a JOIN sessions s ON s.admin_id=a.id WHERE s.token=? AND s.expires_at>UTC_TIMESTAMP() AND a.email=?",
    [hash(token), email],
  );
  return admin || null;
}
export async function requireAdmin() {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin");
  return admin;
}
export async function createSession(id: number) {
  const token = randomToken();
  await database().execute(
    "INSERT INTO sessions (token,admin_id,expires_at) VALUES (?,?,UTC_TIMESTAMP()+INTERVAL 8 HOUR)",
    [hash(token), id],
  );
  (await cookies()).set(cookie, token, {
    httpOnly: true,
    secure: requireProductionUrl().protocol === "https:",
    sameSite: "strict",
    path: "/",
    maxAge: 28800,
  });
}
export async function endSession(revoke = false) {
  const admin = await currentAdmin();
  const jar = await cookies();
  const token = jar.get(cookie)?.value;
  if (admin && revoke)
    await database().execute("DELETE FROM sessions WHERE admin_id=?", [
      admin.id,
    ]);
  else if (token && hasDb())
    await database().execute("DELETE FROM sessions WHERE token=?", [
      hash(token),
    ]);
  jar.delete(cookie);
}
