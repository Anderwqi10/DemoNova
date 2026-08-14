const BASE = `${process.env.REACT_APP_API_URL ?? "http://localhost:1357"}/api/pg`;

type StorageKey = "token" | "user";

// Login is fully static: there is no backend, this is the only account.
const DEMO_USERNAME = "nova-demo-user";
const DEMO_PASSWORD = "nova2026";
const DEMO_TOKEN = "demo-token-nova-2026";

const STORAGE_KEYS: Record<StorageKey, string> = {
  token: "pg_token",
  user: "pg_user",
};

function isDemoCredentials(username: string, password: string) {
  return username.trim().toLowerCase() === DEMO_USERNAME && password === DEMO_PASSWORD;
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function readStorageItem(key: StorageKey): string | null {
  const storage = getStorage();
  // Prefer sessionStorage (safer). If nothing found, fall back to localStorage
  // for migration and move the item into sessionStorage so future reads are
  // consistent.
  try {
    if (storage) {
      const v = storage.getItem(STORAGE_KEYS[key]);
      if (v) return v;
    }
  } catch {
    // ignore
  }

  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const v = window.localStorage.getItem(STORAGE_KEYS[key]);
      if (v) {
        // migrate into sessionStorage if available
        try {
          if (storage) {
            storage.setItem(STORAGE_KEYS[key], v);
            window.localStorage.removeItem(STORAGE_KEYS[key]);
          }
        } catch {
          // ignore migration errors
        }
        return v;
      }
    }
  } catch {
    // ignore
  }

  return null;
}

function writeStorageItem(key: StorageKey, value: string) {
  const storage = getStorage();
  if (storage) {
    try { storage.setItem(STORAGE_KEYS[key], value); } catch {}
  } else {
    // As a last resort, try localStorage so callers don't lose session data
    try { if (typeof window !== "undefined" && window.localStorage) window.localStorage.setItem(STORAGE_KEYS[key], value); } catch {}
  }
}

function removeStorageItem(key: StorageKey) {
  const storage = getStorage();
  try { if (storage) storage.removeItem(STORAGE_KEYS[key]); } catch {}
  try { if (typeof window !== "undefined" && window.localStorage) window.localStorage.removeItem(STORAGE_KEYS[key]); } catch {}
}

function authHeaders() {
  const token = readStorageItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export interface PgUser {
  id: number;
  username: string;
  avatar?: string;
  wallet_address?: string;
  created_at: string;
}

export interface BlogPost {
  id: number;
  title: string;
  content: string;
  category: string;
  author: string;
  tags: string[];
  image_url: string;
  created_at: string;
}

export interface Transaction {
  id: number;
  type: "swap" | "buy" | "sell" | "transfer";
  coin_id: string;
  coin_symbol: string;
  amount_usd: number;
  amount_coin: number;
  tx_hash?: string;
  status: "pending" | "confirmed" | "failed";
  created_at: string;
}

export interface Favorite {
  id: number;
  coin_id: string;
  coin_name: string;
  coin_symbol: string;
  added_at: string;
}

// Auth — static, front-end only. The only valid account is the demo account
// above; there is no backend to register or verify against.
export async function pgLogin(
  username: string,
  password: string
): Promise<
  | { success: true; msg: string; data: { token: string; user: PgUser } }
  | { success: false; msg: string }
> {
  if (isDemoCredentials(username, password)) {
    return {
      success: true,
      msg: "Login successful.",
      data: {
        token: DEMO_TOKEN,
        user: {
          id: 1,
          username: DEMO_USERNAME,
          created_at: new Date().toISOString(),
        },
      },
    };
  }

  return {
    success: false,
    msg: "Invalid username or password.",
  };
}

export async function pgMe(): Promise<{ success: boolean; data?: PgUser }> {
  const res = await fetch(`${BASE}/auth/me`, { headers: authHeaders() as HeadersInit });
  return res.json();
}

// Blog
export async function pgGetBlogPosts(
  limit = 10,
  offset = 0,
  category = ""
): Promise<{ success: boolean; data: BlogPost[]; total: number }> {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (category) params.set("category", category);
  const res = await fetch(`${BASE}/blog?${params}`);
  return res.json();
}

export async function pgGetBlogPost(id: number): Promise<{ success: boolean; data: BlogPost; msg?: string }> {
  const res = await fetch(`${BASE}/blog/${id}`);
  return res.json();
}

// Transactions
export async function pgGetTransactions(): Promise<{ success: boolean; data: Transaction[] }> {
  const res = await fetch(`${BASE}/transactions`, { headers: authHeaders() as HeadersInit });
  return res.json();
}

export async function pgCreateTransaction(data: Omit<Transaction, "id" | "status" | "created_at">) {
  const res = await fetch(`${BASE}/transactions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() } as HeadersInit,
    body: JSON.stringify(data),
  });
  return res.json();
}

// Favorites
export async function pgGetFavorites(): Promise<{ success: boolean; data: Favorite[] }> {
  const res = await fetch(`${BASE}/favorites`, { headers: authHeaders() as HeadersInit });
  return res.json();
}

export async function pgAddFavorite(coin_id: string, coin_name: string, coin_symbol: string) {
  const res = await fetch(`${BASE}/favorites`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() } as HeadersInit,
    body: JSON.stringify({ coin_id, coin_name, coin_symbol }),
  });
  return res.json();
}

export async function pgRemoveFavorite(coinId: string) {
  const res = await fetch(`${BASE}/favorites/${coinId}`, {
    method: "DELETE",
    headers: authHeaders() as HeadersInit,
  });
  return res.json();
}

// Helpers
export function getStoredUser(): PgUser | null {
  try {
    const u = readStorageItem("user");
    return u ? JSON.parse(u) : null;
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: PgUser) {
  writeStorageItem("token", token);
  writeStorageItem("user", JSON.stringify(user));

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("novafi-auth-changed", { detail: { loggedIn: true } }));
  }
}

export function clearSession() {
  removeStorageItem("token");
  removeStorageItem("user");

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("novafi-auth-changed", { detail: { loggedIn: false } }));
  }
}
