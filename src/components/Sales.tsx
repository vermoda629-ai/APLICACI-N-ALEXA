import React, { useState, useMemo } from "react";
import { Sale, Product } from "../types";
import { 
  Plus, 
  Trash2, 
  MessageCircle, 
  FileCheck2, 
  FileSpreadsheet, 
  Printer, 
  X,
  Search,
  MapPin,
  Truck,
  RotateCcw,
  Pencil,
  Check
} from "lucide-react";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";

interface SalesProps {
  sales: Sale[];
  products: Product[];
  onAddSale: (sale: Omit<Sale, "ownerId" | "createdAt">) => Promise<void>;
  onDeleteSale: (id: string) => Promise<void>;
}

export default function Sales({ sales, products, onAddSale, onDeleteSale }: SalesProps) {
  // Filters & State
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSaleId, setEditingSaleId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<"all" | "Compra" | "Reserva">("all");

  // Form Fields State
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [formStatus, setFormStatus] = useState<"Compra" | "Reserva">("Compra");
  const [formProductCode, setFormProductCode] = useState("");
  const [formSize, setFormSize] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formClientName, setFormClientName] = useState("");
  const [formWhatsapp, setFormWhatsapp] = useState("");
  const [formCity, setFormCity] = useState("LPZ");
  const [formLogistics, setFormLogistics] = useState("TIENDA FÍSICA");

  const [showSuggestionsList, setShowSuggestionsList] = useState(false);

  const logisticsOptions = [
    "TIENDA FÍSICA",
    "ENVÍO A DOMICILIO",
    "ENTREGA",
    "ENVÍO INTERDEPARTAMENTAL"
  ];

  // Available product SKU options from inventory to feed the autocomplete
  const activeProducts = useMemo(() => {
    return products || [];
  }, [products]);

  const filteredSuggestions = useMemo(() => {
    if (!formProductCode) return [];
    const query = formProductCode.toUpperCase();
    return activeProducts.filter(p => 
      p.code.toUpperCase().includes(query) || 
      p.name.toUpperCase().includes(query)
    ).slice(0, 6);
  }, [formProductCode, activeProducts]);

  const matchedProduct = useMemo(() => {
    if (!formProductCode) return null;
    return activeProducts.find(p => p.code.toUpperCase() === formProductCode.toUpperCase());
  }, [formProductCode, activeProducts]);

  const reservedSizesOfThisProduct = useMemo(() => {
    return sales
      .filter(s => s.productCode.toUpperCase() === formProductCode.toUpperCase() && s.status === "Reserva" && s.id !== editingSaleId)
      .map(s => s.selectedSize);
  }, [formProductCode, sales, editingSaleId]);

  // When a code is selected, sync up default values
  const handleProductCodeChange = (code: string) => {
    setFormProductCode(code);
    const prod = activeProducts.find(p => p.code === code);
    if (prod) {
      if (prod.sizes && prod.sizes.length > 0) {
        setFormSize(prod.sizes[0]);
      } else {
        setFormSize("");
      }
    }
  };

  const handleOpenAdd = () => {
    setEditingSaleId(null);
    setFormDate(new Date().toISOString().split("T")[0]);
    setFormStatus("Compra");
    setFormProductCode("");
    setFormSize("");
    setFormPrice("");
    setFormClientName("");
    setFormWhatsapp("");
    setFormCity("LPZ");
    setFormLogistics("TIENDA FÍSICA");
    setShowAddModal(true);
  };

  const handleOpenEdit = (sale: Sale) => {
    setEditingSaleId(sale.id);
    setFormDate(sale.date);
    setFormStatus(sale.status);
    setFormProductCode(sale.productCode);
    setFormSize(sale.selectedSize);
    setFormPrice(String(sale.price));
    setFormClientName(sale.clientName);
    setFormWhatsapp(sale.whatsapp || "");
    setFormCity(sale.city || "LPZ");
    setFormLogistics(sale.logistics);
    setShowAddModal(true);
  };

  // Filter Sales list
  const filteredSales = useMemo(() => {
    return sales
      .filter(sale => {
        const matchesStatus = selectedStatus === "all" || sale.status === selectedStatus;
        const matchesQuery = 
          sale.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          sale.productCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
          sale.city.toLowerCase().includes(searchQuery.toLowerCase());

        return matchesStatus && matchesQuery;
      })
      .sort((a, b) => b.date.localeCompare(a.date)); // Newest first
  }, [sales, selectedStatus, searchQuery]);

  // Submit sale handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formProductCode.trim() || !formClientName.trim() || !formPrice.trim()) {
      alert("Por favor rellene los campos obligatorios (Producto, Cliente y Precio).");
      return;
    }

    const priceVal = parseFloat(formPrice);
    if (isNaN(priceVal) || priceVal < 0) {
      alert("Por favor introduzca un precio válido.");
      return;
    }

    try {
      const newSale = {
        id: editingSaleId || `sale_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        date: formDate,
        status: formStatus,
        productCode: formProductCode.toUpperCase(),
        selectedSize: formSize,
        price: priceVal,
        clientName: formClientName.trim(),
        whatsapp: formWhatsapp.trim(),
        city: formCity,
        logistics: formLogistics
      };

      await onAddSale(newSale);
      setEditingSaleId(null);
      setShowAddModal(false);
    } catch (e) {
      console.error(e);
    }
  };

  // Export sales list to excel
  const exportToExcel = () => {
    if (filteredSales.length === 0) {
      alert("No hay registros de ventas para exportar.");
      return;
    }

    const excelRows = filteredSales.map(s => ({
      "FECHA": s.date,
      "TIPO DE ORDEN": s.status.toUpperCase(),
      "PRODUCTO SKU": s.productCode,
      "TALLA": s.selectedSize,
      "MONTO PAGADO (Bs.)": s.price,
      "CLIENTE": s.clientName,
      "N° WHATSAPP": s.whatsapp,
      "CIUDAD DESTINO": s.city,
      "EMPRESA DE TRANSPORTE": s.logistics
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Ventas_Sharui");

    worksheet["!cols"] = [
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 10 },
      { wch: 18 },
      { wch: 25 },
      { wch: 18 },
      { wch: 20 },
      { wch: 25 }
    ];

    XLSX.writeFile(workbook, `Planilla_Ventas_SHARUI_${Date.now()}.xlsx`);
  };

  // Generate minimalist PDF Invoice receipt
  const printReceipt = (sale: Sale) => {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: [100, 150] // receipt paper size format
    });

    const matchedProd = products.find(p => p.code === sale.productCode);

    // Styling & Drawing Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("RECIBO DE VENTA", 50, 15, { align: "center" });
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("SHARUI SRL - REGISTRO DE VENTAS", 50, 20, { align: "center" });
    doc.line(10, 23, 90, 23);

    // Metadata details
    doc.setFontSize(7.5);
    doc.text(`Transacción: SHA-${sale.id.slice(-6).toUpperCase()}`, 10, 30);
    doc.text(`Fecha: ${sale.date}`, 10, 35);
    doc.text(`Estado: ${sale.status.toUpperCase()}`, 10, 40);

    // Client Info Box
    doc.setFont("helvetica", "bold");
    doc.text("DATOS DEL CLIENTE:", 10, 48);
    doc.setFont("helvetica", "normal");
    doc.text(`Señor(a): ${sale.clientName}`, 10, 53);
    doc.text(`Destino: ${sale.city || "Recojo Tienda"}`, 10, 58);
    doc.text(`WhatsApp: ${sale.whatsapp || "No asignado"}`, 10, 63);

    doc.line(10, 67, 90, 67);

    // Product particulars Table
    doc.setFont("helvetica", "bold");
    doc.text("PRODUCTO / SKU", 10, 74);
    doc.text("M.PAGADO", 90, 74, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.text(`${matchedProd ? matchedProd.name : "Detalle de prenda"} (${sale.productCode})`, 10, 81);
    doc.text(`Talla: ${sale.selectedSize || "Única"}  |  Enviado por: ${sale.logistics}`, 10, 86);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(`Bs. ${sale.price.toFixed(2)}`, 90, 84, { align: "right" });

    doc.line(10, 92, 90, 92);

    // Final total sum indicators
    doc.text("TOTAL PAGADO", 10, 102);
    doc.text(`Bs. ${sale.price.toFixed(2)}`, 90, 102, { align: "right" });

    // Footer lines
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text("Gracias por su preferencia.", 50, 120, { align: "center" });
    doc.text("SHARUI - Gestión Inteligente", 50, 124, { align: "center" });

    doc.save(`Recibo_SHA_${sale.id.slice(-6).toUpperCase()}.pdf`);
  };

  // Dynamic WhatsApp preformed content sender
  const handleOpenWhatsapp = (sale: Sale) => {
    let cleanPhone = sale.whatsapp.replace(/\D/g, ""); // clear non-numeric symbols
    if (cleanPhone.length > 0 && !cleanPhone.startsWith("591")) {
      // default prepending Bolivian code if none exists
      if (cleanPhone.length === 8) {
        cleanPhone = "591" + cleanPhone;
      }
    }

    const textTemplate = 
      sale.status === "Compra"
        ? `Hola ${sale.clientName}! Te saludamos de SHARUI. Confirmamos el despacho de tu pedido: SKU ${sale.productCode} (Talla: ${sale.selectedSize}) por la agencia ${sale.logistics}. El monto total es de Bs. ${sale.price}. ¡Muchas gracias por elegirnos!`
        : `Hola ${sale.clientName}! Te saludamos de SHARUI. Registramos tu RESERVA del modelo: SKU ${sale.productCode} (Talla: ${sale.selectedSize}) para enviar a ${sale.city} vía ${sale.logistics}. Quedamos atentos para coordinar la entrega.`;

    const encodedText = encodeURIComponent(textTemplate);
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodedText}`;
    window.open(whatsappUrl, "_blank");
  };

  return (
    <div className="space-y-6">
      {/* Top Filter and Search Control */}
      <div className="p-4 rounded-xl border border-[#E9E9E4] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          {/* Quick Search */}
          <div className="relative flex-1 max-w-sm">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#71716D]">
              <Search className="h-4.5 w-4.5" />
            </span>
            <input
              type="text"
              placeholder="Buscar por cliente, SKU o destino..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800 transition-colors"
            />
          </div>

          {/* Status buttons */}
          <div className="flex p-0.5 bg-[#F5F5F3] border border-[#E4E4E0] rounded-lg text-xs">
            <button
              onClick={() => setSelectedStatus("all")}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                selectedStatus === "all" ? "bg-white text-zinc-950 font-semibold shadow-xs" : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setSelectedStatus("Compra")}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                selectedStatus === "Compra" ? "bg-white text-emerald-800 font-semibold shadow-xs" : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Compra Directa
            </button>
            <button
              onClick={() => setSelectedStatus("Reserva")}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                selectedStatus === "Reserva" ? "bg-white text-amber-800 font-semibold shadow-xs" : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Reservas
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Excel Export */}
          <button
            onClick={exportToExcel}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#F2F2EC] text-[#5C5C59] border border-[#E5E5DE] hover:bg-zinc-200 transition-all"
            title="Exportar planilla de ventas activa a Excel"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Descargar Libro
          </button>

          <button
            id="open-add-sale-btn"
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2 font-display font-medium text-xs rounded-lg bg-[#2C2C2A] text-white hover:bg-[#40403C] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Venta Física o Reserva
          </button>
        </div>
      </div>

      {/* Sales Logs Ledger list */}
      <div className="bg-white border border-zinc-250 rounded-xl overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-105/90">
                <th className="p-4 text-zinc-900 text-xs font-bold font-display uppercase tracking-wider">Fecha</th>
                <th className="p-4 text-zinc-900 text-xs font-bold font-display uppercase tracking-wider">Estado</th>
                <th className="p-4 text-zinc-900 text-xs font-bold font-display uppercase tracking-wider">Producto SKU</th>
                <th className="p-4 text-zinc-900 text-xs font-bold font-display uppercase tracking-wider text-center">Talla</th>
                <th className="p-4 text-zinc-900 text-xs font-bold font-display uppercase tracking-wider text-right">Precio</th>
                <th className="p-4 text-zinc-900 text-xs font-bold font-display uppercase tracking-wider">Cliente</th>
                <th className="p-4 text-zinc-900 text-xs font-bold font-display uppercase tracking-wider">Despacho</th>
                <th className="p-4 text-zinc-900 text-xs font-bold font-display uppercase tracking-wider text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-xs text-zinc-500 font-semibold">
                    No se registran actividades o pedidos bajo este criterio de búsqueda.
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => {
                  const matchedProd = products.find(p => p.code === sale.productCode);
                  const isBooking = sale.status === "Reserva";
 
                  return (
                    <tr key={sale.id} className="hover:bg-zinc-100/50 transition-colors">
                      {/* Date */}
                      <td className="p-4 text-xs font-mono-custom text-zinc-900 font-medium">
                        {sale.date}
                      </td>
 
                      {/* Status badge */}
                      <td className="p-4 text-xs">
                        <span className={`text-[10px] px-2.5 py-0.5 rounded-full inline-block border font-bold ${
                          isBooking 
                            ? "bg-amber-100/90 text-amber-950 border-amber-300" 
                            : "bg-emerald-100/90 text-emerald-950 border-emerald-300"
                        }`}>
                          {sale.status.toUpperCase()}
                        </span>
                      </td>

                      {/* Product details */}
                      <td className="p-4 text-xs">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-zinc-800">{matchedProd ? matchedProd.name : "Producto Eliminado"}</p>
                          <p className="text-[10px] font-mono-custom text-zinc-400">{sale.productCode}</p>
                        </div>
                      </td>

                      {/* Size chosen */}
                      <td className="p-4 text-xs text-center font-mono-custom text-zinc-600">
                        {sale.selectedSize || "N/A"}
                      </td>

                      {/* Price */}
                      <td className="p-4 text-xs font-mono-custom text-right font-bold text-zinc-800">
                        Bs. {sale.price.toFixed(2)}
                      </td>

                      {/* Client */}
                      <td className="p-4 text-xs text-zinc-800">
                        <div className="space-y-0.5">
                          <p className="font-semibold">{sale.clientName}</p>
                          <p className="text-[10px] font-mono-custom text-zinc-400">{sale.whatsapp || "Sin número registrado"}</p>
                        </div>
                      </td>

                      {/* Despacho (City & logistics) */}
                      <td className="p-4 text-xs text-[#5C5C59]">
                        <div className="flex items-center gap-1.5 mb-0.5 font-medium text-zinc-700">
                          <MapPin className="h-3.5 w-3.5 text-[#8F8F89] shrink-0" />
                          <span>{sale.city || "Recojo Tienda"}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                          <Truck className="h-3.5 w-3.5 text-[#8F8F89] shrink-0" />
                          <span>{sale.logistics}</span>
                        </div>
                      </td>

                      {/* Utilities controls (Whatsapp links & PDF receipts print) */}
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {isBooking && (
                            <button
                              onClick={async () => {
                                if (confirm(`¿Confirmar venta definitiva de la reserva para ${sale.clientName}?`)) {
                                  await onAddSale({ ...sale, status: "Compra" });
                                }
                              }}
                              className="p-1.5 rounded-lg bg-[#2C2C2A] text-white hover:bg-emerald-700 transition-all shrink-0"
                              title="Confirmar Venta (Pasar Reserva a Compra)"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          )}

                          <button
                            onClick={() => handleOpenWhatsapp(sale)}
                            className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 transition-all shrink-0"
                            title="Enviar Confirmación de Envío por WhatsApp"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </button>
                          
                          <button
                            onClick={() => printReceipt(sale)}
                            className="p-1.5 rounded-lg bg-zinc-100 text-zinc-700 hover:bg-zinc-200 transition-all shrink-0"
                            title="RECIBO DE VENTA"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>

                          <button
                            onClick={() => handleOpenEdit(sale)}
                            className="p-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 transition-all shrink-0"
                            title="Editar datos de compra o reserva"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>

                          <button
                            onClick={() => {
                              if (confirm(`¿Eliminar definitivamente el registro de venta para ${sale.clientName}?`)) {
                                onDeleteSale(sale.id);
                              }
                            }}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-all shrink-0"
                            title="Eliminar venta"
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

      {/* Add Sale / Reserve Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl border border-[#E9E9E4] w-full max-w-lg shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-6 py-4 border-b border-[#F2F2EC] flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-[#1C1C1A]">
                {editingSaleId ? "EDITAR REGISTRO" : "NUEVO REGISTRO"}
              </h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="text-zinc-400 hover:text-zinc-600 transition-colors"
                type="button"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="divide-y divide-[#F2F2EC]">
              <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
                <div className="grid grid-cols-2 gap-4">
                  {/* Status Toggle */}
                  <div>
                    <label className="block text-xs font-semibold text-[#5C5C59] mb-1.5 uppercase font-mono-custom tracking-wider">
                      Estado de Venta
                    </label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as "Compra" | "Reserva")}
                      className="w-full px-3 py-2 bg-white border border-[#E4E4E0] rounded-lg text-xs focus:border-[#2C2C2A] outline-none"
                    >
                      <option value="Compra">Compra (Entregado / Cancelado)</option>
                      <option value="Reserva">Reserva (Pendiente de Entrega)</option>
                    </select>
                  </div>

                  {/* Transac Date */}
                  <div>
                    <label className="block text-xs font-semibold text-[#5C5C59] mb-1.5 uppercase font-mono-custom tracking-wider">
                      Fecha
                    </label>
                    <input
                      type="date"
                      required
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg text-xs focus:border-[#2C2C2A] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Product Code catalog selection */}
                  <div className="relative">
                    <label className="block text-xs font-semibold text-[#5C5C59] mb-1.5 uppercase font-mono-custom tracking-wider">
                      Producto Catálogo [MANDATORIO]
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Escriba o busque SKU..."
                      value={formProductCode}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setFormProductCode(val);
                        setShowSuggestionsList(true);
                        
                        // Sync sizing if exact match
                        const exactMatch = activeProducts.find(p => p.code.toUpperCase() === val);
                        if (exactMatch) {
                          if (exactMatch.sizes && exactMatch.sizes.length > 0) {
                            setFormSize(exactMatch.sizes[0]);
                          } else {
                            setFormSize("");
                          }
                        } else {
                          setFormSize("");
                        }
                      }}
                      onFocus={() => setShowSuggestionsList(true)}
                      onBlur={() => {
                        // Small delay to allow clicking suggestions
                        setTimeout(() => setShowSuggestionsList(false), 200);
                      }}
                      className="w-full px-3 py-2 bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg text-xs font-mono-custom font-bold uppercase focus:border-zinc-800 focus:ring-1 focus:ring-zinc-800 outline-none transition-all text-[#1C1C1A]"
                    />

                    {/* Suggestions list popup */}
                    {showSuggestionsList && filteredSuggestions.length > 0 && (
                      <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-[#E9E9E4] rounded-lg shadow-xl max-h-48 overflow-y-auto divide-y divide-[#F2F2EC] overflow-x-hidden">
                        {filteredSuggestions.map((p) => {
                          const isExact = p.code.toUpperCase() === formProductCode.toUpperCase();
                          return (
                            <div
                              key={p.id}
                              onMouseDown={() => {
                                handleProductCodeChange(p.code);
                                setShowSuggestionsList(false);
                              }}
                              className={`px-3 py-2 text-left cursor-pointer transition-colors flex items-center justify-between hover:bg-[#FAF9F5] ${
                                isExact ? "bg-zinc-100 font-semibold text-black" : "text-zinc-700"
                              }`}
                            >
                              <div className="min-w-0 pr-2">
                                <span className="font-mono-custom font-bold text-zinc-900 block text-[10px] leading-tight">[{p.code}]</span>
                                <span className="text-zinc-600 font-sans text-[11px] block truncate">{p.name}</span>
                              </div>
                              {p.image && (
                                <img 
                                  src={p.image} 
                                  alt={p.name} 
                                  referrerPolicy="no-referrer"
                                  className="h-8 w-8 object-cover rounded border border-zinc-250 shrink-0" 
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Choose pre-filled product sizes */}
                  <div>
                    <label className="block text-xs font-semibold text-[#5C5C59] mb-1.5 uppercase font-mono-custom tracking-wider">
                      Talla Seleccionada
                    </label>
                    {matchedProduct && matchedProduct.sizes && matchedProduct.sizes.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 p-2 bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg max-h-24 overflow-y-auto">
                        {matchedProduct.sizes.map((sz, idx) => {
                          const isReserved = reservedSizesOfThisProduct.includes(sz);
                           const isSelected = formSize === sz;
                          return (
                            <button
                              key={`${sz}-${idx}`}
                              type="button"
                              disabled={isReserved}
                              onClick={() => setFormSize(sz)}
                              className={`text-[10px] font-mono-custom px-2 py-1 rounded transition-all border shrink-0 flex items-center gap-1 ${
                                isSelected
                                  ? "bg-[#2C2C2A] text-white border-[#2C2C2A] font-bold"
                                  : isReserved
                                    ? "bg-zinc-100 text-zinc-400 border-zinc-200 cursor-not-allowed line-through"
                                    : "bg-white text-zinc-700 border-zinc-200 hover:bg-[#FAF9F5]"
                              }`}
                              title={isReserved ? `La talla ${sz} está RESERVADA` : `Elegir talla ${sz}`}
                            >
                              {sz}
                              {isReserved && <span className="text-[8px] font-bold text-rose-500">(Res.)</span>}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <input
                        type="text"
                        placeholder="Escriba talla"
                        value={formSize}
                        onChange={(e) => setFormSize(e.target.value)}
                        className="w-full px-3 py-2 bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg text-xs focus:border-[#2C2C2A] outline-none"
                      />
                    )}
                  </div>
                </div>

                {/* Dynamically display a big gorgeous matched product card here if SKU matches exactly */}
                {matchedProduct && (
                  <div className="p-4 rounded-xl border border-dashed border-[#8C8C85]/30 bg-amber-950/[0.03] text-zinc-900 flex flex-col sm:flex-row gap-4 items-center sm:items-start animate-in fade-in slide-in-from-top-2 duration-205">
                    {matchedProduct.image ? (
                      <div className="w-28 h-28 relative shrink-0 overflow-hidden rounded-lg border border-black/10 bg-white shadow-md">
                        <img 
                          src={matchedProduct.image} 
                          alt={matchedProduct.name} 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
                        />
                      </div>
                    ) : (
                      <div className="w-28 h-28 shrink-0 bg-zinc-100 rounded-lg flex items-center justify-center border border-zinc-200 text-zinc-400 text-xs">
                        Sin imagen
                      </div>
                    )}
                    <div className="flex-1 text-center sm:text-left space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start">
                        <span className="px-2 py-0.5 text-[9px] font-mono-custom bg-[#1C1C1A] text-white rounded uppercase tracking-wider font-extrabold shadow-sm">
                          {matchedProduct.code}
                        </span>
                        <span className="px-2 py-0.5 text-[9px] font-semibold bg-blue-950/10 text-blue-900 rounded-md border border-blue-950/20">
                          {matchedProduct.category || "Categoría General"}
                        </span>
                      </div>
                      <h4 className="font-display font-bold text-xs text-[#1C1C1A] mt-1 leading-snug line-clamp-2">
                        {matchedProduct.name}
                      </h4>
                      {matchedProduct.description && (
                        <p className="text-[10px] text-zinc-500 leading-relaxed italic line-clamp-2">
                          "{matchedProduct.description}"
                        </p>
                      )}
                      
                      <div className="pt-1 flex items-center gap-1 text-[10px] text-[#5C5C59] justify-center sm:justify-start">
                        <span className="font-mono-custom font-semibold">Tallas registradas:</span>
                        <span className="font-mono-custom font-bold text-zinc-800">
                          {matchedProduct.sizes && matchedProduct.sizes.length > 0 ? matchedProduct.sizes.join(", ") : "Única"}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  {/* Price charged */}
                  <div>
                    <label className="block text-xs font-semibold text-[#5C5C59] mb-1.5 uppercase font-mono-custom tracking-wider">
                      Precio cobrado (Bs.) [MANDATORIO]
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg text-xs focus:border-[#2C2C2A] outline-none font-mono-custom"
                    />
                  </div>

                  {/* Logistics carrier */}
                  <div>
                    <label className="block text-xs font-semibold text-[#5C5C59] mb-1.5 uppercase font-mono-custom tracking-wider">
                      Modo Envío o Courier
                    </label>
                    <select
                      value={formLogistics}
                      onChange={(e) => setFormLogistics(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg text-xs focus:border-[#2C2C2A] outline-none"
                    >
                      {logisticsOptions.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Client and Destination particulars */}
                <div className="p-4 bg-zinc-50 border border-dashed border-zinc-200 rounded-lg space-y-4">
                  <h4 className="text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] leading-none">Datos de Despacho Cliente</h4>
                  
                  <div>
                    <label className="block text-[10px] font-semibold text-[#5C5C59] mb-1">
                      Nombre Completo Cliente [MANDATORIO]
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Ariana Flores Valdivia"
                      value={formClientName}
                      onChange={(e) => setFormClientName(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-[#E4E4E0] rounded-md text-xs focus:border-[#2C2C2A] outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-semibold text-[#5C5C59] mb-1">
                        N° WhatsApp / Celular
                      </label>
                      <input
                        type="text"
                        placeholder="Solo números"
                        value={formWhatsapp}
                        onChange={(e) => setFormWhatsapp(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-[#E4E4E0] rounded-md text-xs focus:border-[#2C2C2A] outline-none font-mono-custom"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#5C5C59] mb-1">
                        Ciudad Destino
                      </label>
                      <select
                        value={formCity}
                        onChange={(e) => setFormCity(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-[#E4E4E0] rounded-md text-xs focus:border-[#2C2C2A] outline-none font-medium text-zinc-800"
                      >
                        {["LPZ", "SCZ", "CBBA", "POT", "SUC", "TAR", "ORU", "PAN", "BEN"].map((city) => (
                          <option key={city} value={city}>{city}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Submit footer */}
              <div className="p-5 bg-[#FAF9F5] border-t border-[#F2F2EC] flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  {matchedProduct && matchedProduct.image && (
                    <div className="flex items-center gap-2">
                      <img 
                        src={matchedProduct.image} 
                        alt={matchedProduct.name} 
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 object-cover rounded border border-[#E4E4E0] shadow-xs shrink-0" 
                      />
                      <div className="text-[9px] leading-tight text-left">
                        <p className="font-bold text-[#1C1C1A] truncate max-w-[120px]">{matchedProduct.name}</p>
                        <p className="font-mono-custom text-zinc-400">{matchedProduct.code}</p>
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 text-xs font-semibold bg-white text-zinc-600 border border-zinc-200 hover:bg-[#FAF9F5] rounded-lg"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-display font-medium bg-[#2C2C2A] text-white hover:bg-[#40403C] rounded-lg"
                  >
                    {editingSaleId ? "Actualizar Registro" : "Completar Registro"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
