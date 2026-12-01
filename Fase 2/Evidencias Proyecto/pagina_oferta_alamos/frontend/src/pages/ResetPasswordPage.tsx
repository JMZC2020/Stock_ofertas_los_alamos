import { useState } from "react";

const API_BASE = "/api";

interface Props {
  onBack: () => void;
  /** Token que llega en el enlace del correo (?reset_token=...). Si existe, se salta directo al paso 2. */
  initialToken?: string | null;
}

export default function ResetPasswordPage({ onBack, initialToken = null }: Props) {
  
  const [step, setStep] = useState<1 | 2>(initialToken ? 2 : 1);
  const [enviado, setEnviado] = useState(false);
  const [email, setEmail] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const resetToken = initialToken;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSolicitar = async () => {
    if (!email) {
      setError("Ingresa tu correo electrónico.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/usuarios/reset-password/solicitar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error("No se pudo procesar la solicitud");

    
      setEnviado(true);
    } catch (err: any) {
      setError(err.message ?? "No se pudo conectar con el servidor");
    } finally {
      setLoading(false);
    }
  };

  const handleActualizar = async () => {
    if (!newPass || !confirmPass) {
      setError("Completa ambos campos de contraseña.");
      return;
    }
    if (newPass !== confirmPass) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    if (newPass.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (!resetToken) {
      setError("El enlace no es válido. Solicita uno nuevo desde el inicio de sesión.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/usuarios/reset-password/confirmar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetToken, nueva_password: newPass }),
      });
      if (!res.ok) {
        const detalle = await res.json().catch(() => null);
        throw new Error(detalle?.detail ?? "No se pudo actualizar la contraseña");
      }
      setSuccess(true);
      setTimeout(() => onBack(), 1500);
    } catch (err: any) {
      setError(err.message ?? "No se pudo conectar con el servidor");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-(color:--surface-3)">
      <div className="w-full max-w-md px-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={onBack}
            className="w-9 h-9 rounded-lg flex items-center justify-center border border-(color:--border) bg-(color:--surface) text-(color:--text-2) hover:text-(color:--accent-text) hover:border-(color:--accent) transition"
          >
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path d="M19 12H5M11 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <span className="font-700 text-(color:--text)" style={{ fontWeight: 700 }}>Restablecer Contraseña</span>
        </div>

        <div className="bg-(color:--surface) rounded-2xl shadow-lg border border-(color:--border) p-8">
          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-6">
            <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-700 ${step === 1 ? "bg-(color:--accent) text-(color:--on-accent)" : "bg-(color:--ok-solid) text-(color:--on-accent)"}`} style={{ fontWeight: 700 }}>
              {step === 1 ? "1" : "✓"}
            </div>
            <div className={`h-0.5 flex-1 ${step === 2 ? "bg-(color:--accent)" : "bg-(color:--border)"}`} />
            <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-700 ${step === 2 ? "bg-(color:--accent) text-(color:--on-accent)" : "bg-(color:--surface-3) text-(color:--text-3)"}`} style={{ fontWeight: 700 }}>
              2
            </div>
          </div>

          {error && (
            <div className="mb-4 text-sm text-(color:--danger) bg-(color:--danger-bg) rounded-lg px-4 py-2.5">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 text-sm text-(color:--ok) bg-(color:--ok-bg) rounded-lg px-4 py-2.5">
              Contraseña actualizada correctamente. Volviendo al inicio de sesión...
            </div>
          )}

          {step === 1 && enviado ? (
            <>
              <h2 className="text-lg font-700 text-(color:--text) mb-1" style={{ fontWeight: 700 }}>Revisa tu correo</h2>
              <p className="text-sm text-(color:--text-3) mb-4 leading-relaxed">
                Si <b>{email}</b> está registrado, te enviamos un enlace para restablecer tu contraseña.
                Es válido por 1 hora y de un solo uso.
              </p>
              <p className="text-xs text-(color:--text-3) bg-(color:--surface-2) rounded-lg px-4 py-3 mb-6 leading-relaxed">
                ¿No llegó? Revisa la carpeta de spam o vuelve a solicitarlo en unos minutos.
              </p>
              <button
                onClick={onBack}
                className="w-full py-3.5 rounded-xl bg-(color:--accent) hover:bg-(color:--accent-hover) text-(color:--on-accent) text-sm tracking-wide transition-all shadow-md"
                style={{ fontWeight: 700 }}
              >
                Volver al inicio de sesión
              </button>
            </>
          ) : step === 1 ? (
            <>
              <h2 className="text-lg font-700 text-(color:--text) mb-1" style={{ fontWeight: 700 }}>Verificar identidad</h2>
              <p className="text-sm text-(color:--text-3) mb-6">Ingrese su correo electrónico para recibir un enlace de restablecimiento.</p>

              <div className="mb-4">
                <label className="block text-sm font-500 text-(color:--text-2) mb-1.5" style={{ fontWeight: 500 }}>
                  Correo electrónico
                </label>
                <input
                  type="email"
                  placeholder="ejemplo123@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-(color:--border) bg-(color:--surface-2) text-(color:--text) text-sm focus:outline-none focus:ring-2 focus:ring-(color:--accent)/30 focus:border-(color:--accent) transition"
                />
              </div>

              <p className="text-xs text-(color:--text-3) bg-(color:--surface-2) rounded-lg px-4 py-3 mb-6 leading-relaxed">
                Al presionar "Restablecer Contraseña" le enviaremos un correo con un link para restablecer su contraseña.
              </p>

              <button
                onClick={handleSolicitar}
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-(color:--accent) hover:bg-(color:--accent-hover) text-(color:--on-accent) font-700 text-sm tracking-wide transition-all shadow-md disabled:opacity-50"
                style={{ fontWeight: 700 }}
              >
                {loading ? "Enviando..." : "Restablecer Contraseña"}
              </button>
            </>
          ) : (
            <>
              <h2 className="text-lg font-700 text-(color:--text) mb-1" style={{ fontWeight: 700 }}>Nueva contraseña</h2>
              <p className="text-sm text-(color:--text-3) mb-6">Ingrese y confirme su nueva contraseña.</p>

              <div className="mb-4">
                <label className="block text-sm font-500 text-(color:--text-2) mb-1.5" style={{ fontWeight: 500 }}>
                  Nueva contraseña
                </label>
                <input
                  type="password"
                  placeholder="••••••••••••••"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-(color:--border) bg-(color:--surface-2) text-(color:--text) text-sm focus:outline-none focus:ring-2 focus:ring-(color:--accent)/30 focus:border-(color:--accent) transition"
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-500 text-(color:--text-2) mb-1.5" style={{ fontWeight: 500 }}>
                  Confirmar contraseña
                </label>
                <input
                  type="password"
                  placeholder="••••••••••••••"
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-(color:--border) bg-(color:--surface-2) text-(color:--text) text-sm focus:outline-none focus:ring-2 focus:ring-(color:--accent)/30 focus:border-(color:--accent) transition"
                />
              </div>

              <button
                onClick={handleActualizar}
                disabled={loading || success}
                className="w-full py-3.5 rounded-xl bg-(color:--accent) hover:bg-(color:--accent-hover) text-(color:--on-accent) font-700 text-sm tracking-wide transition-all shadow-md disabled:opacity-50"
                style={{ fontWeight: 700 }}
              >
                {loading ? "Actualizando..." : "Actualizar Contraseña"}
              </button>
            </>
          )}
        </div>

        <p className="text-center text-xs text-(color:--text-3) mt-6">
          © 2024 Oferta de los Alamos · Sistema de gestión
        </p>
      </div>
    </div>
  );
}
