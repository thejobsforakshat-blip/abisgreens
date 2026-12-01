// The guest's order, kept for the browser tab (session storage), so it survives a refresh or a visit to
// another page and is gone when the tab is closed. Read through useSyncExternalStore, so the page renders
// an empty order on the server and the saved one in the browser without a mismatch.
export type Cart = Record<string, number>;

const KEY = "abis-greens-order";
const EMPTY: Cart = {};
const listeners = new Set<() => void>();
let cart: Cart | null = null;

function read(): Cart {
  if (cart) return cart;
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(KEY) ?? "{}");
    cart = saved && typeof saved === "object" ? (saved as Cart) : EMPTY;
  } catch {
    cart = EMPTY; // storage blocked or the saved value unreadable: start empty
  }
  return cart;
}

export const getCart = () => read();
export const getServerCart = () => EMPTY;

export function subscribeCart(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateCart(change: (current: Cart) => Cart) {
  cart = change(read());
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(cart));
  } catch {
    // storage full or blocked: the order still works for this visit
  }
  listeners.forEach((listener) => listener());
}
