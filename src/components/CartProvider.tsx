"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { sanitizeCustomerFacingBrand, stripCustomerFacingChriscoWording } from "@/lib/sanitize-chrisco-wording";

export type CartItem = {
  slug: string;
  name: string;
  brand: string;
  imageUrl: string;
  priceCents: number;
  qty: number;
};

type CartContextValue = {
  items: CartItem[];
  ready: boolean;
  addItem: (item: Omit<CartItem, "qty">, qty?: number) => void;
  updatePrices: (updates: { slug: string; priceCents: number }[]) => void;
  removeItem: (slug: string) => void;
  clear: () => void;
  count: number;
  totalCents: number;
};

const STORAGE_KEY = "smartlaybuy-cart-v1";
const CartContext = createContext<CartContextValue | null>(null);

function loadCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...item,
      name: stripCustomerFacingChriscoWording(item.name) || item.name,
      brand: sanitizeCustomerFacingBrand(item.brand),
    }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = loadCart();
    const frame = window.requestAnimationFrame(() => {
      setItems(stored);
      setReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, ready]);

  const addItem = useCallback((item: Omit<CartItem, "qty">, qty = 1) => {
    setItems((prev) => {
      const sanitized = {
        ...item,
        name: stripCustomerFacingChriscoWording(item.name) || item.name,
        brand: sanitizeCustomerFacingBrand(item.brand),
      };
      const existing = prev.find((p) => p.slug === sanitized.slug);
      if (existing) {
        return prev.map((p) => (p.slug === sanitized.slug ? { ...p, qty: p.qty + qty } : p));
      }
      return [...prev, { ...sanitized, qty }];
    });
  }, []);

  const updatePrices = useCallback((updates: { slug: string; priceCents: number }[]) => {
    const bySlug = new Map(updates.map((update) => [update.slug, update.priceCents]));
    setItems((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        const priceCents = bySlug.get(item.slug);
        if (priceCents == null || !Number.isInteger(priceCents) || priceCents <= 0 || priceCents === item.priceCents) {
          return item;
        }
        changed = true;
        return { ...item, priceCents };
      });
      return changed ? next : prev;
    });
  }, []);

  const removeItem = useCallback((slug: string) => {
    setItems((prev) => prev.filter((p) => p.slug !== slug));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((n, i) => n + i.qty, 0);
    const totalCents = items.reduce((n, i) => n + i.priceCents * i.qty, 0);
    return { items, ready, addItem, updatePrices, removeItem, clear, count, totalCents };
  }, [items, ready, addItem, updatePrices, removeItem, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
