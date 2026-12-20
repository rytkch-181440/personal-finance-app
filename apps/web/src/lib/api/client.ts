const API_BASE_URL = (
  import.meta.env.PUBLIC_API_BASE_URL ??
  import.meta.env.VITE_API_BASE_URL ??
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const ACCESS_TOKEN_KEY = "kakeibo.access_token";
const REFRESH_TOKEN_KEY = "kakeibo.refresh_token";
const EXPIRES_AT_KEY = "kakeibo.expires_at";

// アクセストークン期限切れの30秒前からリフレッシュする
const EXPIRY_BUFFER_MS = 30_000;

interface TokenPayload {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(REFRESH_TOKEN_KEY);
}

function getExpiresAt(): number {
  if (typeof window === "undefined") return 0;
  return Number(window.localStorage.getItem(EXPIRES_AT_KEY) ?? 0);
}

function saveTokens(payload: TokenPayload) {
  window.localStorage.setItem(ACCESS_TOKEN_KEY, payload.access_token);
  window.localStorage.setItem(REFRESH_TOKEN_KEY, payload.refresh_token);
  window.localStorage.setItem(
    EXPIRES_AT_KEY,
    String(Date.now() + payload.expires_in * 1000),
  );
}

export function clearAccessToken() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  window.localStorage.removeItem(EXPIRES_AT_KEY);
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function redirectToLogin() {
  if (typeof window !== "undefined" && window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
}

async function parseError(response: Response): Promise<ApiError> {
  let detail = `APIリクエストに失敗しました（${response.status}）。`;
  try {
    const payload: unknown = await response.json();
    if (
      typeof payload === "object" &&
      payload !== null &&
      "detail" in payload &&
      typeof payload.detail === "string"
    ) {
      detail = payload.detail;
    }
  } catch {
    // JSONでないレスポンスはデフォルトメッセージを使う
  }
  return new ApiError(response.status, detail);
}

let refreshPromise: Promise<void> | null = null;

async function refreshTokens(): Promise<void> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    clearAccessToken();
    redirectToLogin();
    throw new ApiError(401, "認証が必要です。");
  }
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  if (!response.ok) {
    clearAccessToken();
    redirectToLogin();
    throw new ApiError(401, "認証が必要です。");
  }
  saveTokens((await response.json()) as TokenPayload);
}

// 期限切れ間近ならリフレッシュ。並行リクエストは1回にまとめる
function ensureFreshToken(): Promise<void> {
  const expiresAt = getExpiresAt();
  if (!expiresAt || Date.now() < expiresAt - EXPIRY_BUFFER_MS) {
    return Promise.resolve();
  }
  refreshPromise ??= refreshTokens().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

async function doFetch<T>(
  path: string,
  options: { method?: string; body?: unknown },
  retried: boolean,
): Promise<T> {
  const token = getAccessToken();
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 401 && !retried && getRefreshToken()) {
    try {
      await refreshTokens();
    } catch {
      throw new ApiError(401, "認証が必要です。");
    }
    return doFetch(path, options, true);
  }
  if (response.status === 401) {
    clearAccessToken();
    redirectToLogin();
    throw new ApiError(401, "認証が必要です。");
  }
  if (!response.ok) throw await parseError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function apiFetch<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  // 認証系エンドポイントでは期限切れトークンのリフレッシュを行わない
  if (!path.startsWith("/auth/")) await ensureFreshToken();
  return doFetch(path, options, false);
}

export async function login(email: string, password: string): Promise<void> {
  const payload = await apiFetch<TokenPayload>("/auth/token", {
    method: "POST",
    body: { email, password },
  });
  saveTokens(payload);
}

export function logout() {
  clearAccessToken();
  window.location.href = "/login";
}
