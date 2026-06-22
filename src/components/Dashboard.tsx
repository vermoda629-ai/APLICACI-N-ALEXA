import React, { useMemo } from "react";
import { Product, DailyLogEntry, Sale } from "../types";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Package, 
  ShoppingBag, 
  Layers, 
  Coins,
  ArrowUpRight,
  Calculator
} from "lucide-react";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  BarChart, 
  Bar, 
  Cell, 
  PieChart, 
  Pie 
} from "recharts";

interface DashboardProps {
  products: Product[];
  ledger: DailyLogEntry[];
  sales: Sale[];
}

export default function Dashboard({ products, ledger, sales }: DashboardProps) {
  // 1. Calculate financials from ledger
  const financials = useMemo(() => {
    let income = 0;
    let expense = 0;
    
    // Sum from explicit accounting logs
    ledger.forEach(entry => {
      if (entry.amount > 0) {
        income += entry.amount;
      } else {
        expense += Math.abs(entry.amount);
      }
    });

    const profit = income - expense;

    return {
      income,
      expense,
      profit
    };
  }, [ledger]);

  // 2. Compute category counts for products
  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach(p => {
      const cat = p.category || "Sin Categoría";
      counts[cat] = (counts[cat] || 0) + 1;
    });

    return Object.entries(counts).map(([name, value]) => ({
      name,
      value
    }));
  }, [products]);

  // 3. Compute chart trend of sales & expenses chronologically
  const cashFlowTrend = useMemo(() => {
    // Map entries by date
    const monthlySummary: Record<string, { date: string; ingresos: number; egresos: number; saldo: number }> = {};

    // Put last 15 days or entries in order
    ledger.forEach(entry => {
      // Use YYYY-MM-DD or abbreviated format for X axis
      const date = entry.date;
      if (!monthlySummary[date]) {
        monthlySummary[date] = { date, ingresos: 0, egresos: 0, saldo: 0 };
      }
      if (entry.amount > 0) {
        monthlySummary[date].ingresos += entry.amount;
      } else {
        monthlySummary[date].egresos += Math.abs(entry.amount);
      }
    });

    // Populate missing days from sales as well
    sales.forEach(sale => {
      const date = sale.date;
      if (!monthlySummary[date]) {
        monthlySummary[date] = { date, ingresos: 0, egresos: 0, saldo: 0 };
      }
      monthlySummary[date].ingresos += sale.price;
    });

    // Convert to sorted array
    const sorted = Object.values(monthlySummary).sort((a, b) => a.date.localeCompare(b.date));
    
    // Accumulate running balance
    let cumulative = 0;
    const finalTrend = sorted.map(item => {
      cumulative += (item.ingresos - item.egresos);
      return {
        ...item,
        saldo: cumulative
      };
    });

    return finalTrend.slice(-10); // show last 10 active dates on the axis
  }, [ledger, sales]);

  // 4. Retrieve best sellers (from productCode matches)
  const bestSellers = useMemo(() => {
    const codes: Record<string, { count: number; totalRev: number; name: string }> = {};
    sales.forEach(s => {
      if (!codes[s.productCode]) {
        const prod = products.find(p => p.code === s.productCode);
        codes[s.productCode] = { 
          count: 0, 
          totalRev: 0, 
          name: prod ? prod.name : `Código ${s.productCode}` 
        };
      }
      codes[s.productCode].count += 1;
      codes[s.productCode].totalRev += s.price;
    });

    return Object.entries(codes)
      .map(([code, data]) => ({ code, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [sales, products]);

  // Premium neutral palette for charts
  const COLORS = ["#2C2C2A", "#61615D", "#8C8C85", "#B3B3AC", "#D4D4CE", "#E5E5DF"];

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#EAEAE6]">
        <div>
          <h2 className="text-2xl font-bold font-display tracking-tight text-[#1C1C1A]">Panel de Control</h2>
          <p className="text-xs text-[#71716D] mt-1">Sinfonía financiera y control de existencias en tiempo real.</p>
        </div>
        <div className="flex items-center gap-3 text-xs bg-[#FCFCF9] border border-[#E9E9E4] px-4 py-2.5 rounded-lg text-[#5C5C59]">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Sincronizado con Firestore Database</span>
        </div>
      </div>

      {/* Main KPI Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Inventory Total - Azul Marino Transparente */}
        <div className="p-5 rounded-xl border border-blue-950/10 bg-blue-950/[0.03] shadow-xs flex items-start justify-between transition-all hover:scale-[1.01] hover:shadow-xs">
          <div className="space-y-2">
            <span className="text-[10px] uppercase font-mono-custom tracking-widest text-blue-900/70 font-semibold">Existencias Catálogo</span>
            <p className="text-3xl font-bold font-display text-blue-950">{products.length}</p>
            <span className="text-[11px] text-blue-900/60 block">Modelos activos listados.</span>
          </div>
          <div className="p-3 bg-blue-950/10 text-blue-950 rounded-lg">
            <Package className="h-5 w-5" />
          </div>
        </div>

        {/* KPI 2: Total Sales - Café Transparente */}
        <div className="p-5 rounded-xl border border-amber-950/10 bg-amber-950/[0.03] shadow-xs flex items-start justify-between transition-all hover:scale-[1.01] hover:shadow-xs">
          <div className="space-y-2">
            <span className="text-[10px] uppercase font-mono-custom tracking-widest text-[#5c4033]/80 font-semibold">Ventas Realizadas</span>
            <p className="text-3xl font-bold font-display text-[#382013]">{sales.length}</p>
            <span className="text-[11px] text-[#5c4033]/75 block">{sales.filter(s => s.status === "Reserva").length} reservas activas.</span>
          </div>
          <div className="p-3 bg-[#5c4033]/15 text-[#382013] rounded-lg">
            <ShoppingBag className="h-5 w-5" />
          </div>
        </div>

        {/* KPI 3: Incoming Ledger Cash - Gris / Transparente */}
        <div className="p-5 rounded-xl border border-zinc-800/10 bg-zinc-800/[0.04] shadow-xs flex items-start justify-between transition-all hover:scale-[1.01] hover:shadow-xs">
          <div className="space-y-2">
            <span className="text-[10px] uppercase font-mono-custom tracking-widest text-zinc-600 font-semibold">Ingresos de Caja</span>
            <p className="text-3xl font-bold font-display text-zinc-900">
              Bs. {financials.income.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <span className="text-[11px] text-zinc-600 flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-[#2C2C2A]" /> Contabilizado diario
            </span>
          </div>
          <div className="p-3 bg-zinc-800/10 text-zinc-800 rounded-lg">
            <Coins className="h-5 w-5" />
          </div>
        </div>

        {/* KPI 4: Net Capital Balance - Negro Sólido y Transparente Sutil */}
        <div className="p-5 rounded-xl border border-zinc-950 bg-[#1C1C1A] text-white shadow-md flex items-start justify-between transition-all hover:scale-[1.01] relative overflow-hidden">
          {/* Subtle transparent background accent */}
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-white/5 pointer-events-none" />
          
          <div className="space-y-2 relative z-10">
            <span className="text-[10px] uppercase font-mono-custom tracking-widest text-zinc-400 font-semibold">Balance Neto</span>
            <p className={`text-3xl font-bold font-display ${financials.profit >= 0 ? "text-white" : "text-rose-400"}`}>
              Bs. {financials.profit.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <span className="text-[11px] text-zinc-400 block">Diferencia neta (Egresos: Bs. {financials.expense.toFixed(0)})</span>
          </div>
          <div className="p-3 bg-white/10 text-white rounded-lg relative z-10">
            <DollarSign className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Visual Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Cashflow Graph */}
        <div className="lg:col-span-8 p-6 rounded-xl border border-[#E9E9E4] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-semibold font-display tracking-tight text-[#1C1C1A]">Rendimiento de Caja</h3>
              <p className="text-[11px] text-[#71716D]">Flujos diarios de ingresos y egresos recientes.</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2C2C2A]" />
                <span className="text-[#5C5C59]">Ingresos</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
                <span className="text-[#5C5C59]">Egresos</span>
              </div>
            </div>
          </div>

          <div className="h-[280px] w-full">
            {cashFlowTrend.length === 0 ? (
              <div className="h-full w-full flex flex-col items-center justify-center border border-dashed border-[#E9E9E4] rounded-lg text-center p-6">
                <Calculator className="h-10 w-10 text-[#8B8B84] mb-3 stroke-[1.2]" />
                <p className="text-xs text-[#5C5C59] font-medium">Sin datos contables cargados</p>
                <p className="text-[10px] text-[#8F8F89] max-w-[240px] mt-1">Cree productos, registre ventas o añada transacciones de gastos para visualizar tendencias de flujo de efectivo.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cashFlowTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ingresosGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2C2C2A" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#2C2C2A" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="saldoGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8C8C85" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#8C8C85" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 9, fill: "#71716D" }} 
                    axisLine={{ stroke: "#EAEAE6" }} 
                    tickLine={false} 
                  />
                  <YAxis 
                    tick={{ fontSize: 9, fill: "#71716D" }} 
                    axisLine={{ stroke: "#EAEAE6" }} 
                    tickLine={false} 
                  />
                  <Tooltip 
                    contentStyle={{ 
                      fontSize: "11px", 
                      fontFamily: "inherit",
                      background: "white", 
                      border: "1px solid #EAEAE6",
                      borderRadius: "6px"
                    }} 
                  />
                  <Area type="monotone" name="Ingresos" dataKey="ingresos" stroke="#2C2C2A" strokeWidth={1.8} fillOpacity={1} fill="url(#ingresosGrad)" />
                  <Area type="monotone" name="Saldo Acumulado" dataKey="saldo" stroke="#8C8C85" strokeWidth={1.2} fillOpacity={1} fill="url(#saldoGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Right Side: Category Composition */}
        <div className="lg:col-span-4 p-6 rounded-xl border border-[#E9E9E4] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
          <h3 className="text-sm font-semibold font-display tracking-tight text-[#1C1C1A] mb-1">Distribución de Catálogo</h3>
          <p className="text-[11px] text-[#71716D] mb-6">Proporción de modelos creados por categoría.</p>

          <div className="h-[210px] w-full flex items-center justify-center">
            {categoryData.length === 0 ? (
              <p className="text-xs text-[#8F8F89] font-mono-custom">Sin categorías definidas</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      fontSize: "10px", 
                      background: "white", 
                      border: "1px solid #EAEAE6",
                      borderRadius: "4px"
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 max-h-[85px] overflow-y-auto">
            {categoryData.map((item, index) => (
              <div key={item.name} className="flex items-center gap-2 p-1.5 border border-[#F2F2EC] rounded-md bg-[#FAF9F5]">
                <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                <span className="text-[10px] text-[#5C5C59] truncate font-medium max-w-[80px]" title={item.name}>
                  {item.name}
                </span>
                <span className="text-[10px] text-zinc-500 font-mono-custom ml-auto">{item.value} ud.</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Grid: Best Sellers List & Quick Audit Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Under: Best selling products table */}
        <div className="p-6 rounded-xl border border-[#E9E9E4] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold font-display tracking-tight text-[#1C1C1A]">Ránking de Productos Más Vendidos</h3>
              <p className="text-[11px] text-[#71716D]">Listado de SKUs con mayor rotación e ingresos generados.</p>
            </div>
            <span className="text-[10px] font-mono-custom uppercase tracking-wider bg-[#F5F5F3] px-2 py-1 rounded text-[#71716D]">Top 5</span>
          </div>

          {bestSellers.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#8F8F89] font-medium border border-dashed border-[#E9E9E4] rounded-lg">
              No hay ventas registradas aún para calificar el ránking.
            </div>
          ) : (
            <div className="divide-y divide-[#F2F2EC]">
              {bestSellers.map((item, idx) => (
                <div key={item.code} className="flex items-center justify-between py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono-custom text-[#8F8F89] py-0.5 px-2 bg-zinc-100 rounded-md font-semibold">
                      #0{idx + 1}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#1C1C1A]">{item.name}</p>
                      <p className="text-[10px] text-[#8F8F89] tracking-wider uppercase font-mono-custom leading-none mt-1">CÓD: {item.code}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-[#2C2C2A]">{item.count} ventas</p>
                    <p className="text-[10px] text-emerald-600 font-mono-custom font-medium mt-0.5">Bs. {item.totalRev.toLocaleString("es-BO", { minimumFractionDigits: 2 })}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick summary notes (Guia de operacion - Sophisticated dashboard utility) */}
        <div className="p-6 rounded-xl border border-[#E9E9E4] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold font-display tracking-tight text-[#1C1C1A] mb-1">Integración y Almacenamiento</h3>
            <p className="text-[11px] text-[#71716D] mb-4">Detalles técnicos del rendimiento del motor de base de datos.</p>

            <div className="space-y-4">
              <div className="text-xs leading-relaxed text-[#5C5C59]">
                Para brindar un soporte robusto ante cualquier contingencia y garantizar un rendimiento óptimo
                con una persistencia que escala más allá de las limitaciones locales de la web (tradicionalmente estancada en **5 MB**):
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 bg-[#FAF9F5] border border-[#EAEAE6] rounded-lg">
                  <p className="font-mono-custom text-[10px] text-[#8F8F89] uppercase tracking-wider">Capacidad Límite</p>
                  <p className="font-display font-medium text-sm text-[#1C1C1A] mt-1">Soporte Completo &gt; 50MB</p>
                  <p className="text-[10px] text-zinc-500 mt-1">Independiente del caché local</p>
                </div>
                <div className="p-3.5 bg-[#FAF9F5] border border-[#EAEAE6] rounded-lg">
                  <p className="font-mono-custom text-[10px] text-[#8F8F89] uppercase tracking-wider">Escala Optimizada</p>
                  <p className="font-display font-medium text-sm text-[#1C1C1A] mt-1">Más de 5,000 registros</p>
                  <p className="text-[10px] text-zinc-500 mt-1">Tiempos de indexado de Firestore</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[#F2F2EC] flex items-center gap-1.5 text-[10px] font-mono-custom text-[#8B8B84]">
            <ArrowUpRight className="h-3 w-3" />
            <span>Actualización síncrona habilitada para múltiples terminales de su equipo</span>
          </div>
        </div>
      </div>
    </div>
  );
}
