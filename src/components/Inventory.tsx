import React, { useState, useMemo, useRef } from "react";
import { Product } from "../types";
import { 
  Plus, 
  Search, 
  SlidersHorizontal, 
  Trash2, 
  Edit3, 
  Download, 
  FileSpreadsheet, 
  FileText, 
  Sparkles, 
  Image as ImageIcon,
  Check,
  X,
  RefreshCw,
  FolderMinus
} from "lucide-react";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";

interface InventoryProps {
  products: Product[];
  onSaveProduct: (p: Omit<Product, "ownerId" | "createdAt">) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onBulkSeed: (count: number) => Promise<void>;
}

export default function Inventory({ products, onSaveProduct, onDeleteProduct, onBulkSeed }: InventoryProps) {
  // Filters & State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Form Fields State
  const [formCode, setFormCode] = useState("");
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("NIKE");
  const [formDescription, setFormDescription] = useState("");
  const [formImage, setFormImage] = useState("");
  const [formSizes, setFormSizes] = useState<string[]>([]);
  const [newSizeInput, setNewSizeInput] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Available Category Options
  const categories = [
    "NIKE", "ADIDAS", "PUMA", "DC", "VANS", "ALEXANDER MCQUEEN", 
    "NEW BALANCE", "LACOSTE", "KNUP", "I-RUN", "BUSS", "MATT MILL", 
    "SHARQ", "SKETCHERS", "FILA", "OTROS"
  ];

  // Filter products list
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.code.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = selectedCategory === "all" || p.category === selectedCategory;
      
      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, selectedCategory]);

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setFormCode(""); // Empty sku default - requested
    setFormName("");
    setFormCategory("NIKE");
    setFormDescription("");
    setFormImage("");
    setFormSizes([]);
    setNewSizeInput("");
    setShowAddModal(true);
  };

  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setFormCode(p.code);
    setFormName(p.name);
    setFormCategory(p.category);
    setFormDescription(p.description || "");
    setFormImage(p.image || "");
    setFormSizes(p.sizes || []);
    setNewSizeInput("");
    setShowAddModal(true);
  };

  const handleAddSize = (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const clean = newSizeInput.trim().toUpperCase();
    if (!clean) return;
    if (formSizes.length >= 15) {
      alert("Se ha alcanzado el límite de 15 tallas por producto.");
      return;
    }
    setFormSizes([...formSizes, clean]);
    setNewSizeInput("");
  };

  // Safe file reader image payload generator (converts file to Base64)
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("La imagen es demasiado pesada para sincronizarse. Utilice una imagen de menos de 2 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setFormImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const toggleSize = (size: string) => {
    if (formSizes.includes(size)) {
      setFormSizes(formSizes.filter(s => s !== size));
    } else {
      setFormSizes([...formSizes, size]);
    }
  };

  // Submit Product Add/Edit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCode.trim() || !formName.trim()) {
      alert("Por favor rellene los campos obligatorios (Código de barras/SKU y Nombre).");
      return;
    }

    try {
      const itemData = {
        id: editingProduct ? editingProduct.id : `prod_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        code: formCode.trim().toUpperCase(),
        name: formName.trim(),
        category: formCategory,
        description: formDescription.trim(),
        image: formImage || "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=200", // elegant fallback placeholder
        sizes: formSizes
      };
      
      await onSaveProduct(itemData);
      setShowAddModal(false);
    } catch (err) {
      console.error(err);
    }
  };

  // Export Inventory Excel
  const exportToExcel = () => {
    if (products.length === 0) {
      alert("No hay productos cargados en el inventario para exportar.");
      return;
    }

    const displayData = filteredProducts.map(p => ({
      "CÓDIGO SKU": p.code,
      "CATEGORÍA": p.category,
      "NOMBRE": p.name,
      "TALLAS DISPONIBLES": p.sizes.join(", "),
      "DESCRIPCIÓN": p.description,
    }));

    const worksheet = XLSX.utils.json_to_sheet(displayData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Inventario_Sharui");
    
    // Auto-fit column widths
    const columnWidths = [
      { wch: 15 },
      { wch: 15 },
      { wch: 25 },
      { wch: 20 },
      { wch: 35 },
    ];
    worksheet["!cols"] = columnWidths;

    XLSX.writeFile(workbook, `Reporte_Inventario_SHARUI.xlsx`);
  };

  // Export Catalog PDF
  const exportToPDF = () => {
    if (filteredProducts.length === 0) {
      alert("No hay productos filtrados para generar el catálogo.");
      return;
    }

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    // Styled Headings
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("SHARUI - CATÁLOGO DE PRODUCTOS", 15, 20);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`Generado: ${new Date().toLocaleDateString("es-BO")} | Total de existencias: ${filteredProducts.length}`, 15, 26);
    doc.setDrawColor(200, 200, 195);
    doc.line(15, 29, 195, 29);

    // Grid details
    // A4 height is 297mm. Top/bottom margin is 15mm. 
    // Each page can hold a maximum of 3 rows x 3 columns = 9 items.
    const yStart = 33;
    const xOffset = 15;
    const colWidth = 53;
    const rowHeight = 62;
    const gapX = 7.5;
    const gapY = 8;

    filteredProducts.forEach((p, idx) => {
      const pageIndex = idx % 9;
      const pageNumber = Math.floor(idx / 9);

      if (idx > 0 && pageIndex === 0) {
        doc.addPage();
        // Draw recurring brief header on top of next pages
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(28, 28, 26);
        doc.text("SHARUI - CATÁLOGO DE PRODUCTOS", 15, 12);
        doc.setDrawColor(220, 220, 215);
        doc.line(15, 15, 195, 15);
      }

      const curYStart = pageNumber > 0 ? 18 : yStart;
      const colIdx = pageIndex % 3;
      const rowIdx = Math.floor(pageIndex / 3);

      const x = xOffset + colIdx * (colWidth + gapX);
      const y = curYStart + rowIdx * (rowHeight + gapY);

      // Draw elegant outer border card
      doc.setDrawColor(225, 225, 220);
      doc.rect(x, y, colWidth, rowHeight);

      // Render product image
      if (p.image && p.image.startsWith("data:image")) {
        try {
          doc.addImage(p.image, "JPEG", x + 1.5, y + 1.5, colWidth - 3, 36);
        } catch (err) {
          // Fallback box on failure
          doc.setFillColor(243, 241, 237);
          doc.rect(x + 1.5, y + 1.5, colWidth - 3, 36, "F");
          doc.setFont("helvetica", "normal");
          doc.setFontSize(7.5);
          doc.setTextColor(150, 150, 145);
          doc.text("[FOTO PREVIEW]", x + colWidth / 2 - 12, y + 20);
        }
      } else {
        // Gray fallback block for external Unsplash mock assets is styled beautifully
        doc.setFillColor(243, 241, 237);
        doc.rect(x + 1.5, y + 1.5, colWidth - 3, 36, "F");
        
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(110, 110, 105);
        doc.text(p.category.toUpperCase(), x + 4, y + 14);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.5);
        doc.setTextColor(150, 150, 145);
        doc.text("[Imagen externa]", x + 4, y + 20);
      }

      // Draw Product Name
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(28, 28, 26);
      const truncatedName = p.name.length > 22 ? p.name.substring(0, 20) + "..." : p.name;
      doc.text(truncatedName, x + 3, y + 41.5);

      // Draw SKU
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(110, 110, 105);
      doc.text(`CÓD: ${p.code}`, x + 3, y + 46.5);

      // Draw sizes
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(40, 40, 36);
      const sizesStr = p.sizes && p.sizes.length > 0 ? p.sizes.join(", ") : "N/A";
      doc.text(`Tallas: ${sizesStr}`, x + 3, y + 52);
    });

    doc.save(`Catalogo_SHARUI_${Date.now()}.pdf`);
  };

  // Quick Seed Trigger
  const triggerBulkSeeding = async (count: number) => {
    setSeeding(true);
    try {
      await onBulkSeed(count);
    } catch (e) {
      console.error(e);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Header Bar */}
      <div className="p-4 rounded-xl border border-[#E9E9E4] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#71716D]">
              <Search className="h-4.5 w-4.5" />
            </span>
            <input
              type="text"
              placeholder="Buscar por código SKU o modelo..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800 transition-colors"
            />
          </div>
          
          <div className="flex items-center gap-1.5 font-display text-xs border border-[#E4E4E0] px-3 py-2 rounded-lg bg-[#FAF9F5] text-[#5C5C59]">
            <SlidersHorizontal className="h-4 w-4" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="all">Todas las Categorías</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {/* Export tools */}
          <div className="flex bg-[#F5F5F3] p-0.5 rounded-lg border border-[#E4E4E0]">
            <button
              onClick={exportToExcel}
              className="p-2 text-[#5C5C59] hover:text-[#1c1c1a] rounded-md hover:bg-white transition-all"
              title="Guardar Excel de Inventario"
            >
              <FileSpreadsheet className="h-4 w-4" />
            </button>
            <button
              onClick={exportToPDF}
              className="p-2 text-[#5C5C59] hover:text-[#1c1c1a] rounded-md hover:bg-white transition-all"
              title="Descargar Catálogo PDF"
            >
              <FileText className="h-4 w-4" />
            </button>
          </div>

          <button
            id="open-add-product-btn"
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2 font-display font-medium text-xs rounded-lg bg-[#2C2C2A] text-white hover:bg-[#40403C] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Añadir Modelo
          </button>
        </div>
      </div>

      {/* Catalog Grid View */}
      {filteredProducts.length === 0 ? (
        <div className="p-16 text-center border border-dashed border-[#E9E9E4] rounded-xl bg-white max-w-2xl mx-auto space-y-3">
          <FolderMinus className="h-10 w-10 text-zinc-400 mx-auto stroke-[1.2]" />
          <h4 className="text-sm font-semibold font-display text-[#1C1C1A]">Sin coincidencia en inventario</h4>
          <p className="text-xs text-[#71716D] max-w-sm mx-auto">
            El inventario se encuentra actualmente desocupado o los filtros aplicados no arrojaron resultados. Cree su primer producto o presione el botón de simulación para cargar existencias masivas.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredProducts.map((p) => (
            <div 
              key={p.id} 
              onClick={() => handleOpenEdit(p)}
              className="rounded-xl border border-zinc-250 bg-white overflow-hidden shadow-md hover:shadow-lg transition-all duration-300 group flex flex-col justify-between hover:scale-[1.01] cursor-pointer"
            >
              {/* Image box */}
              <div className="aspect-[4/3] bg-zinc-50 border-b border-zinc-200 relative overflow-hidden shrink-0">
                <img
                  src={p.image}
                  alt={p.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                />
                <span className="absolute top-2.5 left-2.5 text-[9px] font-mono-custom font-semibold uppercase tracking-wider bg-zinc-900 text-white px-2.5 py-0.5 rounded-full shadow-md">
                  {p.category}
                </span>

                {/* Card overlay actions: Visible on mobile, hidden and shown on hover on lg desktops */}
                <div className="absolute top-2.5 right-2.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity flex items-center gap-1.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEdit(p);
                    }}
                    className="p-1.5 rounded-lg bg-white/95 text-zinc-700 hover:text-black shrink-0 hover:bg-white shadow-xs"
                    title="Editar producto"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`¿Seguro que desea eliminar el producto "${p.name}"?`)) {
                        onDeleteProduct(p.id);
                      }
                    }}
                    className="p-1.5 rounded-lg bg-white/95 text-rose-600 hover:text-rose-700 shrink-0 hover:bg-white shadow-xs"
                    title="Eliminar producto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Text content details */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono-custom tracking-widest text-[#8F8F89] uppercase">SKU: {p.code}</span>
                  <h4 className="text-xs font-semibold text-[#1C1C1A] line-clamp-1">{p.name}</h4>
                  <p className="text-[11px] text-[#71716D] line-clamp-2 leading-relaxed">{p.description || "Sin descripción proporcionada."}</p>
                </div>

                {/* Size list tags */}
                <div className="pt-2 flex flex-wrap gap-1 items-center">
                  <span className="text-[9px] uppercase font-mono-custom text-[#8F8F89] mr-1">Tallas:</span>
                  {p.sizes && p.sizes.length > 0 ? (
                    p.sizes.map((s, idx) => (
                      <span key={`${s}-${idx}`} className="text-[9px] font-mono-custom px-1.5 py-0.2 border border-zinc-200 bg-zinc-50 rounded text-zinc-600">
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-[9px] text-[#A6A69F] font-light">N/A</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl border border-[#E9E9E4] w-full max-w-lg shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-6 py-4 border-b border-[#F2F2EC] flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-[#1C1C1A]">
                {editingProduct ? "Editar Modelo" : "Añadir Nuevo Modelo"}
              </h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="p-1 text-zinc-400 hover:text-zinc-600 rounded-md hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                    Código de Barra / SKU [MANDATORIO]
                  </label>
                  <input
                    type="text"
                    required
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800 uppercase"
                    placeholder="Código único o barras"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                    Categoría
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                  Nombre o modelo del producto [MANDATORIO]
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800"
                  placeholder="Ej. Polo Black Cotton Vintage"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                  Descripción
                </label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 text-xs bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800"
                  placeholder="Detalles sobre tejido, calce, procedencia..."
                />
              </div>

              {/* Dynamic tag-based sizes selector */}
              <div>
                <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5 flex items-center justify-between">
                  <span>Tallas registradas (Enter para agregar, máx 15)</span>
                  <span className="text-[10px] text-zinc-500 font-bold">{formSizes.length} / 15</span>
                </label>
                
                {/* Size input controls */}
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newSizeInput}
                    onChange={(e) => setNewSizeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        e.stopPropagation();
                        handleAddSize();
                      }
                    }}
                    placeholder="Escriba talla (ej. 38, M, XL) y presione Enter"
                    className="flex-1 px-3 py-2 text-xs bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-zinc-800 uppercase"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddSize()}
                    className="px-4 py-2 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors"
                  >
                    Agregar
                  </button>
                </div>

                {/* Render current tag list */}
                {formSizes.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 p-2 bg-[#FAF9F5] border border-[#E4E4E0] rounded-lg max-h-24 overflow-y-auto">
                    {formSizes.map((s, idx) => (
                      <span key={`${s}-${idx}`} className="inline-flex items-center gap-1.5 text-[10px] font-mono-custom bg-[#1C1C1A] text-white px-2.5 py-1 rounded-md shrink-0">
                        {s}
                        <button 
                          type="button" 
                          onClick={() => setFormSizes(formSizes.filter((_, i) => i !== idx))} 
                          className="text-zinc-400 hover:text-rose-400 transition-colors line-none font-bold"
                        >
                          &times;
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] text-zinc-400 font-mono-custom italic">Ninguna talla agregada todavía.</p>
                )}
              </div>

              {/* Image Picker with base64 conversion */}
              <div>
                <label className="block text-[10px] uppercase font-mono-custom tracking-widest text-[#8F8F89] mb-1.5">
                  Fotografía de producto (Formato Cuadrado)
                </label>
                <div className="flex items-center gap-3">
                  <div className="h-20 w-20 border border-[#E9E9E4] bg-zinc-50 rounded-lg overflow-hidden shrink-0 flex items-center justify-center shadow-sm aspect-square">
                    {formImage ? (
                      <img src={formImage} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-zinc-300" />
                    )}
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 text-xs bg-[#FAF9F5] border border-[#E4E4E0] hover:bg-[#F5F5F3] font-medium text-zinc-700 rounded-lg shrink-0"
                  >
                    Examinar archivo
                  </button>
                  {formImage && (
                    <button
                      type="button"
                      onClick={() => setFormImage("")}
                      className="px-2.5 py-2 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg"
                    >
                      Remover
                    </button>
                  )}
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>
                <p className="text-[9px] text-[#A6A69F] mt-1.5">Se admite cualquier formato PNG/JPG común. Se almacena directamente como payload base64 embebido.</p>
              </div>

              {/* Footer Actions */}
              <div className="pt-4 border-t border-[#F2F2EC] flex items-center justify-between">
                <div>
                  {editingProduct && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (confirm(`¿Está seguro de que desea eliminar definitivamente el producto "${editingProduct.name}" del catálogo? Esta acción no se puede deshacer.`)) {
                          await onDeleteProduct(editingProduct.id);
                          setShowAddModal(false);
                        }
                      }}
                      className="px-4 py-2 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar Modelo
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2.5">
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
                    {editingProduct ? "Actualizar SKU" : "Guardar Producto"}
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
