import { useState } from "react";

const API_BASE = "/api";

interface Props {
  onLogin: () => void;
  onForgotPassword: () => void;
}

export default function LoginPage({ onLogin, onForgotPassword }: Props) {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email || !pass) {
      setError("Ingresa tu correo y contraseña.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/usuarios/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: pass }),
      });

      if (!res.ok) {
        const detalle = await res.json().catch(() => null);
        throw new Error(detalle?.detail ?? "No se pudo iniciar sesión");
      }

      const data = await res.json();
      localStorage.setItem("access_token", data.access_token);
      onLogin();
    } catch (err: any) {
      setError(err.message ?? "No se pudo conectar con el servidor");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleLogin();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-(color:--surface-3)">
      <div className="w-full max-w-md px-6">
        {/* Brand */}
        <div className="flex items-center justify-center mb-10">
          <div className="text-center">
            <h1 className="text-2xl font-800 text-(color:--text) leading-tight" style={{ fontWeight: 800 }}>
              Oferta de los
            </h1>
            <h1 className="text-2xl font-800 text-(color:--accent-text) leading-tight" style={{ fontWeight: 800 }}>
              Alamos
            </h1>
          </div>
        </div>

        {/* Card */}
        <div className="bg-(color:--surface) rounded-2xl shadow-lg border border-(color:--border) p-8">
          <p className="text-sm font-600 text-(color:--text-2) uppercase tracking-widest mb-6 text-center" style={{ fontWeight: 600 }}>
            Iniciar sesión
          </p>

          {error && (
            <div className="mb-4 text-sm text-(color:--danger) bg-(color:--danger-bg) rounded-lg px-4 py-2.5">
              {error}
            </div>
          )}

          {/* Email */}
          <div className="mb-4">
            <label className="block text-sm font-500 text-(color:--text-2) mb-1.5" style={{ fontWeight: 500 }}>
              Correo electrónico
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-(color:--text-3)">
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
                </svg>
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-(color:--border) bg-(color:--surface-2) text-(color:--text) text-sm font-500 focus:outline-none focus:ring-2 focus:ring-(color:--accent)/30 focus:border-(color:--accent) transition"
                style={{ fontWeight: 500 }}
              />
            </div>
          </div>

          {/* Password */}
          <div className="mb-6">
            <label className="block text-sm font-500 text-(color:--text-2) mb-1.5" style={{ fontWeight: 500 }}>
              Contraseña
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-(color:--text-3)">
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
              <input
                type="password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-(color:--border) bg-(color:--surface-2) text-(color:--text) text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-(color:--accent)/30 focus:border-(color:--accent) transition"
              />
            </div>
          </div>

          {/* Login Button */}
          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-(color:--accent) hover:bg-(color:--accent-hover) active:bg-(color:--accent-hover) text-(color:--on-accent) font-700 text-sm tracking-wide transition-all shadow-md hover:shadow-lg disabled:opacity-50"
            style={{ fontWeight: 700 }}
          >
            {loading ? "Ingresando..." : "Iniciar sesión"}
          </button>

          {/* Forgot password */}
          <div className="mt-5 text-center">
            <button
              onClick={onForgotPassword}
              className="text-sm text-(color:--accent-text) hover:text-(color:--accent-text) font-500 transition-colors"
              style={{ fontWeight: 500 }}
            >
              ¿Olvidó su contraseña?
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-(color:--text-3) mt-6">
          © 2024 Oferta de los Alamos · Sistema de gestión
        </p>
      </div>
    </div>
  );
}
