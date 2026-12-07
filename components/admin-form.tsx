"use client";
import { startTransition, useActionState, type ReactNode } from "react";
import { signIn } from "@/app/admin/actions";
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
export function Login() {
  return (
    <AdminForm action={signIn} label="Entrar">
      <label>
        E-mail
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          maxLength={254}
        />
      </label>
      <label>
        Senha
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={160}
        />
      </label>
      <label>
        Código do autenticador ou código de recuperação
        <input
          name="code"
          autoComplete="one-time-code"
          required
          maxLength={24}
        />
      </label>
    </AdminForm>
  );
}
