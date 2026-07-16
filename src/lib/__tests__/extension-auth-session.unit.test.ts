import { describe, expect, it } from 'vitest'
import {
  combineCookieChunks,
  decodeSupabaseCookieValue,
  findSupabaseAuthSession,
  findSupabaseAuthSessionInCookieHeader,
  parseCookieHeader,
  parseSupabaseAuthTokenPayload,
} from '../extension-auth-session'

const sampleSession = {
  access_token: 'access-token-value',
  refresh_token: 'refresh-token-value',
  expires_in: 3600,
  token_type: 'bearer',
}

describe('parseSupabaseAuthTokenPayload', () => {
  it('reads direct access/refresh tokens', () => {
    expect(parseSupabaseAuthTokenPayload(JSON.stringify(sampleSession))).toEqual({
      access_token: 'access-token-value',
      refresh_token: 'refresh-token-value',
    })
  })

  it('reads nested currentSession tokens', () => {
    expect(
      parseSupabaseAuthTokenPayload(
        JSON.stringify({ currentSession: sampleSession }),
      ),
    ).toEqual({
      access_token: 'access-token-value',
      refresh_token: 'refresh-token-value',
    })
  })
})

describe('cookie session decoding', () => {
  it('parses plain cookie headers', () => {
    expect(parseCookieHeader('a=1; b=two%20words')).toEqual({
      a: '1',
      b: 'two words',
    })
  })

  it('combines chunked cookie values', () => {
    const cookies = {
      'sb-abc-auth-token.0': 'hello',
      'sb-abc-auth-token.1': '-world',
    }
    expect(combineCookieChunks(cookies, 'sb-abc-auth-token')).toBe('hello-world')
  })

  it('decodes base64url cookie payloads used by @supabase/ssr', () => {
    const json = JSON.stringify(sampleSession)
    const base64url = btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
    const cookieValue = `base64-${base64url}`
    expect(decodeSupabaseCookieValue(cookieValue)).toBe(json)
  })

  it('finds auth tokens from chunked base64 cookies', () => {
    const json = JSON.stringify(sampleSession)
    const base64url = btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
    const cookieValue = `base64-${base64url}`
    // Split into two chunks to mirror SSR cookie chunking.
    const mid = Math.ceil(cookieValue.length / 2)
    const cookieHeader = [
      `sb-demo-auth-token.0=${encodeURIComponent(cookieValue.slice(0, mid))}`,
      `sb-demo-auth-token.1=${encodeURIComponent(cookieValue.slice(mid))}`,
    ].join('; ')

    expect(findSupabaseAuthSessionInCookieHeader(cookieHeader)).toEqual({
      access_token: 'access-token-value',
      refresh_token: 'refresh-token-value',
      storage_key: 'sb-demo-auth-token',
    })
  })
})

describe('findSupabaseAuthSession', () => {
  it('prefers localStorage when present', () => {
    const result = findSupabaseAuthSession({
      localStorageEntries: [
        { key: 'sb-demo-auth-token', value: JSON.stringify(sampleSession) },
      ],
      cookieHeader: '',
    })
    expect(result).toEqual({
      access_token: 'access-token-value',
      refresh_token: 'refresh-token-value',
      storage_key: 'sb-demo-auth-token',
    })
  })

  it('falls back to cookies when localStorage is empty', () => {
    const json = JSON.stringify(sampleSession)
    const base64url = btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
    const result = findSupabaseAuthSession({
      localStorageEntries: [],
      cookieHeader: `sb-demo-auth-token=${encodeURIComponent(`base64-${base64url}`)}`,
    })
    expect(result).toEqual({
      access_token: 'access-token-value',
      refresh_token: 'refresh-token-value',
      storage_key: 'sb-demo-auth-token',
    })
  })

  it('returns null when neither storage has a session', () => {
    expect(
      findSupabaseAuthSession({
        localStorageEntries: [],
        cookieHeader: 'unrelated=1',
      }),
    ).toBeNull()
  })
})
