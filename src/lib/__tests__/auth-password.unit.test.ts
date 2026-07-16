import { describe, expect, it } from 'vitest'
import {
  hasEmailPasswordIdentity,
  MIN_PASSWORD_LENGTH,
  userHasPasswordLogin,
  validatePassword,
} from '../auth-password'

describe('hasEmailPasswordIdentity', () => {
  it('returns false for SSO-only identities', () => {
    expect(
      hasEmailPasswordIdentity([{ provider: 'google' }, { provider: 'azure' }]),
    ).toBe(false)
  })

  it('returns true when an email identity is present', () => {
    expect(
      hasEmailPasswordIdentity([{ provider: 'google' }, { provider: 'email' }]),
    ).toBe(true)
  })

  it('returns false for empty or missing identities', () => {
    expect(hasEmailPasswordIdentity([])).toBe(false)
    expect(hasEmailPasswordIdentity(null)).toBe(false)
    expect(hasEmailPasswordIdentity(undefined)).toBe(false)
  })
})

describe('userHasPasswordLogin', () => {
  it('returns true from email identity', () => {
    expect(
      userHasPasswordLogin({
        identities: [{ provider: 'google' }, { provider: 'email' }],
      }),
    ).toBe(true)
  })

  it('returns true from app_metadata.providers when identities lag', () => {
    expect(
      userHasPasswordLogin({
        identities: [{ provider: 'google' }],
        app_metadata: { providers: ['google', 'email'] },
      }),
    ).toBe(true)
  })

  it('returns true from password_set metadata after SSO password create', () => {
    expect(
      userHasPasswordLogin({
        identities: [{ provider: 'google' }],
        app_metadata: { providers: ['google'] },
        user_metadata: { password_set: true },
      }),
    ).toBe(true)
  })

  it('returns false for SSO-only users without password_set', () => {
    expect(
      userHasPasswordLogin({
        identities: [{ provider: 'google' }],
        app_metadata: { providers: ['google'] },
        user_metadata: {},
      }),
    ).toBe(false)
  })
})

describe('validatePassword', () => {
  it(`rejects passwords shorter than ${MIN_PASSWORD_LENGTH}`, () => {
    expect(validatePassword('short')).toBe(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    )
  })

  it('accepts passwords that meet the minimum length', () => {
    expect(validatePassword('longenough')).toBeNull()
  })
})
