"use client";
import { startTransition, useActionState, useEffect, useState, type ReactNode } from "react";
import { sendLoginCode, signIn } from "@/app/admin/actions";
export type FormState = { message: string; ok?: boolean };
export function AdminForm({
  action,
  children,
  label = "Salvar",
  confirmText,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  children: ReactNode;
  label?: string;
  confirmText?: string;
}) {
  const [state, submit, pending] = useActionState(action, { message: "" });
  return (
    <form
      className="admin-form"
      action={submit}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || (confirmText && !confirm(confirmText))) return;
        const form = new FormData(e.currentTarget);
        startTransition(() => submit(form));
      }}
    >
      {children}
      <div>
        <button disabled={pending}>{pending ? "Aguarde…" : label}</button>
      </div>
      {state.message && (
        <p className="notice" role={state.ok ? "status" : "alert"}>
          {state.message}
        </p>
      )}
    </form>
  );
}
export function Login({ email, sent = false }: { email: string; sent?: boolean }) {
  const [state, request, pending] = useActionState(sendLoginCode, { message: "", sent });
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => { if (state.sent) setCooldown(60); }, [state]);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);
  return (
    <>
      <p>Receba um código de acesso em <strong>{email}</strong></p>
      <p>Acesso sem senha, só para você.</p>
      <form className="admin-form" action={request}>
        <button disabled={pending || cooldown > 0}>{pending ? "Enviando…" : cooldown > 0 ? `Reenviar em ${cooldown}s` : state.sent || sent ? "Enviar novo código" : "Enviar código de acesso"}</button>
        {state.message && <p role={state.sent ? "status" : "alert"}>{state.message}</p>}
      </form>
      {(state.sent || sent) && (
        <AdminForm action={signIn} label="Entrar">
          <label>
            Código recebido por e-mail
            <input className="admin-code-input" autoFocus name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required minLength={6} maxLength={6} />
          </label>
          <p>O código tem 6 dígitos, vale por 10 minutos e só pode ser usado uma vez.</p>
        </AdminForm>
      )}
    </>
  );
}
