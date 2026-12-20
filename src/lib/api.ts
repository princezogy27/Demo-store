import supabase from './supabase';

export async function authHeaders(): Promise<Record<string, string>> {
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  const data = await res.json().catch(() => ({}));
  return data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
}

function fail(res: Response, data: Record<string, unknown>): never {
  const msg = typeof data.error === 'string' ? data.error : `Request failed (${res.status})`;
  throw new Error(msg);
}

export async function apiGet<T = unknown>(path: string): Promise<T> {
  const res = await fetch(path, { headers: { ...(await authHeaders()) } });
  const data = await readJson(res);
  if (!res.ok) fail(res, data);
  return data as T;
}

export async function apiPost<T = unknown>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(await authHeaders()) }, body: JSON.stringify(body) });
  const data = await readJson(res);
  if (!res.ok) fail(res, data);
  return data as T;
}

export async function apiPut<T = unknown>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, { method: 'PUT', headers: { 'Content-Type': 'application/json', ...(await authHeaders()) }, body: JSON.stringify(body) });
  const data = await readJson(res);
  if (!res.ok) fail(res, data);
  return data as T;
}

export async function apiDelete<T = unknown>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, { method: 'DELETE', headers: { 'Content-Type': 'application/json', ...(await authHeaders()) }, body: JSON.stringify(body) });
  const data = await readJson(res);
  if (!res.ok) fail(res, data);
  return data as T;
}
