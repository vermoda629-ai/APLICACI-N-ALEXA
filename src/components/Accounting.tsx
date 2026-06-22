import React, { useState, useMemo, useEffect } from "react";
import { DailyLogEntry } from "../types";
import { 
  Plus, 
  Trash2, 
  Edit2,
  FileSpreadsheet, 
  Lock, 
  Unlock, 
  TrendingUp, 
  TrendingDown, 
  Info,
  Layers,
  X,
  PlusCircle,
  MinusCircle,
  HelpCircle,
  CheckCircle2
} from "lucide-react";
import * as XLSX from "xlsx";

interface AccountingProps {
  ledger: DailyLogEntry[];
  onAddLog: (entry: Omit<DailyLogEntry, "ownerId" | "createdAt" | "isLocked">) => Promise<void>;
  onDeleteLog: (id: string) => Promise<void>;
  onToggleLock: (id: string, isLocked: boolean) => Promise<void>;
  onUpdateLog: (entry: DailyLogEntry) => Promise<void>;
}

export default function Accounting({ ledger, onAddLog, onDeleteLog, onToggleLock, onUpdateLog }: AccountingProps) {
  // Filters & State
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedType, setSelectedType] = useState<"all" | "income" | "expense">("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Form Fields State
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [formType, setFormType] = useState<"income" | "expense">("income");
  const [formAmount, setFormAmount] = useState("");
  const [formConcept, setFormConcept] = useState("");
  const [formCategory, setFormCategory] = useState("VENTAS");

  // Edit State
  const [editingLog, setEditingLog] = useState<DailyLogEntry | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editType, setEditType] = useState<"income" | "expense">("income");
  const [editAmount, setEditAmount] = useState("");
  const [editConcept, setEditConcept] = useState("");
  const [editCategory, setEditCategory] = useState("VENTAS");

  const incomeCategories = ["VENTAS", "PUBLICIDAD", "OTROS"];
  const expenseCategories = [
    "SERVICIOS BÁSICOS", "WI-FI", "MARKETING/PUBLICIDAD", 
    "PERSONAL", "ALQUILER", "INFRAESTRUCTURA", "MERCADERÍA", "OTROS"
  ];

  const ledgerCategories = useMemo(() => {
    return [...incomeCategories, ...expenseCategories];
  }, []);

  // Sync category state when toggling type
  useEffect(() => {
    if (formType === "income") {
      setFormCategory("VENTAS");
    } else {
      setFormCategory("SERVICIOS BÁSICOS");
    }
  }, [formType]);

  useEffect(() => {
    if (editingLog) {
      setEditDate(editingLog.date);
      setEditType(editingLog.amount >= 0 ? "income" : "expense");
      setEditAmount(Math.abs(editingLog.amount).toString());
      setEditConcept(editingLog.concept);
      setEditCategory(editingLog.category);
    }
  }, [editingLog]);

  useEffect(() => {
    if (!editingLog) return;
    const allowed = editType === "income" ? incomeCategories : expenseCategories;
    if (!allowed.includes(editCategory)) {
      setEditCategory(allowed[0]);
    }
  }, [editType]);

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLog) return;

    const amountVal = parseFloat(editAmount);
    if (isNaN(amountVal) || amountVal <= 0) {
      alert("Por favor introduzca un monto válido y mayor a cero.");
      return;
    }
    if (!editConcept.trim()) {
      alert("Por favor introduzca un concepto descriptivo.");
      return;
    }

    try {
      const realAmount = editType === "income" ? amountVal : -amountVal;
      const updated: DailyLogEntry = {
        ...editingLog,
        date: editDate,
        amount: realAmount,
        concept: editConcept.trim(),
        category: editCategory
      };

      await onUpdateLog(updated);
      setEditingLog(null);
    } catch (e) {
      console.error(e);
    }
  };

  // Filter and sort ledger entries
  const filteredLedger = useMemo(() => {
    return ledger
      .filter(entry => {
        const matchesType = 
          selectedType === "all" ||
          (selectedType === "income" && entry.amount > 0) ||
          (selectedType === "expense" && entry.amount < 0);

        const matchesCategory = selectedCategory === "all" || entry.category === selectedCategory;

        const matchesQuery = entry.concept.toLowerCase().includes(searchQuery.toLowerCase()) ||
                             entry.category.toLowerCase().includes(searchQuery.toLowerCase());

        return matchesType && matchesCategory && matchesQuery;
      })
      .sort((a, b) => b.date.localeCompare(a.date)); // newest first
  }, [ledger, selectedType, selectedCategory, searchQuery]);

  // Mini highlights calculator
  const stats = useMemo(() => {
    let incomeSum = 0;
    let expenseSum = 0;
    filteredLedger.forEach(e => {
      if (entryIsIncome(e.amount)) {
        incomeSum += e.amount;
      } else {
        expenseSum += Math.abs(e.amount);
      }
    });

    return {
      incomeSum,
      expenseSum,
      balance: incomeSum - expenseSum
    };
  }, [filteredLedger]);

  function entryIsIncome(amt: number): boolean {
    return amt >= 0;
  }

  // Handle addition
  const handleOpenAdd = () => {
    setFormDate(new Date().toISOString().split("T")[0]);
    setFormType("income");
    setFormAmount("");
    setFormConcept("");
    setFormCategory("VENTAS");
    setShowAddModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountVal = parseFloat(formAmount);
    if (isNaN(amountVal) || amountVal <= 0) {
      alert("Por favor introduzca un monto válido y mayor a cero.");
      return;
    }
    if (!formConcept.trim()) {
      alert("Por favor introduzca un concepto descriptivo.");
      return;
    }

    try {
      // If of type expense, save as negative amount
      const realAmount = formType === "income" ? amountVal : -amountVal;
      
      const newEntry = {
        id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        date: formDate,
        amount: realAmount,
        concept: formConcept.trim(),
        category: formCategory
      };

      await onAddLog(newEntry);
      setShowAddModal(false);
    } catch (e) {
      console.error(e);
    }
  };

  // Export ledger to excel
  const exportToExcel = () => {
    if (filteredLedger.length === 0) {
      alert("No hay registros en el libro diario que coincidan para exportar.");
      return;
    }

    const exportData = filteredLedger.map(e => ({
      "FECHA RESTRIC." : e.date,
      "TIPO DE MONTO": e.amount > 0 ? "INGRESO" : "EGRESO",
      "MONTO (Bs.)": Math.abs(e.amount),
      "CONCEPTO": e.concept,
      "CATEGORÍA": e.category,
      "ESTADO DE CIERRE": e.isLocked ? "CERRADO" : "ABIERTO"
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "LibroDiario_Sharui");

    worksheet["!cols"] = [
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 30 },
      { wch: 15 },
      { wch: 15 }
    ];

    XLSX.writeFile(workbook, `Libro_Diario_SHARUI_${Date.now()}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Top Ledger Stats Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Ingresos - Azul Marino Transparente */}
        <div className="p-4 bg-blue-950/[0.03] border border-blue-950/10 rounded-xl flex items-center justify-between shadow-xs transition-all hover:scale-[1.01]">
          <div>
            <span className="text-[10px] uppercase font-mono-custom tracking-widest text-[#0F172A]/75 font-bold">Total Ingresos</span>
            <p className="text-xl font-bold font-display text-blue-950 mt-1">Bs. {stats.incomeSum.toFixed(2)}</p>
          </div>
          <div className="p-2.5 bg-blue-950/10 text-[#0F172A] rounded-lg">
            <TrendingUp className="h-4 w-4" />
          </div>
        </div>

        {/* Total Egresos - Café Transparente */}
        <div className="p-4 bg-amber-950/[0.03] border border-amber-950/10 rounded-xl flex items-center justify-between shadow-xs transition-all hover:scale-[1.01]">
          <div>
            <span className="text-[10px] uppercase font-mono-custom tracking-widest text-[#451a03]/80 font-bold">Total Egresos</span>
            <p className="text-xl font-bold font-display text-[#382013] mt-1">Bs. {stats.expenseSum.toFixed(2)}</p>
          </div>
          <div className="p-2.5 bg-amber-950/10 text-amber-900 rounded-lg">
            <TrendingDown className="h-4 w-4" />
          </div>
        </div>

        {/* Balance del Rango - Negro Sólido */}
        <div className="p-4 bg-zinc-900 border border-zinc-900 rounded-xl flex items-center justify-between text-white shadow-md transition-all hover:scale-[1.01] relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 w-16 h-16 rounded-full bg-white/5 pointer-events-none" />
          <div className="relative z-10">
            <span className="text-[10px] uppercase font-mono-custom tracking-widest text-zinc-400 font-bold">Balance de Caja</span>
            <p className={`text-xl font-bold font-display mt-1 ${stats.balance >= 0 ? "text-white" : "text-rose-400"}`}>
              Bs. {stats.balance.toFixed(2)}
            </p>
          </div>
          <div className="p-2.5 bg-white/10 text-white rounded-lg relative z-10">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Accounting Filters Sub-bar */}
      <div className="py-4 px-4 bg-white border border-[#E9E9E4] rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          {/* Quick Search */}
          <input
            type="text"
            placeholder="Buscar por concepto..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 max-w-xs px-3.5 py-1.5 text-xs bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800 transition-colors"
          />

          {/* Type trigger toggles */}
          <div className="flex p-0.5 bg-[#F5F5F3] border border-[#E4E4E0] rounded-lg text-xs">
            <button
              onClick={() => setSelectedType("all")}
              className={`px-3 py-1 rounded-md transition-colors ${
                selectedType === "all" ? "bg-white text-zinc-900 font-semibold" : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setSelectedType("income")}
              className={`px-3 py-1 rounded-md transition-colors ${
                selectedType === "income" ? "bg-white text-emerald-800 font-semibold" : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Ingresos
            </button>
            <button
              onClick={() => setSelectedType("expense")}
              className={`px-3 py-1 rounded-md transition-colors ${
                selectedType === "expense" ? "bg-white text-rose-800 font-semibold" : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Gastos
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Excel Export */}
          <button
            onClick={exportToExcel}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#F2F2EC] text-[#5C5C59] border border-[#E5E5DE] hover:bg-zinc-200 transition-all"
            title="Exportar reporte contable seleccionado a Excel"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Descargar Reporte
          </button>

          {/* Open add button */}
          <button
            id="open-add-log-btn"
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-1.5 font-display font-medium text-xs rounded-lg bg-[#2C2C2A] text-white hover:bg-[#40403C] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Nuevo Registro
          </button>
        </div>
      </div>

      {/* Main Ledger Table */}
      <div className="bg-white border border-zinc-250 rounded-xl overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-105/90">
                <th className="p-4 text-zinc-900 text-xs font-bold font-display uppercase tracking-wider">Fecha</th>
                <th className="p-4 text-zinc-900 text-xs font-bold font-display uppercase tracking-wider">Concepto</th>
                <th className="p-4 text-zinc-900 text-xs font-bold font-display uppercase tracking-wider">Categoría</th>
                <th className="p-4 text-zinc-900 text-xs font-bold font-display uppercase tracking-wider">Estado de Cierre</th>
                <th className="p-4 text-zinc-900 text-xs font-bold font-display uppercase tracking-wider text-right">Monto</th>
                <th className="p-4 text-zinc-900 text-xs font-bold font-display uppercase tracking-wider text-center">Controles</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F2EC]">
              {filteredLedger.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-xs text-zinc-400 font-medium">
                    No se registran actividades contables con los filtros actuales.
                  </td>
                </tr>
              ) : (
                filteredLedger.map((row) => {
                  const isIncome = row.amount >= 0;
                  return (
                    <tr key={row.id} className="hover:bg-zinc-50/50 transition-colors">
                      {/* Date */}
                      <td className="p-4 text-xs font-mono-custom text-zinc-600">
                        {row.date}
                      </td>

                      {/* Concept */}
                      <td className="p-4 text-xs font-semibold text-zinc-800">
                        {row.concept}
                      </td>

                      {/* Category Badge */}
                      <td className="p-4 text-xs">
                        <span className="text-[10px] px-2 py-0.5 rounded-full inline-block border border-zinc-200 bg-zinc-50 text-zinc-600 font-medium">
                          {row.category}
                        </span>
                      </td>

                      {/* Lock Status indicator */}
                      <td className="p-4 text-xs">
                        <button
                          onClick={() => onToggleLock(row.id, !row.isLocked)}
                          className={`flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-md transition-colors ${
                            row.isLocked 
                              ? "bg-amber-50 text-amber-800 border border-amber-200" 
                              : "bg-zinc-100 text-zinc-500 border border-zinc-200 hover:text-zinc-800"
                          }`}
                          title={row.isLocked ? "Desbloquear de forma segura" : "Cerrar transacción contra modificaciones"}
                        >
                          {row.isLocked ? (
                            <>
                              <Lock className="h-3 w-3 shrink-0" />
                              CERRADO
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3 w-3 shrink-0" />
                              ABIERTO
                            </>
                          )}
                        </button>
                      </td>

                      {/* Amount */}
                      <td className={`p-4 text-xs font-mono-custom text-right font-bold ${isIncome ? "text-emerald-700" : "text-rose-600"}`}>
                        {isIncome ? "+" : "-"} Bs. {Math.abs(row.amount).toFixed(2)}
                      </td>

                      {/* Delete actions */}
                      <td className="p-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            disabled={row.isLocked}
                            onClick={() => setEditingLog(row)}
                            className={`p-1.5 rounded-md transition-all ${
                              row.isLocked 
                                ? "text-zinc-300 cursor-not-allowed" 
                                : "text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                            }`}
                            title={row.isLocked ? "Registro cerrado. Desbloquee primero para modificar." : "Editar registro"}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            disabled={row.isLocked}
                            onClick={() => {
                              if (confirm(`¿Eliminar definitivamente el registro "${row.concept}"?`)) {
                                onDeleteLog(row.id);
                              }
                            }}
                            className={`p-1.5 rounded-md transition-all ${
                              row.isLocked 
                                ? "text-zinc-300 cursor-not-allowed" 
                                : "text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                            }`}
                            title={row.isLocked ? "Registro cerrado. Desbloquee primero para modificar." : "Eliminar registro"}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Operation Warnings Info box */}
      <div className="p-4 bg-zinc-100 border border-zinc-200 rounded-xl text-xs text-zinc-600 flex items-start gap-3">
        <Info className="h-4.5 w-4.5 text-zinc-800 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-bold text-zinc-800 block">Sincronización de Contabilidad de Cierre:</span>
          <span>
            Haga clic en la etiqueta "CERRADO" o "ABIERTO" de cada fila para bloquear el saldo. Los registros cerrados 
            están protegidos contra eliminaciones accidentales de otros usuarios de la red del negocio, asegurando 
            un balance consolidado.
          </span>
        </div>
      </div>

      {/* Add Log Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl border border-[#E9E9E4] w-full max-w-md shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-6 py-4 border-b border-[#F2F2EC] flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-[#1C1C1A]">Añadir Registro Manual</h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="p-1 text-zinc-400 hover:text-zinc-600 rounded-md hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Type Switcher */}
              <div>
                <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                  Tipo de Operación
                </label>
                <div className="grid grid-cols-2 gap-2 bg-[#F5F5F3] p-1 rounded-lg border border-[#E4E4E0]">
                  <button
                    type="button"
                    onClick={() => setFormType("income")}
                    className={`py-2 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-colors ${
                      formType === "income" 
                        ? "bg-white text-emerald-800 shadow-xs" 
                        : "text-zinc-500 hover:text-[#1c1c1a]"
                    }`}
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    INGRESOS
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormType("expense")}
                    className={`py-2 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-colors ${
                      formType === "expense" 
                        ? "bg-white text-rose-800 shadow-xs" 
                        : "text-zinc-500 hover:text-[#1c1c1a]"
                    }`}
                  >
                    <MinusCircle className="h-3.5 w-3.5" />
                    EGRESOS
                  </button>
                </div>
              </div>

              {/* Date & Amount */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                    Fecha
                  </label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                    Monto (Bs.)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800 font-mono-custom"
                  />
                </div>
              </div>

              {/* Concept */}
              <div>
                <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                  Concepto o Detalle
                </label>
                <input
                  type="text"
                  required
                  value={formConcept}
                  onChange={(e) => setFormConcept(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800"
                  placeholder="Ej. Venta de calzado deportivo"
                />
              </div>

              {/* Category selector */}
              <div>
                <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                  Categoría
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800"
                >
                  {(formType === "income" ? incomeCategories : expenseCategories).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* Footer Actions */}
              <div className="pt-4 border-t border-[#F2F2EC] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium bg-white text-zinc-600 border border-zinc-200 hover:bg-[#FAF9F5] rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-display font-medium bg-[#2C2C2A] text-white hover:bg-[#40403C] rounded-lg"
                >
                  Guardar Traspaso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Log Modal */}
      {editingLog && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl border border-[#E9E9E4] w-full max-w-md shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-6 py-4 border-b border-[#F2F2EC] flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-[#1C1C1A]">Editar Registro</h3>
              <button 
                onClick={() => setEditingLog(null)}
                className="p-1 text-zinc-400 hover:text-zinc-600 rounded-md hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              {/* Type Switcher */}
              <div>
                <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                  Tipo de Operación
                </label>
                <div className="grid grid-cols-2 gap-2 bg-[#F5F5F3] p-1 rounded-lg border border-[#E4E4E0]">
                  <button
                    type="button"
                    onClick={() => setEditType("income")}
                    className={`py-2 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-colors ${
                      editType === "income" 
                        ? "bg-white text-emerald-800 shadow-xs" 
                        : "text-zinc-500 hover:text-[#1c1c1a]"
                    }`}
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    INGRESOS
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditType("expense")}
                    className={`py-2 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-colors ${
                      editType === "expense" 
                        ? "bg-white text-rose-800 shadow-xs" 
                        : "text-zinc-500 hover:text-[#1c1c1a]"
                    }`}
                  >
                    <MinusCircle className="h-3.5 w-3.5" />
                    EGRESOS
                  </button>
                </div>
              </div>

              {/* Date & Amount */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                    Fecha
                  </label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                    Monto (Bs.)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800 font-mono-custom font-medium"
                  />
                </div>
              </div>

              {/* Concept */}
              <div>
                <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                  Concepto o Detalle
                </label>
                <input
                  type="text"
                  required
                  value={editConcept}
                  onChange={(e) => setEditConcept(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800"
                  placeholder="Ej. Venta de calzado deportivo"
                />
              </div>

              {/* Category selector */}
              <div>
                <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                  Categoría
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800"
                >
                  {(editType === "income" ? incomeCategories : expenseCategories).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* Footer Actions */}
              <div className="pt-4 border-t border-[#F2F2EC] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingLog(null)}
                  className="px-4 py-2 text-xs font-medium bg-white text-zinc-600 border border-zinc-200 hover:bg-[#FAF9F5] rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-display font-medium bg-[#2C2C2A] text-white hover:bg-[#40403C] rounded-lg"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
