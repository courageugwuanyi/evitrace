export const MIN_PASSWORD_LENGTH = 8

type AuthIdentity = { provider?: string | null }

type PasswordCapabilityUser = {
  identities?: AuthIdentity[] | null
  app_metadata?: { providers?: string[] | null } | null
  user_metadata?: Record<string, unknown> | null
} | null | undefined

/** True when the Supabase user has an email/password identity (not SSO-only). */
export function hasEmailPasswordIdentity(
  identities: AuthIdentity[] | null | undefined,
): boolean {
  return (identities ?? []).some((identity) => identity.provider === 'email')
}

/**
 * True when the account can sign in with email + password.
 * Prefer identities, then app_metadata.providers, then our password_set metadata flag
 * (needed because session.user can lag after the first password is added to an SSO account).
 */
export function userHasPasswordLogin(user: PasswordCapabilityUser): boolean {
  if (!user) return false
  if (hasEmailPasswordIdentity(user.identities)) return true

  const providers = user.app_metadata?.providers
  if (Array.isArray(providers) && providers.includes('email')) return true

  return user.user_metadata?.password_set === true
}

/** Returns a validation error message, or null when the password is acceptable. */
export function validatePassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }
  return null
}
