const BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1').replace(/\/$/, '');
let token = null; // in memory only (see SECURITY_DESIGN)
let onUnauthorized = () => {};
let onSlow = () => {};
export const setToken = (t) => { token = t; };
export const setHandlers = (h) => { onUnauthorized = h.onUnauthorized; onSlow = h.onSlow; };

export class ApiError extends Error {
  constructor(status, body) { super(body?.error?.message || 'Request failed'); this.status = status; this.code = body?.error?.code; this.details = body?.error?.details; }
}

export async function api(path, { method = 'GET', body, params } = {}) {
  const qs = params ? '?' + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)) : '';
  const attempts = method === 'GET' ? 3 : 1; // never auto-retry writes
  for (let i = 0; i < attempts; i++) {
    const slow = setTimeout(() => onSlow(true), 3000);
    try {
      const res = await fetch(BASE + path + qs, {
        method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      clearTimeout(slow); onSlow(false);
      if (res.status === 204) return null;
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        if (res.status === 401 && token) onUnauthorized();
        throw new ApiError(res.status, json);
      }
      return json;
    } catch (e) {
      clearTimeout(slow); onSlow(false);
      if (e instanceof ApiError || i === attempts - 1) throw e instanceof ApiError ? e : new ApiError(0, { error: { message: 'Cannot reach the server. Please try again.' } });
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
}
