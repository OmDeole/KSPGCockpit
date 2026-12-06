export type FiveSRole =
  | 'Operator'
  | 'Auditor'
  | 'Area Leader'
  | '5S Champion'
  | 'Plant Head';

export interface AuthUser {
  id: string;
  employeeCode: string;
  username: string;
  fullName: string;
  displayLabel: string;
  email: string;
  role: FiveSRole;
  plantId: string | null;
  zoneId: string | null;
  areaId: string | null;
}

export class ClientApiError extends Error {
  public readonly status: number;
  public readonly code?: string;
  public readonly details?: unknown;

  constructor(status: number, message: string, code?: string, details?: unknown) {
    super(message);
    this.name = 'ClientApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const TOKEN_STORAGE_KEY = 'sfc_5s_auth_token';

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export async function apiRequestWithMeta<T = any, M = PaginationMeta>(
  url: string,
  options: RequestInit = {}
): Promise<{ data: T; meta: M }> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok || (payload && payload.success === false)) {
    const message =
      payload?.error ||
      payload?.detail ||
      `Request failed (${res.status} ${res.statusText})`;
    throw new ClientApiError(res.status, message, payload?.code, payload?.details);
  }

  return {
    data: (payload && 'data' in payload ? payload.data : payload) as T,
    meta: (payload?.meta ?? {}) as M,
  };
}

export async function apiRequest<T = any>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const { data } = await apiRequestWithMeta<T>(url, options);
  return data;
}

export async function loginWithPassword(
  username: string,
  password: string
): Promise<{ token: string; user: AuthUser }> {
  const data = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  setAuthToken(data.token);
  return data;
}

export async function logoutSession(): Promise<void> {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } finally {
    setAuthToken(null);
  }
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  return apiRequest<AuthUser>('/api/auth/me');
}
