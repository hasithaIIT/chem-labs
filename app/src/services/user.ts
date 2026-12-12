import { api, online } from './api';
import { storage } from './storage';

/**
 * Name-only sign-in. The student gives a name before using any section. It is kept on the device and,
 * when a backend is connected, sent once a day so the admin page can count how many people use the app.
 */
export interface User { name: string; syncedOn?: string }
const KEY = 'chemlab.user';

/** 2 to 40 letters in any script (Sinhala, Tamil, English...), with spaces, dots, apostrophes and hyphens. */
export function cleanName(raw: string): string | null {
  const n = raw.trim().replace(/\s+/g, ' ');
  return n.length >= 2 && n.length <= 40 && /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(n) ? n : null;
}

export const getUser = () => storage.get<User>(KEY);

export async function signIn(raw: string): Promise<User> {
  const name = cleanName(raw);
  if (!name) throw new Error('name');
  const u: User = { name };
  await storage.set(KEY, u);
  await sync(u);
  return u;
}

/** Tell the backend this person used the app today (at most once a day). Never blocks the app if offline. */
export async function sync(u: User | null = null): Promise<void> {
  const user = u ?? (await getUser());
  if (!user || !online()) return;
  const today = new Date().toISOString().slice(0, 10);
  if (user.syncedOn === today) return;
  try {
    await api('/api/me/sign-in', { method: 'POST', body: JSON.stringify({ name: user.name }) });
    await storage.set(KEY, { ...user, syncedOn: today });
  } catch { /* tried again next time the app opens */ }
}

export interface UserStats { users: number; newLast7Days: number; activeLast7Days: number; recent: { name: string; firstSeen: string; lastSeen: string | null }[] }
export const userStats = (token: string) => api<UserStats>('/api/admin/users/stats', { headers: { 'X-Admin-Token': token } });
