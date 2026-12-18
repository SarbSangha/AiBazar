import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const StoreContext = createContext(null);

function usePersisted(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
  }, [key, value]);
  return [value, setValue];
}

/** Cart and lightbox (saved images), kept in localStorage until accounts exist. */
export function StoreProvider({ children }) {
  const [cart, setCart] = usePersisted('ib.cart', []);
  const [saved, setSaved] = usePersisted('ib.saved', []);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const toggle = (setter) => (code) =>
    setter((list) => (list.includes(code) ? list.filter((c) => c !== code) : [...list, code]));

  const addToCart = useCallback((img) => {
    setCart((list) => (list.includes(img.code) ? list : [...list, img.code]));
    setToast(`Added “${img.title}” to cart`);
  }, [setCart]);

  const value = useMemo(() => ({
    cart,
    saved,
    toast,
    addToCart,
    toggleCart: toggle(setCart),
    toggleSaved: toggle(setSaved),
    notify: setToast,
  }), [cart, saved, toast, addToCart, setCart, setSaved]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);
