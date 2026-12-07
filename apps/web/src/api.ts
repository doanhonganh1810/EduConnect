const configuredApi = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');
const API = configuredApi
  ? configuredApi.endsWith('/api') ? configuredApi : `${configuredApi}/api`
  : import.meta.env.DEV ? 'http://localhost:4000/api' : '/api';
export type ApiResult<T> = T;
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('educonnect_token');
  const response = await fetch(`${API}${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers } });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message ?? 'Không thể kết nối máy chủ.');
  return data as T;
}
export const fmtDate = (value?: string) => value ? new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(value)) : '—';
export const fmtTime = (value?: string) => value ? new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit'}).format(new Date(value)) : '';
