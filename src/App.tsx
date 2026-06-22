import React, { useState, useEffect, useCallback } from "react";
import { auth, db, handleFirestoreError, OperationType } from "./firebase";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  setDoc, 
  doc, 
  deleteDoc, 
  writeBatch,
  getDocs
} from "firebase/firestore";
import { Product, DailyLogEntry, Sale } from "./types";
import AuthLayout from "./components/AuthLayout";
import Dashboard from "./components/Dashboard";
import Inventory from "./components/Inventory";
import Accounting from "./components/Accounting";
import Sales from "./components/Sales";
import SettingsModal from "./components/SettingsModal";
import { 
  LayoutDashboard, 
  Package, 
  Coins, 
  ShoppingBag, 
  LogOut, 
  Sparkles,
  Database,
  Layers,
  ArrowUpRight,
  Info,
  Edit3,
  Settings
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Mock Demo Data to make the app gorgeous and testable instantly
const INITIAL_DEMO_PRODUCTS: Product[] = [
  {
    id: "demo_p1",
    name: "Camiseta Over size Black Heavy",
    code: "OVER-BLK-22",
    category: "Polos",
    sizes: ["S", "M", "L", "XL"],
    description: "Algodón premium de 240g, tacto rústico retro y corte relajado.",
    image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80&w=400",
    createdAt: Date.now(),
    ownerId: "demo_user"
  },
  {
    id: "demo_p2",
    name: "Jean Minimalist Slim Gris",
    code: "JEAN-SLI-05",
    category: "Jeans",
    sizes: ["30", "32", "34"],
    description: "Denim crudo lavado a la piedra con costuras planas reforzadas.",
    image: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&q=80&w=400",
    createdAt: Date.now() - 86400000,
    ownerId: "demo_user"
  },
  {
    id: "demo_p3",
    name: "Casaca Windbreaker Alabaster",
    code: "WIND-ALA-88",
    category: "Casacas",
    sizes: ["M", "L"],
    description: "Cortavientos técnico impermeable con forro de malla transpirable.",
    image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&q=80&w=400",
    createdAt: Date.now() - 172800000,
    ownerId: "demo_user"
  },
  {
    id: "demo_p4",
    name: "Lentes de sol Aviador Classic",
    code: "LENT-AVI-01",
    category: "Accesorios",
    sizes: ["Única"],
    description: "Protección UV400, montura de titanio ligero y funda protectora premium.",
    image: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&q=80&w=400",
    createdAt: Date.now() - 259200000,
    ownerId: "demo_user"
  }
];

const INITIAL_DEMO_LEDGER: DailyLogEntry[] = [
  {
    id: "demo_l1",
    date: new Date().toISOString().split("T")[0],
    amount: 1540.00,
    concept: "Caja Chica - Consolidado de ventas físicas de tienda",
    category: "Ventas",
    isLocked: true,
    createdAt: Date.now(),
    ownerId: "demo_user"
  },
  {
    id: "demo_l2",
    date: new Date(Date.now() - 86450000).toISOString().split("T")[0],
    amount: -450.00,
    concept: "Pago de Alquiler de espacio comercial showroom",
    category: "Alquiler",
    isLocked: true,
    createdAt: Date.now() - 86450000,
    ownerId: "demo_user"
  },
  {
    id: "demo_l3",
    date: new Date(Date.now() - 172850000).toISOString().split("T")[0],
    amount: -120.00,
    concept: "Campañas de Publicidad en Instagram Ads",
    category: "Publicidad",
    isLocked: false,
    createdAt: Date.now() - 172850000,
    ownerId: "demo_user"
  }
];

const INITIAL_DEMO_SALES: Sale[] = [
  {
    id: "demo_s1",
    date: new Date().toISOString().split("T")[0],
    status: "Compra",
    productCode: "OVER-BLK-22",
    selectedSize: "L",
    price: 130.00,
    clientName: "Valeria Mendoza Torres",
    whatsapp: "51987654321",
    city: "Arequipa",
    logistics: "SHALOM",
    createdAt: Date.now(),
    ownerId: "demo_user"
  },
  {
    id: "demo_s2",
    date: new Date(Date.now() - 86450000).toISOString().split("T")[0],
    status: "Reserva",
    productCode: "WIND-ALA-88",
    selectedSize: "M",
    price: 240.00,
    clientName: "Renzo Castillo Solís",
    whatsapp: "51912345678",
    city: "Chiclayo",
    logistics: "OLVA CURRIER",
    createdAt: Date.now() - 86450000,
    ownerId: "demo_user"
  }
];

function SubtleBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden opacity-[0.025] z-0">
      <div className="absolute top-[10%] left-[5%] rotate-12">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M4 18h16a1 1 0 0 0 1-1v-4a1 1 0 0 0-.4-.8l-4.8-3.6A2 2 0 0 0 14.6 8H7.4a2 2 0 0 0-1.2.4L1.4 12.2a1 1 0 0 0-.4.8v4a1 1 0 0 0 1 1z" />
          <path d="M12 8v10" />
        </svg>
      </div>
      <div className="absolute top-[25%] right-[8%] -rotate-45">
        <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M4 4h4v10a2 2 0 0 0 2 2h8v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4z" />
        </svg>
      </div>
      <div className="absolute bottom-[15%] left-[8%] rotate-45">
        <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M3 17c0-2.8 2.2-5 5-5h8c2.8 0 5 2.2 5 5v2H3v-2z" />
          <path d="M8 12c0-3.3 2.7-6 6-6h2v6H8z" />
        </svg>
      </div>
      <div className="absolute bottom-[30%] right-[15%] rotate-12">
        <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M9 3h3v12a2 2 0 0 0 2 2h6v5H9V3z" />
        </svg>
      </div>
      <div className="absolute top-[45%] left-[25%] -rotate-12">
        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M2 13h12a4 4 0 0 1 4 4v3H2v-7z" />
          <path d="M10 13c0-2.2 1.8-4 4-4h2v4h-6z" />
        </svg>
      </div>
      <div className="absolute top-[70%] left-[45%] rotate-90">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M4 4h4v10a2 2 0 0 0 2 2h8v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4z" />
        </svg>
      </div>
      <div className="absolute top-[5%] right-[40%] rotate-6">
        <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M4 18h16a1 1 0 0 0 1-1v-4a1 1 0 0 0-.4-.8l-4.8-3.6A2 2 0 0 0 14.6 8H7.4a2 2 0 0 0-1.2.4L1.4 12.2a1 1 0 0 0-.4.8v4a1 1 0 0 0 1 1z" />
        </svg>
      </div>
      <div className="absolute bottom-[40%] left-[2%] rotate-[130deg]">
        <svg width="68" height="68" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M3 17c0-2.8 2.2-5 5-5h8c2.8 0 5 2.2 5 5v2H3v-2z" />
        </svg>
      </div>
      <div className="absolute top-[50%] right-[3%] rotate-45">
        <svg width="65" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M12 2A10 10 0 0 0 2 12a10 10 0 0 0 10 10 10 10 0 0 0 10-10A10 10 0 0 0 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
        </svg>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(() => {
    return localStorage.getItem("sha_current_mode") === "local";
  });
  const [activeTab, setActiveTab] = useState<"dashboard" | "inventory" | "libro_diario" | "sales">("dashboard");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Editable Business Name
  const [businessName, setBusinessName] = useState(() => {
    return localStorage.getItem("sha_business_name") || "SHARUI";
  });
  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState(businessName);

  const saveBusinessName = () => {
    const trimmed = editNameValue.trim();
    if (trimmed) {
      setBusinessName(trimmed);
      localStorage.setItem("sha_business_name", trimmed);
    }
    setIsEditingName(false);
  };

  // App Data State
  const [products, setProducts] = useState<Product[]>([]);
  const [ledger, setLedger] = useState<DailyLogEntry[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);



  // 1. Auth subscription
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (loggedUser) => {
      setUser(loggedUser);
      setAuthLoading(false);
      if (loggedUser) {
        setIsDemoMode(false); // Disable demo when logging in
        localStorage.setItem("sha_current_mode", "cloud");
      }
    });
    return () => unsubscribe();
  }, []);

  // 2. Real-time Snapshot listeners for authenticated Firestore users
  useEffect(() => {
    if (authLoading) return;
    if (isDemoMode || !user) {
      // If we are in demo mode, populate local storage data
      if (isDemoMode) {
        const storedProducts = localStorage.getItem("sha_demo_products");
        const storedLedger = localStorage.getItem("sha_demo_ledger");
        const storedSales = localStorage.getItem("sha_demo_sales");

        if (storedProducts) setProducts(JSON.parse(storedProducts));
        else {
          setProducts(INITIAL_DEMO_PRODUCTS);
          localStorage.setItem("sha_demo_products", JSON.stringify(INITIAL_DEMO_PRODUCTS));
        }

        if (storedLedger) setLedger(JSON.parse(storedLedger));
        else {
          setLedger(INITIAL_DEMO_LEDGER);
          localStorage.setItem("sha_demo_ledger", JSON.stringify(INITIAL_DEMO_LEDGER));
        }

        if (storedSales) setSales(JSON.parse(storedSales));
        else {
          setSales(INITIAL_DEMO_SALES);
          localStorage.setItem("sha_demo_sales", JSON.stringify(INITIAL_DEMO_SALES));
        }
      } else {
        // Clear all states
        setProducts([]);
        setLedger([]);
        setSales([]);
      }
      return;
    }

    // Subscribe to Products
    const productsPath = "products";
    const qProducts = query(collection(db, productsPath), where("ownerId", "==", user.uid));
    const unsubProducts = onSnapshot(
      qProducts,
      (snapshot) => {
        const items: Product[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          items.push({
            ...data,
            id: doc.id
          } as Product);
        });
        setProducts(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, productsPath);
      }
    );

    // Subscribe to Ledger
    const accountingPath = "accounting";
    const qLedger = query(collection(db, accountingPath), where("ownerId", "==", user.uid));
    const unsubLedger = onSnapshot(
      qLedger,
      (snapshot) => {
        const logs: DailyLogEntry[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          logs.push({
            ...data,
            id: doc.id
          } as DailyLogEntry);
        });
        setLedger(logs);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, accountingPath);
      }
    );

    // Subscribe to Sales
    const salesPath = "sales";
    const qSales = query(collection(db, salesPath), where("ownerId", "==", user.uid));
    const unsubSales = onSnapshot(
      qSales,
      (snapshot) => {
        const list: Sale[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          list.push({
            ...data,
            id: doc.id
          } as Sale);
        });
        setSales(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, salesPath);
      }
    );

    return () => {
      unsubProducts();
      unsubLedger();
      unsubSales();
    };
  }, [user, authLoading, isDemoMode]);

  // 3. Database operation handlers (Save / Update / Delete)
  const saveProduct = useCallback(async (prodData: Omit<Product, "ownerId" | "createdAt">) => {
    if (isDemoMode) {
      const updated = products.some(p => p.id === prodData.id)
        ? products.map(p => p.id === prodData.id ? { ...p, ...prodData } : p)
        : [...products, { ...prodData, createdAt: Date.now(), ownerId: "demo" } as Product];
      
      setProducts(updated);
      localStorage.setItem("sha_demo_products", JSON.stringify(updated));
      return;
    }

    if (!user) return;
    const path = `products/${prodData.id}`;
    try {
      const existingProduct = products.find(p => p.id === prodData.id);
      const productPayload: Product = {
        ...prodData,
        createdAt: existingProduct ? existingProduct.createdAt : Date.now(),
        ownerId: user.uid
      };

      await setDoc(doc(db, "products", prodData.id), productPayload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  }, [user, isDemoMode, products]);

  const deleteProduct = useCallback(async (id: string) => {
    if (isDemoMode) {
      const updated = products.filter(p => p.id !== id);
      setProducts(updated);
      localStorage.setItem("sha_demo_products", JSON.stringify(updated));
      return;
    }

    if (!user) return;
    const path = `products/${id}`;
    try {
      await deleteDoc(doc(db, "products", id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  }, [user, isDemoMode, products]);

  // Bulk Seed items (creates random mock catalog items in Firestore safely in batches)
  const bulkSeedProducts = useCallback(async (count: number) => {
    const categories = ["Polos", "Jeans", "Casacas", "Accesorios", "Calzado", "Camisas"];
    const baseNames = ["Polera Streetwear Suede", "Jeans Cargo Heavy Wash", "Casaca Bomber Oxford", "Medias Premium Pack x3", "Zapatillas Retro Vulcanized", "Camisa Oxford Slim"];
    const sizesOptsByCat: Record<string, string[]> = {
      "Polos": ["S", "M", "L", "XL"],
      "Jeans": ["30", "32", "34", "36"],
      "Casacas": ["M", "L", "XL"],
      "Accesorios": ["Única"],
      "Calzado": ["39", "40", "41", "42"],
      "Camisas": ["S", "M", "L"]
    };

    const dummyImgsByCat: Record<string, string> = {
      "Polos": "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80&w=200",
      "Jeans": "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&q=80&w=200",
      "Casacas": "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&q=80&w=200",
      "Accesorios": "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&q=80&w=200",
      "Calzado": "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&q=80&w=200",
      "Camisas": "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&q=80&w=200"
    };

    if (isDemoMode) {
      let currentProducts = [...products];
      for (let i = 0; i < count; i++) {
        const cat = categories[Math.floor(Math.random() * categories.length)];
        const skuNumber = Math.floor(100000 + Math.random() * 900000);
        const name = `${baseNames[Math.floor(Math.random() * baseNames.length)]} #${skuNumber.toString().slice(-4)}`;
        const p: Product = {
          id: `demo_seed_${skuNumber}_${i}`,
          code: `SKU-${skuNumber}`,
          name,
          category: cat,
          sizes: sizesOptsByCat[cat] || ["S", "M", "L"],
          description: "Generado de manera automatizada para la prueba de capacidad expandida.",
          image: dummyImgsByCat[cat],
          createdAt: Date.now() - (i * 3600000),
          ownerId: "demo_user"
        };
        currentProducts.push(p);
      }
      setProducts(currentProducts);
      localStorage.setItem("sha_demo_products", JSON.stringify(currentProducts));
      alert(`Se han simulado ${count} productos en su catálogo de forma local.`);
      return;
    }

    if (!user) return;

    try {
      const batch = writeBatch(db);
      for (let i = 0; i < count; i++) {
        const cat = categories[Math.floor(Math.random() * categories.length)];
        const skuNumber = Math.floor(100000 + Math.random() * 900000);
        const id = `seed_${Date.now()}_${i}`;
        const name = `${baseNames[Math.floor(Math.random() * baseNames.length)]} #${skuNumber.toString().slice(-4)}`;

        const productPayload: Product = {
          id,
          code: `SKU-${skuNumber}`,
          name,
          category: cat,
          sizes: sizesOptsByCat[cat] || ["S", "M", "L"],
          description: "Generado de manera automatizada para la prueba de capacidad expandida.",
          image: dummyImgsByCat[cat],
          createdAt: Date.now() - (i * 3600000),
          ownerId: user.uid
        };

        const docRef = doc(db, "products", id);
        batch.set(docRef, productPayload);
      }
      
      await batch.commit();
      alert(`¡Éxito! Se sincronizaron rápidamente ${count} productos reales de prueba en su base de datos Firestore.`);
    } catch (e) {
      console.error("Batch seed failed: ", e);
      alert("Hubo un problema de red al intentar sembrar productos reales.");
    }
  }, [user, isDemoMode, products]);

  // 4. Accounting Log Operations
  const addLog = useCallback(async (newEntry: Omit<DailyLogEntry, "ownerId" | "createdAt" | "isLocked">) => {
    if (isDemoMode) {
      const entry: DailyLogEntry = {
        ...newEntry,
        isLocked: false,
        createdAt: Date.now(),
        ownerId: "demo"
      };
      const updated = [...ledger, entry];
      setLedger(updated);
      localStorage.setItem("sha_demo_ledger", JSON.stringify(updated));
      return;
    }

    if (!user) return;
    const path = `accounting/${newEntry.id}`;
    try {
      const entryPayload: DailyLogEntry = {
        ...newEntry,
        isLocked: false,
        createdAt: Date.now(),
        ownerId: user.uid
      };
      await setDoc(doc(db, "accounting", newEntry.id), entryPayload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  }, [user, isDemoMode, ledger]);

  const deleteLog = useCallback(async (id: string) => {
    const match = ledger.find(l => l.id === id);
    if (match?.isLocked) {
      alert("Este registro se encuentra CERRADO por seguridad. Desbloquéelo para habilitar su edición.");
      return;
    }

    if (isDemoMode) {
      const updated = ledger.filter(l => l.id !== id);
      setLedger(updated);
      localStorage.setItem("sha_demo_ledger", JSON.stringify(updated));
      return;
    }

    if (!user) return;
    const path = `accounting/${id}`;
    try {
      await deleteDoc(doc(db, "accounting", id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  }, [user, isDemoMode, ledger]);

  const toggleLock = useCallback(async (id: string, isLocked: boolean) => {
    const match = ledger.find(l => l.id === id);
    if (!match) return;

    if (isDemoMode) {
      const updated = ledger.map(l => l.id === id ? { ...l, isLocked } : l);
      setLedger(updated);
      localStorage.setItem("sha_demo_ledger", JSON.stringify(updated));
      return;
    }

    if (!user) return;
    const path = `accounting/${id}`;
    try {
      const updatedPayload: DailyLogEntry = {
        ...match,
        isLocked
      };
      await setDoc(doc(db, "accounting", id), updatedPayload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  }, [user, isDemoMode, ledger]);

  const updateLog = useCallback(async (updatedEntry: DailyLogEntry) => {
    if (isDemoMode) {
      const updated = ledger.map(l => l.id === updatedEntry.id ? updatedEntry : l);
      setLedger(updated);
      localStorage.setItem("sha_demo_ledger", JSON.stringify(updated));
      return;
    }

    if (!user) return;
    const path = `accounting/${updatedEntry.id}`;
    try {
      await setDoc(doc(db, "accounting", updatedEntry.id), updatedEntry);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  }, [user, isDemoMode, ledger]);

  // 5. Sales Register Operations
  const addSale = useCallback(async (saleData: Omit<Sale, "ownerId" | "createdAt">) => {
    const existingSale = sales.find(s => s.id === saleData.id);

    if (isDemoMode) {
      let updatedSales: Sale[] = [];
      if (existingSale) {
        updatedSales = sales.map(s => s.id === saleData.id ? { ...s, ...saleData } : s);
      } else {
        const sale: Sale = {
          ...saleData,
          createdAt: Date.now(),
          ownerId: "demo"
        };
        updatedSales = [...sales, sale];
        
        // Auto register cash flow equivalent in General ledger ONLY if new
        const autoLedgerId = `log_auto_sale_${Date.now()}`;
        const autoLedgerEntry: DailyLogEntry = {
          id: autoLedgerId,
          date: saleData.date,
          amount: saleData.status === "Compra" ? saleData.price : saleData.price * 0.3, // downpayment for reserves
          concept: `${saleData.status === "Compra" ? "Venta Directa" : "Anticipo de Reserva"} de SKU: ${saleData.productCode} - Cliente: ${saleData.clientName}`,
          category: "Ventas",
          isLocked: false,
          createdAt: Date.now(),
          ownerId: "demo"
        };
        const updatedLedger = [...ledger, autoLedgerEntry];
        setLedger(updatedLedger);
        localStorage.setItem("sha_demo_ledger", JSON.stringify(updatedLedger));
      }

      setSales(updatedSales);
      localStorage.setItem("sha_demo_sales", JSON.stringify(updatedSales));
      return;
    }

    if (!user) return;
    const path = `sales/${saleData.id}`;
    try {
      const salePayload: Sale = {
        ...saleData,
        createdAt: existingSale ? existingSale.createdAt : Date.now(),
        ownerId: user.uid
      };
      await setDoc(doc(db, "sales", saleData.id), salePayload);

      // Create an automatic entry inside Accounting Ledger representing the sale income ONLY if new!
      if (!existingSale) {
        const autoLedgerId = `log_auto_sale_${Date.now()}`;
        const autoLedgerPayload: DailyLogEntry = {
          id: autoLedgerId,
          date: saleData.date,
          amount: saleData.status === "Compra" ? saleData.price : saleData.price * 0.3, // downpayment
          concept: `${saleData.status === "Compra" ? "Venta Directa" : "Anticipo de Reserva"} de SKU: ${saleData.productCode} - Cliente: ${saleData.clientName}`,
          category: "Ventas",
          isLocked: false,
          createdAt: Date.now(),
          ownerId: user.uid
        };
        await setDoc(doc(db, "accounting", autoLedgerId), autoLedgerPayload);
      }

    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  }, [user, isDemoMode, sales, ledger]);

  const deleteSale = useCallback(async (id: string) => {
    if (isDemoMode) {
      const updated = sales.filter(s => s.id !== id);
      setSales(updated);
      localStorage.setItem("sha_demo_sales", JSON.stringify(updated));
      return;
    }

    if (!user) return;
    const path = `sales/${id}`;
    try {
      await deleteDoc(doc(db, "sales", id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  }, [user, isDemoMode, sales]);

  const importBackupData = useCallback(async (data: { products?: Product[]; ledger?: DailyLogEntry[]; sales?: Sale[] }) => {
    if (isDemoMode) {
      if (data.products) {
        setProducts(data.products);
        localStorage.setItem("sha_demo_products", JSON.stringify(data.products));
      }
      if (data.ledger) {
        setLedger(data.ledger);
        localStorage.setItem("sha_demo_ledger", JSON.stringify(data.ledger));
      }
      if (data.sales) {
        setSales(data.sales);
        localStorage.setItem("sha_demo_sales", JSON.stringify(data.sales));
      }
      return;
    }

    if (!user) return;
    try {
      const batch = writeBatch(db);
      
      if (data.products && data.products.length > 0) {
        data.products.forEach((p) => {
          const docRef = doc(db, "products", p.id);
          batch.set(docRef, { ...p, ownerId: user.uid });
        });
      }

      if (data.ledger && data.ledger.length > 0) {
        data.ledger.forEach((l) => {
          const docRef = doc(db, "accounting", l.id);
          batch.set(docRef, { ...l, ownerId: user.uid });
        });
      }

      if (data.sales && data.sales.length > 0) {
        data.sales.forEach((s) => {
          const docRef = doc(db, "sales", s.id);
          batch.set(docRef, { ...s, ownerId: user.uid });
        });
      }

      await batch.commit();
    } catch (e) {
      console.error("Backup import failed: ", e);
      throw e;
    }
  }, [user, isDemoMode]);

  const handleFactoryReset = useCallback(async () => {
    if (isDemoMode) {
      localStorage.removeItem("sha_demo_products");
      localStorage.removeItem("sha_demo_ledger");
      localStorage.removeItem("sha_demo_sales");
      localStorage.removeItem("sha_business_name");
      localStorage.removeItem("sha_current_mode");
      
      setProducts(INITIAL_DEMO_PRODUCTS);
      setLedger(INITIAL_DEMO_LEDGER);
      setSales(INITIAL_DEMO_SALES);
      setBusinessName("SHARUI");
      setIsDemoMode(false);
      return;
    }

    if (!user) return;
    try {
      // 1. Delete all user products
      const qProds = query(collection(db, "products"), where("ownerId", "==", user.uid));
      const snapProds = await getDocs(qProds);
      const batchProds = writeBatch(db);
      snapProds.forEach((doc) => {
        batchProds.delete(doc.ref);
      });
      await batchProds.commit();

      // 2. Delete all accounting ledger logs
      const qLedger = query(collection(db, "accounting"), where("ownerId", "==", user.uid));
      const snapLedger = await getDocs(qLedger);
      const batchLedger = writeBatch(db);
      snapLedger.forEach((doc) => {
        batchLedger.delete(doc.ref);
      });
      await batchLedger.commit();

      // 3. Delete all sales
      const qSales = query(collection(db, "sales"), where("ownerId", "==", user.uid));
      const snapSales = await getDocs(qSales);
      const batchSales = writeBatch(db);
      snapSales.forEach((doc) => {
        batchSales.delete(doc.ref);
      });
      await batchSales.commit();

      // Force signout to bring back to fresh gateway
      await signOut(auth);
    } catch (e) {
      console.error("Factory Reset Cloud fail: ", e);
      throw e;
    }
  }, [user, isDemoMode]);

  const handleLogout = async () => {
    localStorage.removeItem("sha_current_mode");
    if (isDemoMode) {
      setIsDemoMode(false);
      return;
    }
    await signOut(auth);
  };

  // Render Gatekeepers
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F5F3] flex flex-col items-center justify-center p-6">
        <div className="h-10 w-10 border-[3px] border-zinc-200 border-t-zinc-800 rounded-full animate-spin mb-4" />
        <p className="text-xs font-mono-custom text-[#71716D] tracking-wider uppercase">SHARUI • Cargando credenciales...</p>
      </div>
    );
  }

  if (!user && !isDemoMode) {
    return <AuthLayout onDemoMode={() => {
      setIsDemoMode(true);
      localStorage.setItem("sha_current_mode", "local");
    }} loading={authLoading} />;
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#1C1C1A] font-sans flex flex-col relative overflow-x-hidden">
      <SubtleBackground />

      {/* Main header navbar */}
      <header className="bg-white/95 backdrop-blur-md border-b border-[#E9E9E4] sticky top-0 z-40 px-6 py-4 flex flex-col sm:flex-row items-center justify-between shrink-0 gap-4 shadow-xs">
        {/* Logo and metadata */}
        <div className="flex items-center gap-3">
          <div className="p-1 px-2.5 bg-zinc-950 text-white rounded-md font-mono-custom font-extrabold text-[10px] tracking-widest shrink-0 duration-300 hover:rotate-6">
            SHARUI
          </div>
          <div>
            {isEditingName ? (
              <input
                type="text"
                value={editNameValue}
                onChange={(e) => setEditNameValue(e.target.value)}
                onBlur={saveBusinessName}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveBusinessName();
                  if (e.key === "Escape") {
                    setEditNameValue(businessName);
                    setIsEditingName(false);
                  }
                }}
                className="font-display font-extrabold text-sm tracking-tight text-[#1c1c1a] border-b border-zinc-700 focus:outline-none w-32 bg-transparent"
                autoFocus
              />
            ) : (
              <div 
                className="flex items-center gap-1.5 cursor-pointer group" 
                onClick={() => { setEditNameValue(businessName); setIsEditingName(true); }}
                title="Click para cambiar nombre"
              >
                <h1 className="font-display font-extrabold text-sm tracking-tight text-[#1c1c1a] group-hover:underline">{businessName}</h1>
                <Edit3 className="h-3 w-3 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            )}
            <p className="text-[9px] font-mono-custom text-[#8F8F89] leading-none uppercase tracking-wider">Sistema de Gestión Industrial</p>
          </div>
        </div>

        {/* Desktop Menu selection */}
        <nav className="flex items-center gap-1 overflow-x-auto max-w-full pb-1 sm:pb-0 font-sans">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all shrink-0 ${
              activeTab === "dashboard" 
                ? "bg-zinc-950 text-white font-medium shadow-sm" 
                : "text-[#5C5C59] hover:bg-[#FAF9F5] hover:text-[#1c1c1a]"
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Informe General
          </button>
          <button
            onClick={() => setActiveTab("inventory")}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all shrink-0 ${
              activeTab === "inventory" 
                ? "bg-zinc-950 text-white font-medium shadow-sm" 
                : "text-[#5C5C59] hover:bg-[#FAF9F5] hover:text-[#1c1c1a]"
            }`}
          >
            <Package className="h-4 w-4" />
            Catálogo
          </button>
          <button
            onClick={() => setActiveTab("libro_diario")}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all shrink-0 ${
              activeTab === "libro_diario" 
                ? "bg-zinc-950 text-white font-medium shadow-sm" 
                : "text-[#5C5C59] hover:bg-[#FAF9F5] hover:text-[#1c1c1a]"
            }`}
          >
            <Coins className="h-4 w-4" />
            Libro Diario
          </button>
          <button
            onClick={() => setActiveTab("sales")}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all shrink-0 ${
              activeTab === "sales" 
                ? "bg-zinc-950 text-white font-medium shadow-sm" 
                : "text-[#5C5C59] hover:bg-[#FAF9F5] hover:text-[#1c1c1a]"
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            Registro de Ventas
          </button>
        </nav>

        {/* User and Settings session details */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-all shrink-0"
            title="Configuración de la aplicación"
          >
            <Settings className="h-4.5 w-4.5" />
          </button>

          <div className="flex items-center gap-2 text-right">
            <span className="hidden sm:inline-block text-[10px] font-bold text-zinc-900 tracking-tight uppercase font-mono-custom">
              {isDemoMode ? "Modo Local" : user?.displayName || user?.email?.split("@")[0]}
            </span>
            <div className="h-8 w-8 rounded-full border border-zinc-300 overflow-hidden bg-zinc-900 text-amber-300 flex items-center justify-center shrink-0 text-xs font-mono font-extrabold shadow-sm">
              {isDemoMode ? (
                "L"
              ) : (
                user?.photoURL ? <img src={user.photoURL} alt="Avatar" referrerPolicy="no-referrer" /> : user?.email?.slice(0, 2).toUpperCase()
              )}
            </div>
          </div>
          
          <button
            id="user-logout-btn"
            onClick={handleLogout}
            className="p-2 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-all shrink-0"
            title="Cerrar sesión"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      {/* Main active layout */}
      <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.18 }}
          >
            {activeTab === "dashboard" && (
              <Dashboard products={products} ledger={ledger} sales={sales} />
            )}
            
            {activeTab === "inventory" && (
              <Inventory 
                products={products} 
                onSaveProduct={saveProduct} 
                onDeleteProduct={deleteProduct} 
                onBulkSeed={bulkSeedProducts} 
              />
            )}
            
            {activeTab === "libro_diario" && (
              <Accounting 
                ledger={ledger} 
                onAddLog={addLog} 
                onDeleteLog={deleteLog} 
                onToggleLock={toggleLock} 
                onUpdateLog={updateLog}
              />
            )}

            {activeTab === "sales" && (
              <Sales 
                sales={sales} 
                products={products} 
                onAddSale={addSale} 
                onDeleteSale={deleteSale} 
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Global Settings Dialog */}
      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        isDemoMode={isDemoMode}
        userEmail={user?.email || null}
        onLogout={handleLogout}
        onFactoryReset={handleFactoryReset}
        businessName={businessName}
      />

      {/* Footer */}
      <footer className="bg-white border-t border-[#EAEAE6] text-center py-4 px-6 shrink-0 text-[10px] font-mono-custom text-[#969691] flex flex-col sm:flex-row items-center justify-between gap-2">
        <span className="uppercase">SHARUI ® Sistema Integral de Retail Co.</span>
        <span>CONEXIÓN SECURE FIRESTORE CLOUD - DISPONIBILIDAD ESTABLE</span>
      </footer>
    </div>
  );
}
