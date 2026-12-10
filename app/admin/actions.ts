"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hasDb, requireProductionUrl } from "@/lib/db";
import { createSession, endSession } from "@/lib/auth";
import { requestAdminCode, verifyAdminCode } from "@/lib/email-login";

type AuthState = { message: string; sent?: boolean };
const challengeCookie = "gold_admin_challenge";

export async function sendLoginCode(_prev: AuthState): Promise<AuthState> {
  if (!hasDb()) return { message: "O acesso administrativo ainda não está disponível." };
  const jar = await cookies();
  try {
    const result = await requestAdminCode(jar.get(challengeCookie)?.value);
    if (result.token) {
      jar.set(challengeCookie, result.token, {
        httpOnly: true,
        secure: requireProductionUrl().protocol === "https:",
        sameSite: "strict",
        path: "/admin",
        maxAge: 600,
      });
      return { message: result.message, sent: true };
    }
    return { message: result.message };
  } catch {
    return { message: "Não foi possível enviar o código. Tente novamente mais tarde." };
  }
}

export async function signIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  if (!hasDb()) return { message: "O acesso administrativo ainda não está disponível." };
  const jar = await cookies();
  try {
    const result = await verifyAdminCode(jar.get(challengeCookie)?.value || "", String(form.get("code") || "").trim());
    if (!("adminId" in result)) return { message: result.message };
    await createSession(result.adminId);
    jar.set(challengeCookie, "", { path: "/admin", maxAge: 0 });
  } catch {
    return { message: "Não foi possível entrar. Solicite outro código e tente novamente." };
  }
  redirect("/admin");
}

export async function signOut(form: FormData) {
  await endSession(form.has("all"));
  redirect("/admin");
}
