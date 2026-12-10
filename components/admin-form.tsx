"use client";
import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { sendLoginCode, signIn } from "@/app/admin/actions";
export type FormState = { message: string; ok?: boolean };
export function AdminForm({
  action,
  children,
  label = "Salvar",
  confirmText,
  resetOnSuccess = false,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  children: ReactNode;
  label?: string;
  confirmText?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, submit, pending] = useActionState(action, { message: "" });
  const formRef = useRef<HTMLFormElement>(null);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (state.ok) {
      setDirty(false);
      if (resetOnSuccess) formRef.current?.reset();
    }
  }, [state, resetOnSuccess]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return (
    <form
      className="admin-form"
      ref={formRef}
      onChange={() => { if (label !== "Entrar") setDirty(true); }}
      aria-busy={pending}
      action={submit}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || (confirmText && !confirm(confirmText))) return;
        const form = new FormData(e.currentTarget);
        startTransition(() => submit(form));
      }}
    >
      {children}
      <div className="admin-form-actions">
        <span className="admin-save-hint">{dirty ? "Alterações não salvas" : state.ok ? "Tudo salvo" : ""}</span>
        <button disabled={pending}>{pending ? label === "Entrar" ? "Entrando…" : label.startsWith("Excluir") ? "Excluindo…" : label.startsWith("Remover") ? "Removendo…" : "Salvando…" : label}</button>
      </div>
      {state.message && (
        <p className={"notice " + (state.ok ? "admin-notice-success" : "admin-notice-error")} role={state.ok ? "status" : "alert"}>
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
