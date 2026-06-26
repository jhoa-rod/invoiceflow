import { useState, type FormEvent } from "react";
import { ThemeSelector, type ThemeId } from "./ThemeSelector";

interface EmailLoginProps {
  selectedTheme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  onLogin: (email: string) => void;
}

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export function EmailLogin({ selectedTheme, onThemeChange, onLogin }: EmailLoginProps) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidEmail(email)) {
      setError("Introduce un email válido.");
      return;
    }
    onLogin(email);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-app-bg px-4 py-8 text-app-text">
      <main className="w-full max-w-md rounded-lg border border-app-border bg-white p-6 shadow-sm">
        <p className="text-xs font-bold uppercase text-app-muted">Acceso a la app</p>
        <h1 className="mt-2 text-3xl font-black text-app-text">Gestión de facturas</h1>
        <p className="mt-3 text-sm leading-6 text-app-muted">
          Entra con tu email. Cada usuario tendrá sus facturas guardadas por separado en este navegador.
        </p>
        <div className="mt-5">
          <ThemeSelector selectedTheme={selectedTheme} onChange={onThemeChange} />
        </div>

        <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
          <label className="grid gap-1">
            <span className="text-xs font-bold uppercase text-app-muted">Email</span>
            <input
              className="min-h-11 w-full rounded-md border border-app-border bg-white px-3 py-2 text-base text-app-text outline-none transition placeholder:text-app-muted/60 focus:border-app-accent focus:ring-2 focus:ring-app-soft"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="tu@email.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError("");
              }}
              aria-invalid={Boolean(error)}
            />
            {error ? <span className="text-xs font-semibold text-red-600">{error}</span> : null}
          </label>

          <button
            type="submit"
            className="min-h-11 rounded-md bg-app-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-app-accentStrong"
          >
            Entrar con email
          </button>
        </form>
      </main>
    </div>
  );
}
