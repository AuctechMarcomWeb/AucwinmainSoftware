/**
/**
 * AucWin CRM — HTTP client
 *
 * Multi-tenant: every request carries  x-workspace-id: <subdomain>
 * so the backend knows which company's database to use.
 *
 * Workspace subdomain is resolved in this priority:
 *   1. URL subdomain  — aucwin-crm.localhost:5173  → "aucwin-crm"
 *   2. localStorage   — set by AutoLogin or manual setWorkspace()
 */

export const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "") || "http://localhost:5000";

// ── Storage keys ──────────────────────────────────────────────────────────────
const TOKEN_KEY     = "aucwin.token";
const WORKSPACE_KEY = "aucwin.workspace"; // subdomain, e.g. "acme-crm"

const tokenListeners     = new Set();
const workspaceListeners = new Set();

// ── Token helpers ─────────────────────────────────────────────────────────────
export function getToken() {
  try { 
    const token = localStorage.getItem(TOKEN_KEY);
    console.log('🔑 getToken:', token ? `${token.substring(0, 20)}...` : 'null');
    return token;
  } catch { return null; }
}
export function setToken(token) {
  console.log('🔑 setToken called:', token ? `${token.substring(0, 20)}...` : 'null');
  try { 
    token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY); 
    console.log('✅ Token saved to localStorage');
  } catch (err) {
    console.error('❌ Failed to save token:', err);
  }
  console.log('📢 Notifying', tokenListeners.size, 'token listeners');
  tokenListeners.forEach((fn) => fn(token));
}
export function onTokenChange(fn) { tokenListeners.add(fn); return () => tokenListeners.delete(fn); }

// ── Workspace helpers ─────────────────────────────────────────────────────────

/** Extract subdomain from current URL — e.g. aucwin-crm.localhost → "aucwin-crm" */
function subdomainFromUrl() {
  try {
    const host = window.location.hostname; // e.g. "aucwin-crm.localhost" or "acme.aucwin.com"
    
    // Plain hostname with no dots - no subdomain
    if (!host.includes(".")) return "";
    
    const parts = host.split(".");
    
    // For localhost: subdomain.localhost → return "subdomain"
    if (parts[parts.length - 1] === "localhost") {
      return parts.length > 1 ? parts[0] : "";
    }
    
    // For regular domains: subdomain.example.com → return "subdomain"
    // But ignore common non-workspace prefixes
    const sub = parts[0];
    if (["www", "app", "admin", "api", "localhost"].includes(sub)) return "";
    
    // If domain has 3+ parts, first part is the subdomain
    if (parts.length >= 3) {
      return sub;
    }
    
    return "";
  } catch { 
    return ""; 
  }
}

export function getWorkspace() {
  // URL subdomain takes priority over localStorage
  const urlSub = subdomainFromUrl();
  const storedSub = localStorage.getItem(WORKSPACE_KEY) ?? "";
  const workspace = urlSub || storedSub;
  console.log('🏢 getWorkspace:', { urlSub, storedSub, resolved: workspace });
  return workspace;
}
export function setWorkspace(subdomain) {
  console.log('🏢 setWorkspace called:', subdomain);
  try { 
    subdomain ? localStorage.setItem(WORKSPACE_KEY, subdomain) : localStorage.removeItem(WORKSPACE_KEY); 
    console.log('✅ Workspace saved to localStorage');
  } catch (err) {
    console.error('❌ Failed to save workspace:', err);
  }
  console.log('📢 Notifying', workspaceListeners.size, 'workspace listeners');
  workspaceListeners.forEach((fn) => fn(subdomain));
}
export function onWorkspaceChange(fn) { workspaceListeners.add(fn); return () => workspaceListeners.delete(fn); }

// ── Error class ───────────────────────────────────────────────────────────────
export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code   = code;
  }
}

// ── Core request ─────────────────────────────────────────────────────────────
/**
 * request("GET", "/api/leads", { query, body }) → parsed JSON
 * Throws ApiError on non-2xx.
 */
export async function request(method, path, { query, body, form } = {}) {
  let url = API_URL + path;
  if (query) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(query))
      if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
    const s = qs.toString();
    if (s) url += (url.includes("?") ? "&" : "?") + s;
  }

  const headers = {};
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  // ── Multi-tenant: send workspace subdomain ────────────────────────────────
  const workspace = getWorkspace();
  if (workspace) headers["x-workspace-id"] = workspace;

  console.log(`🌐 ${method} ${path}`, { workspace, hasToken: !!token });

  if (body !== undefined && !form) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: form ? form : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    console.error('❌ Network error:', err);
    throw new ApiError("Cannot reach the server. Check your internet connection.", 0, "network");
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }

  if (!res.ok) {
    console.error(`❌ Request failed (${res.status}):`, path, data);
    // Backend now wraps errors in { statusCode, success, message }
    const msg = (data && (data.message || data.error)) || `Request failed (${res.status})`;
    // Session expired → sign out everywhere (but NOT on /api/auth/login itself)
    if (res.status === 401 && token && path !== "/api/auth/login") {
      console.error('❌ 401 Unauthorized - clearing token');
      setToken(null);
    }
    throw new ApiError(msg, res.status, data && (data.code || data.reason));
  }

  console.log(`✅ ${method} ${path} success`);

  // Backend wraps success in { statusCode, success, data, message }
  // Unwrap transparently so callers stay unchanged
  if (data && typeof data === "object" && "success" in data && "data" in data) {
    return data.data ?? data;
  }
  return data;
}

// ── Shorthand methods ─────────────────────────────────────────────────────────
export const http = {
  get:    (path, query)       => request("GET",    path, { query }),
  post:   (path, body)        => request("POST",   path, { body: body ?? {} }),
  patch:  (path, body)        => request("PATCH",  path, { body: body ?? {} }),
  put:    (path, body)        => request("PUT",    path, { body: body ?? {} }),
  del:    (path, body)        => request("DELETE", path, body !== undefined ? { body } : {}),
  upload: (path, form, query) => request("POST",   path, { form, query }),
};

// ── Error helper ──────────────────────────────────────────────────────────────
export function errMsg(e) {
  if (!e)              return "Unknown error";
  if (typeof e === "string") return e;
  if (e.status === 403 && !e.message) return "You do not have permission to do that.";
  return e.message || "Something went wrong";
}
