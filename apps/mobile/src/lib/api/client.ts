const API_BASE_URL = 'http://127.0.0.1:8000'.replace(/\/+$/, '')
const ACCESS_TOKEN_KEY = 'kakeibo.access_token'
const REFRESH_TOKEN_KEY = 'kakeibo.refresh_token'
const EXPIRES_AT_KEY = 'kakeibo.expires_at'
const EXPIRY_BUFFER_MS = 30_000

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE'

interface TokenPayload {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
}

type FetchResponseLike = {
  ok: boolean
  status: number
  json(): Promise<unknown>
}

// nitro-mmkv 導入まではメモリ上の簡易ストアを使う（アプリ再起動で再ログインが必要）
const store = new Map<string, string>()

export function getAccessToken(): string | null {
  return store.get(ACCESS_TOKEN_KEY) ?? null
}

function getRefreshToken(): string | null {
  return store.get(REFRESH_TOKEN_KEY) ?? null
}

function getExpiresAt(): number {
  return Number(store.get(EXPIRES_AT_KEY) ?? 0)
}

function saveTokens(payload: TokenPayload) {
  store.set(ACCESS_TOKEN_KEY, payload.access_token)
  store.set(REFRESH_TOKEN_KEY, payload.refresh_token)
  store.set(EXPIRES_AT_KEY, String(Date.now() + payload.expires_in * 1000))
}

export function clearAccessToken() {
  store.delete(ACCESS_TOKEN_KEY)
  store.delete(REFRESH_TOKEN_KEY)
  store.delete(EXPIRES_AT_KEY)
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

let refreshPromise: Promise<void> | null = null

async function refreshTokens(): Promise<void> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) {
    clearAccessToken()
    throw new ApiError(401, '認証が必要です。')
  }
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
  })
  if (!response.ok) {
    clearAccessToken()
    throw new ApiError(401, '認証が必要です。')
  }
  saveTokens((await response.json()) as unknown as TokenPayload)
}

function ensureFreshToken(): Promise<void> {
  const expiresAt = getExpiresAt()
  if (!expiresAt || Date.now() < expiresAt - EXPIRY_BUFFER_MS) return Promise.resolve()
  refreshPromise ??= refreshTokens().finally(() => {
    refreshPromise = null
  })
  return refreshPromise
}

async function parseError(response: FetchResponseLike): Promise<ApiError> {
  let detail = `APIリクエストに失敗しました（${response.status}）。`
  try {
    const payload: unknown = await response.json()
    if (typeof payload === 'object' && payload !== null && 'detail' in payload && typeof payload.detail === 'string') {
      detail = payload.detail
    }
  } catch {
    // JSONでないエラーレスポンスは既定メッセージを使う
  }
  return new ApiError(response.status, detail)
}

async function doFetch<T>(
  path: string,
  options: { method?: HttpMethod; body?: unknown },
  retried: boolean,
): Promise<T> {
  const token = getAccessToken()
  const headers: Record<string, string> = {}
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  })
  if (response.status === 401 && !retried && getRefreshToken()) {
    try {
      await refreshTokens()
    } catch {
      throw new ApiError(401, '認証が必要です。')
    }
    return doFetch(path, options, true)
  }
  if (response.status === 401) {
    clearAccessToken()
    throw new ApiError(401, '認証が必要です。')
  }
  if (!response.ok) throw await parseError(response)
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export async function apiFetch<T>(
  path: string,
  options: { method?: HttpMethod; body?: unknown } = {},
): Promise<T> {
  if (!path.startsWith('/auth/')) await ensureFreshToken()
  return doFetch(path, options, false)
}

export async function login(email: string, password: string): Promise<void> {
  saveTokens((await apiFetch<TokenPayload>('/auth/token', { method: 'POST', body: { email, password } })))
}

export function logout() {
  clearAccessToken()
}
