import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);

const CART_STORAGE_KEY = 'agam_mustika_cart';
const TABLE_STORAGE_KEY = 'agam_mustika_table';

function resolveTableNumber() {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = params.get('table') || params.get('meja');
  if (fromUrl) {
    const formatted = fromUrl.trim().padStart(2, '0');
    localStorage.setItem(TABLE_STORAGE_KEY, formatted);
    return formatted;
  }
  return localStorage.getItem(TABLE_STORAGE_KEY) || '05';
}

export function CartProvider({ children }) {
  const [tableNumber, setTableNumber] = useState(resolveTableNumber);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, [items]);

  const addItem = (product, quantity = 1, note = '', selectedOption = '') => {
    if (!product.available) return;
    const itemKey = `${product.id}__${selectedOption}__${note.trim()}`;

    setItems((prev) => {
      const existingIndex = prev.findIndex((i) => i.itemKey === itemKey);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity,
        };
        return updated;
      }
      return [
        ...prev,
        {
          itemKey,
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          quantity,
          selectedOption,
          note: note.trim(),
        },
      ];
    });
  };

  const updateQuantity = (itemKey, delta) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.itemKey === itemKey ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (itemKey) => {
    setItems((prev) => prev.filter((item) => item.itemKey !== itemKey));
  };

  const clearCart = () => {
    setItems([]);
  };

  const totals = useMemo(() => {
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const serviceFee = subtotal > 0 ? Math.round(subtotal * 0.05) : 0;
    const total = subtotal + serviceFee;
    return { itemCount, subtotal, serviceFee, total };
  }, [items]);

  const value = {
    tableNumber,
    setTableNumber,
    items,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    isCartOpen,
    setIsCartOpen,
    ...totals,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
