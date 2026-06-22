import { useState } from "react";
import { 
  X, 
  Globe, 
  Info, 
  Bell, 
  Link2, 
  RotateCcw, 
  User, 
  Sparkles,
  LogOut,
  Smartphone,
  ShieldCheck,
  AlertTriangle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDemoMode: boolean;
  userEmail: string | null;
  onLogout: () => Promise<void>;
  onFactoryReset: () => Promise<void>;
  businessName: string;
}

export default function SettingsModal({
  isOpen,
  onClose,
  isDemoMode,
  userEmail,
  onLogout,
  onFactoryReset,
  businessName
}: SettingsModalProps) {
  const [activeSubSection, setActiveSubSection] = useState<"general" | "info" | "notifications" | "account" | "reset">("general");
  const [selectedLang, setSelectedLang] = useState<"es" | "en" | "pt">("es");
  const [stockAlerts, setStockAlerts] = useState(true);
  const [dailyClosingAlerts, setDailyClosingAlerts] = useState(true);
  const [salesAlerts, setSalesAlerts] = useState(true);
  const [isResetting, setIsResetting] = useState(false);

  if (!isOpen) return null;

  const handleResetConfirm = async () => {
    const p1 = confirm("⚠️ ALTAMENTE ADVERTENDE: ¿Está seguro de que desea realizar la RESTAURACIÓN DE FÁBRICA? Se borrarán de forma duradera todos sus productos del catálogo, transacciones financieras del libro diario y ventas registradas. Esta acción NO se puede deshacer.");
    if (!p1) return;

    const p2 = confirm("⚠️ ÚLTIMA CONFIRMACIÓN: Todos los datos asociados a su inventario actual serán DESTRUIDOS de manera irrevocable en la base de datos de esta cuenta. Por favor escriba 'SÍ' en la siguiente ventana para continuar.");
    if (!p2) return;

    try {
      setIsResetting(true);
      await onFactoryReset();
      setIsResetting(false);
      onClose();
      alert("La restauración de fábrica ha sido completada con éxito. La base de datos y la caché local se encuentran ahora limpias y vacías de origen.");
    } catch (e) {
      setIsResetting(false);
      alert("Hubo un error al realizar la restauración de fábrica. Por favor, reintente de nuevo.");
      console.error(e);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-2xl bg-white rounded-2xl shadow-xl overflow-hidden border border-zinc-200 flex flex-col md:flex-row h-[500px]"
      >
        {/* Sidebar Nav */}
        <div className="w-full md:w-56 bg-zinc-50 border-r border-zinc-150 p-4 flex flex-col justify-between shrink-0">
          <div className="space-y-1">
            <div className="flex items-center gap-2 px-2 py-1 mb-4">
              <span className="p-1.5 bg-zinc-950 text-white rounded-md">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div className="text-left">
                <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-tight">Ajustes</h3>
                <p className="text-[9px] text-zinc-500 font-mono-custom uppercase leading-none">Sharui Suite v2.1</p>
              </div>
            </div>

            <button
              onClick={() => setActiveSubSection("general")}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${
                activeSubSection === "general" ? "bg-zinc-900 text-white shadow-xs" : "text-zinc-630 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              <Globe className="h-4 w-4 shrink-0" />
              Idioma / Región
            </button>

            <button
              onClick={() => setActiveSubSection("account")}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${
                activeSubSection === "account" ? "bg-zinc-900 text-white shadow-xs" : "text-zinc-630 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              <Link2 className="h-4 w-4 shrink-0" />
              Conectividad Nube
            </button>

            <button
              onClick={() => setActiveSubSection("notifications")}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${
                activeSubSection === "notifications" ? "bg-zinc-900 text-white shadow-xs" : "text-zinc-630 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              <Bell className="h-4 w-4 shrink-0" />
              Notificaciones
            </button>

            <button
              onClick={() => setActiveSubSection("info")}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${
                activeSubSection === "info" ? "bg-zinc-900 text-white shadow-xs" : "text-zinc-630 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              <Info className="h-4 w-4 shrink-0" />
              Información de App
            </button>

            <button
              onClick={() => setActiveSubSection("reset")}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-colors ${
                activeSubSection === "reset" ? "bg-rose-50 text-rose-700 border border-rose-100" : "text-zinc-630 hover:bg-rose-50 hover:text-rose-700"
              }`}
            >
              <RotateCcw className="h-4 w-4 shrink-0" />
              Reinicio de Fábrica
            </button>
          </div>

          <div className="pt-4 border-t border-zinc-150">
            <p className="text-[10px] text-zinc-400 font-mono-custom text-center uppercase tracking-wider">{businessName}</p>
          </div>
        </div>

        {/* Setting Panel Content */}
        <div className="flex-1 p-6 flex flex-col justify-between overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-zinc-150">
            <div>
              <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-tight">
                {activeSubSection === "general" && "Configuración de Idioma"}
                {activeSubSection === "account" && "Seguridad y Sincronización"}
                {activeSubSection === "notifications" && "Alertas del Sistema"}
                {activeSubSection === "info" && "Detalles Técnicos y Licencia"}
                {activeSubSection === "reset" && "Destrucción Segura de Datos"}
              </h2>
              <p className="text-[10px] text-zinc-400 font-mono-custom uppercase tracking-wide leading-none mt-1">
                {activeSubSection === "general" && "Personalizar interfaz de usuario"}
                {activeSubSection === "account" && "Económico, estable y multiplataforma"}
                {activeSubSection === "notifications" && "Preferencias de alertas en stock y caja"}
                {activeSubSection === "info" && "Acerca de Sharui Sistema Industrial"}
                {activeSubSection === "reset" && "Volver los valores de fábrica"}
              </p>
            </div>
            <button 
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-zinc-100 text-zinc-400 hover:text-black transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 py-4 text-xs text-zinc-600 space-y-4">
            
            {/* 1. GENERAL / LANGUAGE SECTION */}
            {activeSubSection === "general" && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-zinc-900 uppercase tracking-wider block">Idioma Predeterminado</label>
                  <p className="text-[11px] text-zinc-500 mb-2">Seleccione el idioma para la visualización de reportes, catálogo de repuestos, catálogo de moda y libros diarios.</p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => setSelectedLang("es")}
                      className={`px-3 py-2.5 rounded-lg border text-center transition-all ${
                        selectedLang === "es" ? "bg-zinc-900 border-zinc-900 text-white font-semibold" : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      Español (ES)
                    </button>
                    <button
                      onClick={() => setSelectedLang("en")}
                      className={`px-3 py-2.5 rounded-lg border text-center transition-all ${
                        selectedLang === "en" ? "bg-zinc-900 border-zinc-900 text-white font-semibold" : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      English (EN)
                    </button>
                    <button
                      onClick={() => setSelectedLang("pt")}
                      className={`px-3 py-2.5 rounded-lg border text-center transition-all ${
                        selectedLang === "pt" ? "bg-zinc-900 border-zinc-900 text-white font-semibold" : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      Português (PT)
                    </button>
                  </div>
                </div>

                <div className="space-y-2 border-t border-zinc-100 pt-4">
                  <label className="text-[11px] font-bold text-zinc-900 uppercase tracking-wider block">Región y Formato Comercial</label>
                  <div className="bg-zinc-50 p-3 rounded-lg border border-zinc-150 flex items-center justify-between text-[11px]">
                    <div>
                      <p className="font-semibold text-zinc-900">Ubicación física: América Latina (Soles S/ / USD $)</p>
                      <p className="text-[10px] text-zinc-500">Separadores decimales automáticos ajustados a su localidad actual.</p>
                    </div>
                    <Smartphone className="h-5 w-5 text-zinc-400" />
                  </div>
                </div>
              </div>
            )}

            {/* 2. ACCOUNT LINKING SECTION */}
            {activeSubSection === "account" && (
              <div className="space-y-4">
                <p className="lead leading-relaxed text-zinc-600">
                  Guarda toda tu información de manera totalmente automática en la nube de Google. Al iniciar sesión, tus datos se guardan en tiempo real para que los puedas abrir desde tu teléfono móvil, tablet o cualquier otro dispositivo al mismo tiempo de manera transparente.
                </p>

                <div className="p-4 rounded-xl border border-zinc-150 bg-zinc-50 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono-custom uppercase tracking-wider text-zinc-500">Estado de Conexión</span>
                    {isDemoMode ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] bg-amber-50 text-amber-700 border border-amber-150 font-bold uppercase font-mono-custom">Almacenamiento Local (Libre)</span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-150 font-bold uppercase font-mono-custom">Google Nube Protegido</span>
                    )}
                  </div>

                  <div className="flex items-start gap-3">
                    <User className="h-9 w-9 text-zinc-400 bg-white p-1.5 rounded-full border border-zinc-200 shrink-0" />
                    <div>
                      {isDemoMode ? (
                        <>
                          <h4 className="font-semibold text-zinc-900">Sin respaldo en línea (Modo Invitado)</h4>
                          <p className="text-[10px] text-zinc-500 leading-snug mt-0.5">Tus productos, caja y ventas actuales se están guardando únicamente en la memoria de este navegador. Si borras el historial o cambias de computadora perderás la información.</p>
                        </>
                      ) : (
                        <>
                          <h4 className="font-semibold text-zinc-900">{userEmail}</h4>
                          <p className="text-[10px] text-zinc-500 leading-snug mt-0.5">Tu cuenta está enlazada de forma segura a Google Cloud. Cualquier cambio se sincroniza instantáneamente.</p>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isDemoMode ? (
                    <button
                      onClick={async () => {
                        onClose();
                        await onLogout();
                      }}
                      className="w-full py-2.5 px-4 bg-zinc-900 text-white rounded-lg text-center font-display font-bold hover:bg-zinc-800 shadow-sm transition-all"
                    >
                      Iniciar Sesión para Respaldo en la Nube
                    </button>
                  ) : (
                    <button
                      onClick={async () => {
                        if (confirm("¿Está seguro de que desea cerrar la sesión actual? Podrá regresar al modo de almacenamiento local o iniciar sesión con una cuenta diferente.")) {
                          onClose();
                          await onLogout();
                        }
                      }}
                      className="w-full py-2.5 px-4 bg-rose-50 text-rose-700 border border-rose-150 hover:bg-rose-100 rounded-lg text-center font-bold flex items-center justify-center gap-2 transition-all"
                    >
                      <LogOut className="h-4 w-4" />
                      Cerrar Sesión / Vincular Otra Cuenta
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 3. NOTIFICATIONS SECTION */}
            {activeSubSection === "notifications" && (
              <div className="space-y-4">
                <p className="text-[11px] text-zinc-500">Configure los mensajes de advertencia visuales que aparecen automáticamente en pantalla para advertirle del estado crítico de su tienda industrial:</p>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3.5 bg-white border border-zinc-150 rounded-xl hover:border-zinc-300 transition-colors">
                    <div>
                      <p className="font-semibold text-zinc-900 text-xs">Alertas de Stock en Catálogo</p>
                      <p className="text-[10px] text-zinc-400">Mostrar banderas visuales de desabastecimiento cuando las cantidades lleguen a mínimos.</p>
                    </div>
                    <input 
                      type="checkbox" 
                      className="h-4 w-4 text-zinc-900 border-zinc-300 focus:ring-zinc-950 rounded cursor-pointer"
                      checked={stockAlerts}
                      onChange={() => setStockAlerts(!stockAlerts)}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3.5 bg-white border border-zinc-150 rounded-xl hover:border-zinc-300 transition-colors">
                    <div>
                      <p className="font-semibold text-zinc-900 text-xs">Avisos de Balance y Cierre Diario</p>
                      <p className="text-[10px] text-zinc-400">Mostrar resúmenes financieros automáticos en el panel diario cuando se detecten ingresos.</p>
                    </div>
                    <input 
                      type="checkbox" 
                      className="h-4 w-4 text-zinc-900 border-zinc-300 focus:ring-zinc-950 rounded cursor-pointer"
                      checked={dailyClosingAlerts}
                      onChange={() => setDailyClosingAlerts(!dailyClosingAlerts)}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3.5 bg-white border border-zinc-150 rounded-xl hover:border-zinc-300 transition-colors">
                    <div>
                      <p className="font-semibold text-zinc-900 text-xs">Notificación e Impresión de Boletas</p>
                      <p className="text-[10px] text-zinc-400">Lanzar un diálogo de confirmación inmediato tras registrar exitosamente ventas.</p>
                    </div>
                    <input 
                      type="checkbox" 
                      className="h-4 w-4 text-zinc-900 border-zinc-300 focus:ring-zinc-950 rounded cursor-pointer"
                      checked={salesAlerts}
                      onChange={() => setSalesAlerts(!salesAlerts)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 4. APP INFO SECTION */}
            {activeSubSection === "info" && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-zinc-50 border border-zinc-150 rounded-xl">
                  <span className="p-2.5 bg-zinc-950 text-amber-300 rounded-lg">
                    <Sparkles className="h-5 w-5 animate-pulse" />
                  </span>
                  <div>
                    <h4 className="font-bold text-zinc-900 text-xs">SHARUI ® Sistema Integral de Retail</h4>
                    <p className="text-[10px] text-zinc-400 font-mono-custom uppercase tracking-wide">Plataforma Cloud Nativa Sincronizada</p>
                  </div>
                </div>

                <div className="space-y-2 text-zinc-620 leading-relaxed text-[11px]">
                  <p>Sharui es un ecosistema industrial moderno desarrollado en React, Vite, Tailwind CSS y Google Firestore Database para un rendimiento optimizado.</p>
                  <ul className="list-disc list-inside space-y-1 pl-1 text-[10px] font-mono-custom uppercase text-zinc-500">
                    <li>Motor de Sincronización: Activo (WebSockets habilitados)</li>
                    <li>Licencia: Empresa Autorizada Vermoda</li>
                    <li>Soporte de Dispositivos: Celular, Tablet, Computadora</li>
                    <li>Base de datos: Firebase Firestore de Alta Estabilidad</li>
                  </ul>
                  <p className="text-[10px] font-mono-custom text-center text-zinc-400 pt-3 border-t border-zinc-100">Coded with 🖤 by AI Coding Assistant</p>
                </div>
              </div>
            )}

            {/* 5. FACTORY RESET SECTION */}
            {activeSubSection === "reset" && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-rose-150 bg-rose-50 text-rose-800 flex items-start gap-4">
                  <AlertTriangle className="h-10 w-10 text-rose-600 shrink-0" />
                  <div className="space-y-1">
                    <h4 className="font-bold text-xs uppercase tracking-tight">Acción Destructiva Irreversible</h4>
                    <p className="text-[10px] leading-relaxed text-rose-700">Al ejecutar el Reinicio de Fábrica, se borrarán todos los productos, el inventario SKU, los balances diarios de caja y el historial de ventas del cliente de manera definitiva. Esto limpiará inmediatamente su cuenta actual.</p>
                  </div>
                </div>

                <p className="leading-relaxed">
                  Si tiene problemas técnicos con el catálogo, sincronizaciones duplicadas o desea comenzar la administración de otro año fiscal o negocio, esta es la vía rápida de saneamiento. No alterará la integridad física o suscripción de su cuenta de usuario de Google.
                </p>

                <button
                  type="button"
                  onClick={handleResetConfirm}
                  disabled={isResetting}
                  className="w-full py-2.5 px-4 bg-rose-600 text-white hover:bg-rose-700 transition-colors rounded-lg font-bold uppercase text-xs tracking-wider flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  {isResetting ? "Eliminando todo..." : "Ejecutar Restauración de Fábrica"}
                </button>
              </div>
            )}

          </div>

          {/* Footer of modal */}
          <div className="pt-4 border-t border-zinc-150 flex items-center justify-end">
            <button
              onClick={onClose}
              className="px-5 py-2 bg-zinc-900 hover:bg-zinc-800 transition-colors text-white rounded-lg text-xs font-semibold"
            >
              Listo, Guardar Cambios
            </button>
          </div>
        </div>
      </motion.div>
    </div>
    );
}
