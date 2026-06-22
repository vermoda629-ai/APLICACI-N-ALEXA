export interface Product {
  id: string;
  image: string;        // URL or Base64 string
  code: string;         // Unique product SKU or Identifier
  category: string;     // Product type (e.g. Polos, Casacas, Jeans, Accesorios)
  name: string;
  sizes: string[];      // Supported sizes (e.g. S, M, L, XL)
  description: string;
  createdAt: number;
  ownerId: string;
}

export interface DailyLogEntry {
  id: string;
  date: string;         // YYYY-MM-DD format
  amount: number;       // Positive for revenues, negative for expenses
  concept: string;      // Detail or description
  category: string;     // Category (e.g. Insumos, Alquiler, Ventas, Publicidad)
  isLocked: boolean;    // Protected from accidental updates
  createdAt: number;
  ownerId: string;
}

export interface Sale {
  id: string;
  date: string;         // YYYY-MM-DD format
  status: "Compra" | "Reserva"; // Status of sale
  productCode: string;  // SKU matching catalog
  selectedSize: string; // Chosen size
  price: number;        // Sale value
  clientName: string;   // Client full name
  whatsapp: string;     // WhatsApp link/phone format
  city: string;         // Destination city
  logistics: string;     // Shipping company or delivery mode
  createdAt: number;
  ownerId: string;
}

export interface DashboardStats {
  totalInventoryItems: number;
  totalSalesCount: number;
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
}
