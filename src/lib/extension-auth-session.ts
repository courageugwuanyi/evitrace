/**
 * Pure helpers for reading Supabase auth sessions from the web app.
 * The web client uses @supabase/ssr cookie storage (often base64url-chunked),
 * while older bridge code only scanned localStorage.
 */

export type ExtensionAuthTokens = {
  access_token: string
  refresh_token: string
  storage_key?: string
}

const SUPABASE_AUTH_KEY_PATTERN = /^sb-.*-auth-token$/i
const SUPABASE_AUTH_CHUNK_PATTERN = /^(sb-.*-auth-token)(?:\.(\d+))?$/i
const BASE64_PREFIX = 'base64-'

export const parseCookieHeader = (cookieHeader: string): Record<string, string> => {
  const cookies: Record<string, string> = {}
  if (!cookieHeader) return cookies

  for (const part of cookieHeader.split(';')) {
    const separatorIndex = part.indexOf('=')
    if (separatorIndex <= 0) continue
    const name = part.slice(0, separatorIndex).trim()
    const rawValue = part.slice(separatorIndex + 1).trim()
    if (!name) continue
    try {
      cookies[name] = decodeURIComponent(rawValue)
    } catch {
      cookies[name] = rawValue
    }
  }

  return cookies
}

export const stringFromBase64Url = (value: string): string => {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export const decodeSupabaseCookieValue = (value: string): string | null => {
  if (!value) return null
  if (!value.startsWith(BASE64_PREFIX)) return value

  let decoded: string
  try {
    decoded = stringFromBase64Url(value.slice(BASE64_PREFIX.length))
  } catch {
    return null
  }

  try {
    JSON.parse(decoded)
  } catch {
    return null
  }

  return decoded
}

export const combineCookieChunks = (
  cookies: Record<string, string>,
  storageKey: string,
): string | null => {
  if (Object.prototype.hasOwnProperty.call(cookies, storageKey)) {
    const single = cookies[storageKey]
    if (typeof single === 'string' && single.length > 0) return single
  }

  const parts: string[] = []
  for (let index = 0; ; index += 1) {
    const chunkName = `${storageKey}.${index}`
    if (!Object.prototype.hasOwnProperty.call(cookies, chunkName)) break
    const chunk = cookies[chunkName]
    if (typeof chunk !== 'string' || chunk.length === 0) break
    parts.push(chunk)
  }

  return parts.length > 0 ? parts.join('') : null
}

export const listSupabaseAuthStorageKeys = (names: string[]): string[] => {
  const keys = new Set<string>()
  for (const name of names) {
    const match = name.match(SUPABASE_AUTH_CHUNK_PATTERN)
    if (match?.[1]) keys.add(match[1])
  }
  return [...keys]
}

export const parseSupabaseAuthTokenPayload = (rawValue: string): ExtensionAuthTokens | null => {
  if (typeof rawValue !== 'string' || rawValue.trim().length === 0) return null

  let parsed: unknown
  try {
    parsed = JSON.parse(rawValue)
  } catch {
    return null
  }

  if (!parsed || typeof parsed !== 'object') return null
  const record = parsed as Record<string, unknown>

  const directAccessToken = record.access_token
  const directRefreshToken = record.refresh_token
  if (typeof directAccessToken === 'string' && typeof directRefreshToken === 'string') {
    if (directAccessToken.trim() && directRefreshToken.trim()) {
      return { access_token: directAccessToken, refresh_token: directRefreshToken }
    }
  }

  const nested =
    record.currentSession && typeof record.currentSession === 'object'
      ? (record.currentSession as Record<string, unknown>)
      : record.session && typeof record.session === 'object'
        ? (record.session as Record<string, unknown>)
        : null

  const nestedAccessToken = nested?.access_token
  const nestedRefreshToken = nested?.refresh_token
  if (typeof nestedAccessToken === 'string' && typeof nestedRefreshToken === 'string') {
    if (nestedAccessToken.trim() && nestedRefreshToken.trim()) {
      return { access_token: nestedAccessToken, refresh_token: nestedRefreshToken }
    }
  }

  return null
}

export const findSupabaseAuthSessionInLocalStorage = (
  entries: Array<{ key: string; value: string }>,
): ExtensionAuthTokens | null => {
  for (const entry of entries) {
    if (!SUPABASE_AUTH_KEY_PATTERN.test(entry.key)) continue
    const tokens = parseSupabaseAuthTokenPayload(entry.value)
    if (!tokens) continue
    return { ...tokens, storage_key: entry.key }
  }
  return null
}

export const findSupabaseAuthSessionInCookieHeader = (
  cookieHeader: string,
): ExtensionAuthTokens | null => {
  const cookies = parseCookieHeader(cookieHeader)
  const storageKeys = listSupabaseAuthStorageKeys(Object.keys(cookies))

  for (const storageKey of storageKeys) {
    const combined = combineCookieChunks(cookies, storageKey)
    if (!combined) continue
    const decoded = decodeSupabaseCookieValue(combined)
    if (!decoded) continue
    const tokens = parseSupabaseAuthTokenPayload(decoded)
    if (!tokens) continue
    return { ...tokens, storage_key: storageKey }
  }

  return null
}

export const findSupabaseAuthSession = (input: {
  localStorageEntries?: Array<{ key: string; value: string }>
  cookieHeader?: string
}): ExtensionAuthTokens | null => {
  const fromLocalStorage = findSupabaseAuthSessionInLocalStorage(input.localStorageEntries ?? [])
  if (fromLocalStorage) return fromLocalStorage
  return findSupabaseAuthSessionInCookieHeader(input.cookieHeader ?? '')
}
