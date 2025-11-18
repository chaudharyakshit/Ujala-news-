import { api } from './api';

export type AuthUser = { id: string; name: string; email: string; role: 'user' | 'admin' };

const TOKEN_KEY = 'auth:token';
const USER_KEY = 'auth:user';

export function getToken(): string | null {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(token: string) {
  try { localStorage.setItem(TOKEN_KEY, token); } catch {}
}
export function clearToken() {
  try { localStorage.removeItem(TOKEN_KEY); } catch {}
}
export function getUser(): AuthUser | null {
  try { const u = localStorage.getItem(USER_KEY); return u ? JSON.parse(u) as AuthUser : null; } catch { return null; }
}
export function setUser(u: AuthUser) {
  try { localStorage.setItem(USER_KEY, JSON.stringify(u)); } catch {}
}
export function clearUser() {
  try { localStorage.removeItem(USER_KEY); } catch {}
}

export async function fetchMe(): Promise<AuthUser | null> {
  try {
    const res = await api.get('/auth/me');
    const me = res.data?.user as { id: string; email: string; role: 'user'|'admin' } | undefined;
    if (!me) return null;
    const current = getUser();
    const merged: AuthUser = { id: me.id, email: me.email, role: me.role, name: current?.name || me.email.split('@')[0] };
    setUser(merged);
    return merged;
  } catch {
    return null;
  }
}

export function logout() {
  clearToken();
  clearUser();
}
