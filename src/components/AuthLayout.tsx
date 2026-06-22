import React, { useState } from "react";
import { auth, googleProvider } from "../firebase";
import { 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from "firebase/auth";
import { 
  LogIn, 
  Sparkles, 
  Database, 
  Layers, 
  ShieldCheck, 
  Cpu, 
  Mail, 
  Lock, 
  UserPlus, 
  AlertCircle,
  ExternalLink,
  HardDrive
} from "lucide-react";
import { motion } from "motion/react";

interface AuthLayoutProps {
  onDemoMode: () => void;
  loading: boolean;
}

export default function AuthLayout({ onDemoMode, loading }: AuthLayoutProps) {
  // Email Auth States
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error("Login failed: ", error);
      setAuthError(
        "No se pudo iniciar sesión con Google. Si estás usando la vista integrada de AI Studio, haz clic en el ícono de 'Abrir en nueva pestaña' arriba a la derecha para habilitar popups."
      );
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setAuthError("Por favor completa todos los campos del formulario.");
      return;
    }
    if (password.length < 6) {
      setAuthError("La contraseña debe tener al menos 6 caracteres por seguridad.");
      return;
    }

    setAuthError(null);
    setIsSubmitting(true);

    try {
      if (isRegisterMode) {
        // Create new account
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        // Sign in
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (error: any) {
      console.error("Email auth error:", error);
      let errorMsg = "Ocurrió un error en el servidor. Intenta de nuevo.";
      if (error.code === "auth/operation-not-allowed") {
        errorMsg = "El registro clásico por correo/contraseña no está habilitado aún en tu consola de Firebase. Por seguridad y facilidad de uso de tu cuenta real, por favor inicia sesión utilizando el botón 'Ingresar con Cuenta Google' que se encuentra abajo.";
      } else if (error.code === "auth/email-already-in-use") {
        errorMsg = "Este correo electrónico ya está registrado. Inicia sesión.";
      } else if (error.code === "auth/invalid-credential") {
        errorMsg = "Cédula o contraseña incorrectas. Por favor verifica tus credenciales.";
      } else if (error.code === "auth/invalid-email") {
        errorMsg = "El formato del correo electrónico ingresado es inválido.";
      } else if (error.code === "auth/weak-password") {
        errorMsg = "La contraseña es muy débil. Elige una más segura (mín. 6 letras).";
      }
      setAuthError(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F5F5F3] selection:bg-[#E4E4E0] relative overflow-hidden font-sans">
      {/* Decorative ambient subtle circle */}
      <div className="absolute top-[-20%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-[#EAEAE6]/50 filter blur-[80px]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[40vw] h-[40vw] rounded-full bg-[#E5E5DE]/40 filter blur-[100px]" />

      {/* Hero Section / Visual Brand (Left column) */}
      <div className="lg:col-span-7 flex flex-col justify-between p-8 lg:p-16 border-r border-[#E4E4E0] relative z-10 bg-white/40">
        <div>
          {/* Logo */}
          <div className="flex items-center gap-3">
            <span className="h-8 w-8 rounded-md bg-[#2C2C2A] flex items-center justify-center text-[#F7F7F5] font-display font-bold text-sm tracking-wider shadow-sm">
              S
            </span>
            <span className="font-display font-bold text-lg tracking-widest text-[#2C2C2A]">
              SHARUI
            </span>
            <span className="text-[10px] uppercase font-mono-custom tracking-widest px-2 py-0.5 rounded-full bg-[#E4E4E0] text-[#71716D]">
              v2.1 Real
            </span>
          </div>
        </div>

        {/* Narrative */}
        <div className="my-12 lg:my-0 max-w-xl">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="font-display text-4xl lg:text-5xl font-semibold leading-[1.1] text-[#21211F] tracking-tight mb-6">
              El poder del orden. <br />
              <span className="text-[#878783] font-light">
                Escalabilidad absoluta para el retail moderno.
              </span>
            </h1>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="text-sm text-[#5C5C59] leading-relaxed mb-8"
          >
            Presentamos un sistema de control de inventario, contabilidad y gestión de 
            ventas unificado con sincronización en tiempo real. Configurado con almacenamiento nube
            en Enterprise Firestore para garantizar que **NUNCA** pierdas tus registros de catálogo ni ventas en ningún dispositivo.
          </motion.p>

          {/* Core features list */}
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div className="flex items-start gap-2.5 p-3 rounded-md border border-[#E9E9E4] bg-[#FCFCF9]/50">
              <Database className="h-4.5 w-4.5 text-[#2C2C2A] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#1A1A19]">Firebase Multi-Storage Nube</p>
                <p className="text-[#8B8B84] mt-0.2">Toda tu información sincronizada eternamente</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-md border border-[#E9E9E4] bg-[#FCFCF9]/50">
              <Layers className="h-4.5 w-4.5 text-[#2C2C2A] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#1A1A19]">Exportación Proactiva</p>
                <p className="text-[#8B8B84] mt-0.2">Catálogos en PDF e informes Excel / CSV</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-md border border-[#E9E9E4] bg-[#FCFCF9]/50">
              <ShieldCheck className="h-4.5 w-4.5 text-[#2C2C2A] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#1A1A19]">Acceso Multi-Dispositivo</p>
                <p className="text-[#8B8B84] mt-0.2">Inicia sesión con tu correo en cualquier lugar</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-md border border-[#E9E9E4] bg-[#FCFCF9]/50">
              <Cpu className="h-4.5 w-4.5 text-[#2C2C2A] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#1A1A19]">Libro de Caja Diario</p>
                <p className="text-[#8B8B84] mt-0.2">Control transaccional blindado de finanzas</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info Indicator */}
        <div className="text-[11px] font-mono-custom text-[#969691] flex flex-wrap gap-x-6 gap-y-2">
          <span>HOST: SECURE CLOUD SANDBOX</span>
          <span>DATABASE: ACTIVE FIRESTORE</span>
          <span>COMPATIBILIDAD: GOOGLE DRIVE / EXCEL</span>
        </div>
      </div>

      {/* Interaction Column (Right column) */}
      <div className="lg:col-span-5 flex flex-col justify-center p-8 lg:p-12 bg-[#FAFAFA] relative z-10 border-t lg:border-t-0 border-[#E4E4E0]">
        <div className="max-w-md w-full mx-auto">
          <div className="mb-6">
            <h2 className="font-display font-extrabold text-2xl tracking-tight text-[#1A1A19]">
              {isRegisterMode ? "Crea una Cuenta Real" : "Inicia Sesión"}
            </h2>
            <p className="text-xs text-[#71716D] mt-1.5 leading-relaxed">
              {isRegisterMode 
                ? "Regístrate en pocos segundos con correo y contraseña para ver, guardar y sincronizar tu inventario en la nube en tiempo real." 
                : "Conéctate para garantizar que tu catálogo no se borre al actualizar o refrescar la aplicación."}
            </p>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 bg-white rounded-lg border border-[#E3E3DE] shadow-xs">
              <div className="h-8 w-8 rounded-full border-2 border-zinc-200 border-t-zinc-800 animate-spin mb-4" />
              <p className="text-xs font-mono-custom text-[#71716D]">Conectando base de datos...</p>
            </div>
          ) : (
            <div className="space-y-4">
              
              {/* Errors Block */}
              {authError && (
                <div id="auth-error-block" className="p-3.5 bg-rose-50 text-rose-950 rounded-lg border border-rose-200 text-xs flex gap-2.5 items-start">
                  <AlertCircle className="h-4.5 w-4.5 text-rose-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{authError}</p>
                </div>
              )}

              {/* REAL EMAIL/PASSWORD AUTH FORM (100% Iframe Safe) */}
              <form id="email-auth-form" onSubmit={handleEmailAuth} className="space-y-3.5 bg-white p-5 rounded-xl border border-zinc-200 shadow-xs">
                <div>
                  <label htmlFor="auth-email-input" className="block text-[10px] uppercase font-mono-custom text-zinc-500 font-bold tracking-wider mb-1.5">
                    Correo Electrónico Real
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                      <Mail className="h-3.5 w-3.5" />
                    </span>
                    <input
                      id="auth-email-input"
                      type="email"
                      required
                      placeholder="nombre@ejemplo.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-xs border border-zinc-250 rounded-lg focus:outline-none focus:ring-1 focus:ring-zinc-900 bg-[#FCFCFA]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-password-input" className="block text-[10px] uppercase font-mono-custom text-zinc-500 font-bold tracking-wider mb-1.5">
                    Contraseña (mín. 6 caracteres)
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                      <Lock className="h-3.5 w-3.5" />
                    </span>
                    <input
                      id="auth-password-input"
                      type="password"
                      required
                      placeholder="******"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-xs border border-zinc-250 rounded-lg focus:outline-none focus:ring-1 focus:ring-zinc-900 bg-[#FCFCFA]"
                    />
                  </div>
                </div>

                {/* Submitting button */}
                <button
                  id="auth-submit-btn"
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2C2C2A] text-white hover:bg-zinc-800 transition-all rounded-lg font-bold text-xs tracking-wider uppercase disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  ) : isRegisterMode ? (
                    <>
                      <UserPlus className="h-3.5 w-3.5" />
                      Crear Cuenta Real
                    </>
                  ) : (
                    <>
                      <LogIn className="h-3.5 w-3.5" />
                      Ingresar Seguro
                    </>
                  )}
                </button>

                {/* Toggle Register/Login link */}
                <div className="text-center pt-2">
                  <button
                    id="toggle-auth-mode-btn"
                    type="button"
                    onClick={() => {
                      setIsRegisterMode(!isRegisterMode);
                      setAuthError(null);
                    }}
                    className="text-xs text-zinc-600 hover:text-zinc-900 font-bold underline"
                  >
                    {isRegisterMode 
                      ? "¿Ya tienes una cuenta? Iniciar Sesión" 
                      : "¿No tienes una cuenta? Regístrate en la nube"}
                  </button>
                </div>
              </form>

              <div className="relative my-4 text-center">
                <hr className="border-[#E9E9E4]" />
                <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#FAFAFA] px-3 text-[9px] text-[#A6A69F] font-mono-custom uppercase tracking-widest">
                  OTRAS OPCIONES
                </span>
              </div>

              {/* Primary Google Login Button */}
              <button
                id="google-login-btn"
                onClick={handleGoogleLogin}
                className="w-full flex items-center justify-center gap-2.5 px-5 py-3 border border-zinc-250 bg-white text-zinc-800 hover:bg-[#FAF9F5] transition-all rounded-lg font-medium text-xs shadow-xs"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                Ingresar con Cuenta Google
              </button>
              
              <p className="text-[10px] text-zinc-400 text-center flex items-center justify-center gap-1 leading-none mt-1.5">
                Note: Se requiere redirección popup. Abre la app en
                <span className="font-bold underline flex items-center gap-0.5">
                  Nueva Pestaña <ExternalLink className="h-2.5 w-2.5" />
                </span>
                si se bloquea.
              </p>

              {/* Private offline mode */}
              <button
                id="demo-mode-btn"
                onClick={onDemoMode}
                className="w-full flex items-center justify-center gap-2.5 px-5 py-3 border border-zinc-300 bg-zinc-900 hover:bg-zinc-950 text-white transition-all rounded-lg text-xs font-semibold shadow-xs"
              >
                <HardDrive className="h-4 w-4 text-white" />
                Continuar usando Almacenamiento Local Privado (Sin Cuenta)
              </button>

              <div className="mt-6 p-4 bg-[#F2F2EC]/80 rounded-lg border border-zinc-200 text-[10.5px] text-[#5C5C59] leading-relaxed">
                <span className="font-bold text-[#1C1C1A] block mb-1">Modelos de Almacenamiento y Sincronización Real:</span>
                • <strong className="text-[#1C1C1A]">Sincronización Nube Multi-Dispositivo (Google / Correo)</strong>: Guarda tus productos y reservas de manera permanente en los servidores seguros y redundantes de Google Cloud Firestore. Tus datos estarán sincronizados al 100% y accesibles simultáneamente (por ejemplo: ingresando productos desde tu laptop o computadora y realizando o reservando tallas al instante en tu teléfono celular).<br />
                • <strong className="text-[#1C1C1A]">Almacenamiento Local Privado (Dispositivo Actual)</strong>: Diseñado para resguardar la información de forma local y 100% aislada en el navegador web de este dispositivo. Es perfecto si el dispositivo no saldrá a otros terminales y prefieres no compartir datos en la nube. Tus registros quedan grabados de forma real y permanente en la base de datos de tu disco duro (puedes restaurar o moverlos libremente descargando una Copia de Seguridad JSON en cualquier momento).
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
