import React, { useRef, useState } from "react";
import { 
  Cloud, 
  HardDrive, 
  Download, 
  Upload, 
  Database, 
  FileSpreadsheet, 
  Info, 
  CheckCircle2, 
  AlertTriangle, 
  ExternalLink,
  RefreshCw,
  Trash2
} from "lucide-react";
import { Product, DailyLogEntry, Sale } from "../types";

interface BackupsProps {
  products: Product[];
  ledger: DailyLogEntry[];
  sales: Sale[];
  isDemoMode: boolean;
  userEmail: string | null;
  onImportData: (data: { products?: Product[]; ledger?: DailyLogEntry[]; sales?: Sale[] }) => Promise<void>;
  onClearAllLocalData?: () => void;
}

export default function Backups({ 
  products, 
  ledger, 
  sales, 
  isDemoMode, 
  userEmail,
  onImportData,
  onClearAllLocalData
}: BackupsProps) {
  const [importStatus, setImportStatus] = useState<{ success?: boolean; message: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generate date string for file names
  const getTimestamp = () => {
    return new Date().toISOString().slice(0, 10) + "_" + new Date().toTimeString().slice(0, 8).replace(/:/g, "-");
  };

  // 1. Export as Full Database JSON
  const handleExportJSON = () => {
    const backupData = {
      app: "SHARUI_INTEGRAL_RETAIL_CO",
      version: "2.0",
      exportedAt: new Date().toISOString(),
      storageType: isDemoMode ? "LocalBrowserStorage" : "FirebaseFirestoreCloud",
      account: isDemoMode ? "Administrador_Local_Privado" : userEmail || "Authenticated_User",
      data: {
        products,
        sales,
        ledger
      }
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `SHARUI_RESPALDO_${getTimestamp()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // 2. Export Products as CSV
  const handleExportProductsCSV = () => {
    const headers = ["ID", "Codigo / SKU", "Nombre", "Categoria", "Tallas Disponibles", "Descripcion"];
    const rows = products.map(p => [
      p.id,
      p.code,
      p.name,
      p.category,
      p.sizes.join(" | "),
      p.description.replace(/"/g, '""')
    ]);

    const csvContent = [headers, ...rows]
      .map(e => e.map(val => `"${val}"`).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `SHARUI_CATALOGO_PRODUCTOS_${getTimestamp()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  // 3. Export Sales as CSV
  const handleExportSalesCSV = () => {
    const headers = ["ID", "Fecha", "Estado", "Codigo Producto (SKU)", "Talla Vendida", "Precio Cobrado (Bs.)", "Cliente Name", "Whatsapp", "Ciudad Despacho", "Transporte"];
    const rows = sales.map(s => [
      s.id,
      s.date,
      s.status,
      s.productCode,
      s.selectedSize,
      s.price.toFixed(2),
      s.clientName,
      s.whatsapp,
      s.city,
      s.logistics
    ]);

    const csvContent = [headers, ...rows]
      .map(e => e.map(val => `"${val}"`).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `SHARUI_REPORTE_VENTAS_${getTimestamp()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  // 4. Export Accounting Ledger as CSV
  const handleExportLedgerCSV = () => {
    const headers = ["ID", "Fecha", "Concepto", "Categoria", "Monto (Bs.)", "Estado"];
    const rows = ledger.map(l => [
      l.id,
      l.date,
      l.concept,
      l.category,
      l.amount.toFixed(2),
      l.isLocked ? "CERRADO" : "CONCILIADO"
    ]);

    const csvContent = [headers, ...rows]
      .map(e => e.map(val => `"${val}"`).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `SHARUI_LIBRO_DIARIO_${getTimestamp()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  // Parse uploaded JSON files
  const processBackupFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);
        
        // Validation check for correct schema format
        if (parsed?.app !== "SHARUI_INTEGRAL_RETAIL_CO" || !parsed?.data) {
          setImportStatus({
            success: false,
            message: "El archivo no parece ser una copia de seguridad oficial de SHARUI o está corrupto."
          });
          return;
        }

        const { products: pList, ledger: lList, sales: sList } = parsed.data;
        
        await onImportData({
          products: Array.isArray(pList) ? pList : [],
          ledger: Array.isArray(lList) ? lList : [],
          sales: Array.isArray(sList) ? sList : []
        });

        setImportStatus({
          success: true,
          message: `¡Copia de seguridad restaurada con éxito! Se cargaron ${pList?.length || 0} productos, ${sList?.length || 0} ventas y ${lList?.length || 0} logs contables.`
        });
      } catch (err) {
        setImportStatus({
          success: false,
          message: "Error al interpretar la información del archivo. Asegúrate que sea un JSON válido."
        });
      }
    };
    reader.readAsText(file);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processBackupFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processBackupFile(e.target.files[0]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Informative Header card */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="font-display text-lg font-bold text-zinc-900 flex items-center gap-2">
          <Database className="h-5 w-5 text-zinc-800" />
          Centro de Control de Datos y Copias de Seguridad
        </h2>
        <p className="text-xs text-zinc-500 mt-1">
          La transparencia total de tu negocio es fundamental. Aquí puedes descargar respaldos físicos de toda tu información, exportar reportes compatibles con Google Sheets/Excel, o cargar copias de seguridad anteriores para restaurar tu catálogo y ventas al instante.
        </p>

        {/* Current status info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <div className="p-4 rounded-lg bg-zinc-50 border border-zinc-150 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-mono-custom tracking-widest text-zinc-400 font-semibold">Base de Datos Activa</span>
              <div className="flex items-center gap-1.5 mt-1">
                {isDemoMode ? (
                  <>
                    <HardDrive className="h-3.5 w-3.5 text-[#2C2C2A]" />
                    <span className="text-xs font-bold text-[#1C1C1A]">Almacenamiento Local Privado</span>
                  </>
                ) : (
                  <>
                    <Cloud className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-800">Sincronización Nube Activa</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-zinc-50 border border-zinc-150 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-mono-custom tracking-widest text-zinc-400 font-semibold">Usuario Directivo</span>
              <p className="text-xs font-semibold text-zinc-800 mt-1 truncate max-w-[200px]">
                {isDemoMode ? "Administrador Local (Privado)" : userEmail || "Conectado"}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-zinc-50 border border-zinc-150 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-mono-custom tracking-widest text-zinc-400 font-semibold">Volumen de Información</span>
              <div className="text-xs text-zinc-800 mt-1 font-medium flex gap-3">
                <span>📦 {products.length} Items</span>
                <span>🛍️ {sales.length} Ventas</span>
                <span>📒 {ledger.length} Logs</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* EXPORTS CARD (Left 7-columns) */}
        <div className="lg:col-span-7 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-display font-bold text-sm text-zinc-900 border-b border-zinc-100 pb-3 uppercase tracking-wider">
              Descargar y Exportar Respaldos Compatibles
            </h3>
            
            {/* JSON BACKUP */}
            <div className="p-4 rounded-lg border border-zinc-150 hover:border-zinc-300 transition-colors flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                  <Database className="h-4 w-4 text-zinc-600" />
                  Copia de Seguridad Física Integral (Formato .JSON)
                </p>
                <p className="text-[11px] text-zinc-500">
                  Descarga un backup unificado que guarda todos los productos, ventas y transacciones en formato estructurado real compatible con bases de datos. Te servirá para restaurar toda la app en un solo clic.
                </p>
              </div>
              <button
                id="btn-export-json"
                onClick={handleExportJSON}
                className="px-3.5 py-1.5 bg-zinc-900 text-white hover:bg-zinc-800 transition-colors rounded-lg text-xs font-medium flex items-center gap-1.5 shrink-0 shadow-sm"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar JSON
              </button>
            </div>

            {/* CSV EXPORTS */}
            <div className="p-4 rounded-lg border border-zinc-150 space-y-3.5">
              <p className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
                Exportaciones Industriales de Hojas de Cálculo (.CSV)
              </p>
              <p className="text-[11px] text-zinc-500">
                Obtén tus tablas listas en formato CSV universal para abrirlas directamente en Excel, Numbers o subirlas a un documento de Google Drive en la Nube corporativa de tu marca.
              </p>

              <div className="grid sm:grid-cols-3 gap-3 pt-1.5">
                <button
                  id="btn-export-p-csv"
                  onClick={handleExportProductsCSV}
                  disabled={products.length === 0}
                  className="px-3 py-2 bg-zinc-50 border border-zinc-200 hover:bg-zinc-100 text-zinc-800 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 duration-200 disabled:opacity-50 disabled:hover:bg-zinc-50"
                  title={products.length === 0 ? "Catálogo vacío" : "Exportar productos"}
                >
                  <Download className="h-3.5 w-3.5" />
                  Exportar Catálogo
                </button>

                <button
                  id="btn-export-s-csv"
                  onClick={handleExportSalesCSV}
                  disabled={sales.length === 0}
                  className="px-3 py-2 bg-zinc-50 border border-zinc-200 hover:bg-zinc-100 text-zinc-800 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 duration-200 disabled:opacity-50 disabled:hover:bg-zinc-50"
                  title={sales.length === 0 ? "Sin libro de ventas" : "Exportar reportes de ventas"}
                >
                  <Download className="h-3.5 w-3.5" />
                  Reporte Ventas
                </button>

                <button
                  id="btn-export-l-csv"
                  onClick={handleExportLedgerCSV}
                  disabled={ledger.length === 0}
                  className="px-3 py-2 bg-zinc-50 border border-zinc-200 hover:bg-zinc-100 text-zinc-800 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 duration-200 disabled:opacity-50 disabled:hover:bg-zinc-50"
                  title={ledger.length === 0 ? "Sin transacciones" : "Exportar libro contable"}
                >
                  <Download className="h-3.5 w-3.5" />
                  Libro de Caja
                </button>
              </div>
            </div>
          </div>

          {/* Reset warnings for cleanliness */}
          {isDemoMode && onClearAllLocalData && (
            <div className="mt-6 pt-4 border-t border-zinc-100 flex items-center justify-between text-xs">
              <span className="text-zinc-500 font-medium">¿Deseas vaciar tu almacenamiento local privado para iniciar limpio?</span>
              <button
                id="btn-clear-local"
                onClick={() => {
                  if (confirm("¿Estás absolutamente seguro de vaciar el almacenamiento local actual? Se eliminará de manera definitiva el catálogo de productos y registros de venta en este dispositivo (se aconseja primero descargar un JSON de respaldo).")) {
                    onClearAllLocalData();
                  }
                }}
                className="px-3 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 duration-200 rounded-lg text-xs font-medium flex items-center gap-1.5"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Vaciar Catálogo Local
              </button>
            </div>
          )}
        </div>

        {/* IMPORTS / RESTORATION CARD (Right 5-columns) */}
        <div className="lg:col-span-5 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-display font-bold text-sm text-zinc-900 border-b border-zinc-100 pb-3 uppercase tracking-wider">
              Restaurar Copia de Seguridad
            </h3>
            
            <p className="text-[11px] text-zinc-500">
              Para subir un respaldo anterior, arrastra tu archivo <strong className="text-zinc-800">JSON</strong> oficial de SHARUI descargado o selecciónalo de tu computador. Esto poblará tus bases de datos activas.
            </p>

            {/* Draggable Drop Area */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                isDragging 
                  ? "border-zinc-900 bg-zinc-50" 
                  : "border-zinc-200 bg-zinc-50/50 hover:bg-zinc-50 hover:border-zinc-300"
              }`}
            >
              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".json"
                className="hidden"
              />
              <Upload className="h-8 w-8 mx-auto text-zinc-400 mb-2.5 animate-bounce" />
              <p className="text-xs font-bold text-zinc-700">Arrastra tu archivo aquí</p>
              <p className="text-[10px] text-zinc-400 mt-1">o haz clic para explorar tus archivos</p>
            </div>

            {/* Import Feedback State */}
            {importStatus && (
              <div className={`p-4.5 rounded-lg border text-xs flex gap-3 ${
                importStatus.success 
                  ? "bg-emerald-50 text-emerald-950 border-emerald-200" 
                  : "bg-rose-50 text-rose-950 border-rose-200"
              }`}>
                {importStatus.success ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <p className="font-bold">{importStatus.success ? "Restauración Exitosa" : "Error en Importación"}</p>
                  <p className="text-[11px] leading-relaxed text-zinc-600">{importStatus.message}</p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 p-4 rounded-lg bg-indigo-50/70 border border-indigo-100 flex items-start gap-3.5 text-xs text-indigo-950">
            <Info className="h-4.5 w-4.5 text-indigo-700 shrink-0 mt-0.5" />
            <div className="space-y-1.5 leading-relaxed">
              <span className="font-bold block">Guía de sincronización con Google</span>
              <p className="text-[11px]">
                Si buscas guardar todo automáticamente en la Nube global, asegúrate de conectarte haciendo clic en <strong className="text-indigo-900">Ingresar con Google Account</strong>. 
              </p>
              <p className="text-[11px] text-indigo-900 font-semibold flex items-center gap-1">
                ⚠️ Recordatorio: Si estás en vista integrada de AI Studio, asegúrate de presionar el botón de abrir la app en una nueva pestaña (ícono del navegador arriba a la derecha). Esto evitará que tu navegador bloquee la ventana pop-up oficial de Google.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
