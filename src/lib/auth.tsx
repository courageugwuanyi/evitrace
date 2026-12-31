// src/lib/auth.tsx
// AuthContext, AuthProvider, and useAuth hook.
// Implements the three-state session machine:
//   loading → authenticated | unauthenticated
//
// DO NOT import from any .server.ts file.
// DO NOT touch index.tsx — this provider is wired in Task 10.

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { toast } from 'sonner'
import { getSafeErrorMessage } from './safe-error-message'
import { supabase } from './supabase'
import type { Database } from './database.types'
import { getCurrentTimeZone } from './datetime'
import { profileRowToAuthUser, type AuthUser } from './api/mappers'
import {
  userHasPasswordLogin,
  MIN_PASSWORD_LENGTH,
  validatePassword,
} from './auth-password'

export {
  hasEmailPasswordIdentity,
  userHasPasswordLogin,
  MIN_PASSWORD_LENGTH,
  validatePassword,
} from './auth-password'

type ProfileUpdate = Database['public']['Tables']['profiles']['Update']
type MirroredSupabaseSession = {
  accessToken: string
  refreshToken: string
  storageKey?: string
  sourceUrl?: string
  syncedAt?: number
}

const AUTH_STATE_CHANGE_EVENT = 'EVITRACE_AUTH_STATE_CHANGE'

// ── Public interface ───────────────────────────────────────────────────────────

export interface AuthCtx {
  user: AuthUser | null
  /** The Supabase auth UUID for the signed-in user. Available whenever user is non-null. */
  userId: string | null
  /** True only while the initial getSession() call is in-flight. */
  loading: boolean
  /** True when the signed-in account can sign in with email + password (legacy). */
  hasPasswordLogin: boolean
  /** True while a recovery link session is waiting for a new password. */
  passwordRecoveryPending: boolean
  /** Legacy password sign-in (kept for any remaining password accounts). */
  signin: (email: string, password: string) => Promise<boolean>
  /** @deprecated Prefer requestMagicLink — password registration removed (D23). */
  signup: (u: AuthUser & { password: string }) => Promise<boolean>
  /** Email sign-in link for signup or sign-in (D23). */
  requestMagicLink: (email: string, intent?: 'signin' | 'signup') => Promise<boolean>
  signout: () => Promise<void>
  /** Session-based profile update. Password ignored (D23 clean cut). */
  updateUser: (patch: Partial<AuthUser>, password?: string) => Promise<boolean>
  /** OAuth helpers — called by SsoButtons. */
  signInWithGoogle: () => Promise<void>
  signInWithMicrosoft: () => Promise<void>
  /** Password-free profile update for OAuth users completing onboarding. */
  completeProfile: (
    patch: Pick<AuthUser, 'currentLevel'> &
      Partial<Pick<AuthUser, 'targetLevel' | 'team' | 'fullName'>>,
  ) => Promise<boolean>
  /**
   * Sends a password reset email for the given address.
   * Always returns true on the client after a safe attempt (avoids account enumeration).
   */
  requestPasswordReset: (email: string) => Promise<boolean>
  /** Adds or replaces the account password while signed in (SSO or email). */
  setAccountPassword: (password: string) => Promise<boolean>
  /** Changes password for accounts that already have email/password login. */
  changeAccountPassword: (currentPassword: string, nextPassword: string) => Promise<boolean>
  /** Completes the forgot-password recovery flow after the email link lands. */
  completePasswordRecovery: (password: string) => Promise<boolean>
  clearPasswordRecovery: () => void
}

export function isProfileComplete(
  user: AuthUser,
  options?: { managerOnboarding?: boolean },
): boolean {
  if (!user.currentLevel?.trim()) return false
  if (options?.managerOnboarding) return true
  return Boolean(user.targetLevel?.trim() && user.team?.trim())
}

// ── Context ───────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthCtx | null>(null)

/** Throws if used outside <AuthProvider>. */
export function useAuth(): AuthCtx {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth() must be used inside <AuthProvider>')
  return ctx
}

// ── Default user_settings for new sign-ups ─────────────────────────────────────

const DEFAULT_NOTIFICATIONS = {
  dailyReminder: true,
  managerApprovals: true,
  weeklyDigest: false,
  browserPush: true,
  extensionPromptTimes: ['16:00'],
  extensionSnoozeMinutes: 15,
  extensionWeekdaysOnly: true,
  extensionTimezone: getCurrentTimeZone(),
}

const DEFAULT_INTEGRATIONS = {
  autoCaptureEvents: true,
  jira: true,
  github: true,
  bitbucket: false,
  slack: false,
  teams: false,
  confluence: false,
  notion: false,
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function getOAuthProviderErrorMessage(message: string, providerLabel: string): string {
  if (/provider is not enabled/i.test(message)) {
    return `${providerLabel} sign-in is not enabled yet. Ask your admin to enable it in Supabase Auth → Providers.`
  }
  if (/pkce code verifier not found/i.test(message)) {
    return `${providerLabel} sign-in expired. Please try again from the same browser.`
  }
  return getSafeErrorMessage({ message }, `${providerLabel} sign-in is unavailable right now.`)
}

function getOAuthRedirectUrl(): string | undefined {
  if (typeof window === 'undefined') return undefined

  const configured = import.meta.env.VITE_OAUTH_REDIRECT_URL as string | undefined
  if (configured?.trim()) return configured.trim()

  return `${window.location.origin}/`
}

function stripOAuthParamsFromUrl(): void {
  if (typeof window === 'undefined') return

  const url = new URL(window.location.href)
  const oauthParams = ['code', 'error', 'error_description', 'error_code']
  let changed = false

  for (const param of oauthParams) {
    if (url.searchParams.has(param)) {
      url.searchParams.delete(param)
      changed = true
    }
  }

  if (!changed) return

  const next = `${url.pathname}${url.search}${url.hash}`
  window.history.replaceState(null, '', next || '/')
}

function hasRecoveryTypeInUrl(): boolean {
  if (typeof window === 'undefined') return false

  const url = new URL(window.location.href)
  if (url.searchParams.get('type') === 'recovery') return true

  const hash = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash
  if (!hash) return false
  return new URLSearchParams(hash).get('type') === 'recovery'
}

async function completeOAuthCallbackIfPresent(): Promise<void> {
  if (typeof window === 'undefined') return

  const url = new URL(window.location.href)
  const oauthError = url.searchParams.get('error')
  const oauthErrorDescription = url.searchParams.get('error_description')
  const code = url.searchParams.get('code')

  if (oauthError) {
    toast.error(
      getSafeErrorMessage(
        { message: oauthErrorDescription ?? oauthError },
        'Google sign-in was cancelled or failed. Please try again.',
      ),
    )
    stripOAuthParamsFromUrl()
    return
  }

  if (!code) return

  const {
    data: { session: existingSession },
  } = await supabase.auth.getSession()
  if (existingSession) {
    stripOAuthParamsFromUrl()
    return
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code)
  stripOAuthParamsFromUrl()

  if (error) {
    toast.error(getOAuthProviderErrorMessage(error.message, 'Sign-in'))
  }
}

function getProfileSeedFromMetadata(metadata: Record<string, unknown> | undefined, email: string) {
  const emailPrefix = (email ?? '').split('@')[0] || 'User'
  const unifiedCurrentLevel =
    readString(metadata?.current_level) ||
    readString(metadata?.currentLevel) ||
    readString(metadata?.job_title) ||
    readString(metadata?.jobTitle)
  const fullName =
    readString(metadata?.full_name) ||
    readString(metadata?.fullName) ||
    emailPrefix ||
    'Unknown'
  return {
    full_name: fullName,
    current_level: unifiedCurrentLevel,
    target_level: readString(metadata?.target_level) || readString(metadata?.targetLevel),
    team: readString(metadata?.team),
    manager: readString(metadata?.manager),
    manager_email: readString(metadata?.manager_email) || readString(metadata?.managerEmail),
    skip_level: readString(metadata?.skip_level) || readString(metadata?.skipLevel) || null,
    job_title: unifiedCurrentLevel || null,
  }
}

function getProfileSeedFromSignupInput(u: AuthUser) {
  const unifiedCurrentLevel = u.currentLevel.trim()
  return {
    full_name: u.fullName.trim(),
    current_level: unifiedCurrentLevel,
    target_level: u.targetLevel.trim(),
    team: u.team.trim(),
    manager: u.manager.trim(),
    manager_email: u.managerEmail.trim(),
    skip_level: u.skipLevel?.trim() ? u.skipLevel.trim() : null,
    job_title: unifiedCurrentLevel || null,
  }
}

// ── Helper: fetch profile row and convert to AuthUser ─────────────────────────

async function fetchProfile(userId: string): Promise<AuthUser | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (error || !data) return null
  return profileRowToAuthUser(data)
}

type SessionUser = {
  id: string
  email?: string | null
  user_metadata?: Record<string, unknown>
}

async function ensureProfileForSession(sessionUser: SessionUser): Promise<AuthUser | null> {
  const existing = await fetchProfile(sessionUser.id)
  if (existing) return existing

  const metadata = (sessionUser.user_metadata ?? {}) as Record<string, unknown>
  const seeded = getProfileSeedFromMetadata(metadata, sessionUser.email ?? '')

  await supabase.from('profiles').insert({
    id: sessionUser.id,
    full_name: seeded.full_name,
    email: sessionUser.email ?? '',
    current_level: seeded.current_level,
    target_level: seeded.target_level,
    team: seeded.team,
    manager: seeded.manager,
    manager_email: seeded.manager_email,
    skip_level: seeded.skip_level,
    job_title: seeded.job_title,
  })

  const { data: existingSettings } = await supabase
    .from('user_settings')
    .select('id')
    .eq('user_id', sessionUser.id)
    .maybeSingle()

  if (!existingSettings) {
    await supabase.from('user_settings').insert({
      user_id: sessionUser.id,
      notifications: DEFAULT_NOTIFICATIONS,
      integrations: DEFAULT_INTEGRATIONS,
    })
  }

  return fetchProfile(sessionUser.id)
}

function getChromeApi() {
  return (globalThis as typeof globalThis & { chrome?: any }).chrome
}

type BridgeSessionPayload = {
  access_token: string
  refresh_token: string
} | null

function toBridgeSessionPayload(session: unknown): BridgeSessionPayload {
  if (!session || typeof session !== 'object') return null
  const candidate = session as Record<string, unknown>
  const accessToken = candidate.access_token
  const refreshToken = candidate.refresh_token
  if (typeof accessToken !== 'string' || typeof refreshToken !== 'string') return null
  if (!accessToken.trim() || !refreshToken.trim()) return null
  return {
    access_token: accessToken,
    refresh_token: refreshToken,
  }
}

function broadcastAuthStateChangeToBridge(event: string, session: unknown): void {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return
  const payload = toBridgeSessionPayload(session)
  window.dispatchEvent(
    new CustomEvent(AUTH_STATE_CHANGE_EVENT, {
      detail: {
        type: 'AUTH_STATE_CHANGE',
        event,
        session: payload,
      },
    }),
  )
}

function normalizeMirroredSession(value: unknown): MirroredSupabaseSession | null {
  if (!value || typeof value !== 'object') return null
  const session = value as Record<string, unknown>

  const accessToken =
    typeof session.accessToken === 'string'
      ? session.accessToken
      : typeof session.access_token === 'string'
        ? session.access_token
        : null
  const refreshToken =
    typeof session.refreshToken === 'string'
      ? session.refreshToken
      : typeof session.refresh_token === 'string'
        ? session.refresh_token
        : null

  if (!accessToken || !refreshToken) return null

  return {
    accessToken,
    refreshToken,
    storageKey: typeof session.storageKey === 'string' ? session.storageKey : undefined,
    sourceUrl: typeof session.sourceUrl === 'string' ? session.sourceUrl : undefined,
    syncedAt: typeof session.syncedAt === 'number' ? session.syncedAt : undefined,
  }
}

async function readMirroredSessionFromChromeStorage(): Promise<MirroredSupabaseSession | null> {
  const chromeApi = getChromeApi()
  if (!chromeApi?.storage?.local) return null

  return await new Promise((resolve) => {
    chromeApi.storage.local.get(['evitrace_supabase_session'], (stored: Record<string, unknown>) => {
      resolve(normalizeMirroredSession(stored?.evitrace_supabase_session))
    })
  })
}

async function requestSessionSyncFromWebAppTab(): Promise<void> {
  const chromeApi = getChromeApi()
  if (!chromeApi?.runtime?.sendMessage) return

  await new Promise<void>((resolve) => {
    chromeApi.runtime.sendMessage({ type: 'SYNC_SUPABASE_SESSION', source: 'auth_provider' }, () => {
      resolve()
    })
  })
}

// ── Provider ──────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [hasPasswordLogin, setHasPasswordLogin] = useState(false)
  const [passwordRecoveryPending, setPasswordRecoveryPending] = useState(false)

  // Prevent double-subscription in React StrictMode dev double-invocation
  const subscriptionRef = useRef<{ unsubscribe: () => void } | null>(null)

  const refreshPasswordLoginState = useCallback(async (): Promise<boolean> => {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser()
    const next = userHasPasswordLogin(authUser)
    setHasPasswordLogin(next)
    return next
  }, [])

  useEffect(() => {
    let cancelled = false

    // ── Step 1: OAuth callback, then hydrate from existing session ───────────
    void completeOAuthCallbackIfPresent().then(async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (cancelled) return

      let activeSession = session
      if (!activeSession) {
        await requestSessionSyncFromWebAppTab()
        const mirrored = await readMirroredSessionFromChromeStorage()
        if (mirrored) {
          const { data: hydrated, error } = await supabase.auth.setSession({
            access_token: mirrored.accessToken,
            refresh_token: mirrored.refreshToken,
          })
          if (!error) {
            activeSession = hydrated.session
          }
        }
      }

      if (activeSession?.user) {
        const profile = await ensureProfileForSession(activeSession.user)
        if (!cancelled) {
          setUser(profile)
          setUserId(activeSession.user.id)
          // Prefer getUser() — session.user identities can lag after password is added.
          await refreshPasswordLoginState()
          if (hasRecoveryTypeInUrl()) {
            setPasswordRecoveryPending(true)
          }
        }
      }

      if (!cancelled) setLoading(false)
    })

    // ── Step 2: subscribe to future auth state changes ──────────────────────
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        broadcastAuthStateChangeToBridge(event, session)

        if (event === 'PASSWORD_RECOVERY') {
          setPasswordRecoveryPending(true)
          if (session?.user) {
            setUserId(session.user.id)
            await refreshPasswordLoginState()
            const profile = await ensureProfileForSession(session.user)
            setUser(profile)
          }
          return
        }

        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
          if (!session?.user) return
          const profile = await ensureProfileForSession(session.user)
          setUser(profile)
          setUserId(session.user.id)
          await refreshPasswordLoginState()
        } else if (event === 'SIGNED_OUT') {
          setUser(null)
          setUserId(null)
          setHasPasswordLogin(false)
          setPasswordRecoveryPending(false)
        }
      },
    )

    subscriptionRef.current = subscription

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [refreshPasswordLoginState])

  // ── signin ────────────────────────────────────────────────────────────────

  const signin = useCallback(async (email: string, password: string): Promise<boolean> => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      toast.error(getSafeErrorMessage(error, 'Unable to sign in right now.'))
      return false
    }

    // Self-heal first-login-after-verification cases where signup had no session
    // and profile/settings rows were not created yet.
    const { data: existingProfile, error: profileLookupError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle()

    if (profileLookupError) {
      toast.error(getSafeErrorMessage(profileLookupError, 'Unable to load your profile right now.'))
      return false
    }

    if (!existingProfile) {
      const metadata = (data.user.user_metadata ?? {}) as Record<string, unknown>
      const seeded = getProfileSeedFromMetadata(metadata, data.user.email ?? email)

      const { error: insertProfileError } = await supabase.from('profiles').insert({
        id: data.user.id,
        full_name: seeded.full_name,
        email: data.user.email ?? email,
        current_level: seeded.current_level,
        target_level: seeded.target_level,
        team: seeded.team,
        manager: seeded.manager,
        manager_email: seeded.manager_email,
        skip_level: seeded.skip_level,
        job_title: seeded.job_title,
      })
      if (insertProfileError) {
        toast.error(getSafeErrorMessage(insertProfileError, 'Unable to create your profile right now.'))
        return false
      }
    }

    const { data: existingSettings, error: settingsLookupError } = await supabase
      .from('user_settings')
      .select('id')
      .eq('user_id', data.user.id)
      .maybeSingle()

    if (settingsLookupError) {
      toast.error(getSafeErrorMessage(settingsLookupError, 'Unable to load your settings right now.'))
      return false
    }

    if (!existingSettings) {
      const { error: insertSettingsError } = await supabase.from('user_settings').insert({
        user_id: data.user.id,
        notifications: DEFAULT_NOTIFICATIONS,
        integrations: DEFAULT_INTEGRATIONS,
      })
      if (insertSettingsError) {
        toast.error(getSafeErrorMessage(insertSettingsError, 'Unable to create your settings right now.'))
        return false
      }
    }

    const profile = await fetchProfile(data.user.id)
    setUser(profile)
    setUserId(data.user.id)
    return true
  }, [])

  // ── signup ────────────────────────────────────────────────────────────────

  const signup = useCallback(
    async (u: AuthUser & { password: string }): Promise<boolean> => {
      const seededProfile = getProfileSeedFromSignupInput(u)
      const { data, error } = await supabase.auth.signUp({
        email: u.email,
        password: u.password,
        options: {
          data: {
            full_name: seededProfile.full_name,
            current_level: seededProfile.current_level,
            target_level: seededProfile.target_level,
            team: seededProfile.team,
            manager: seededProfile.manager,
            manager_email: seededProfile.manager_email,
            skip_level: seededProfile.skip_level,
            job_title: seededProfile.job_title,
          },
        },
      })

      if (error) {
        const alreadyRegistered = /already|registered|exists/i.test(error.message)
        toast.error(
          alreadyRegistered
            ? 'An account with this email already exists. Sign in with Google or Microsoft, or use Forgot password to add email login.'
            : getSafeErrorMessage(error, 'Unable to sign up right now.'),
        )
        return false
      }

      // Email confirmation required — no session yet
      if (data.user && !data.session) {
        toast.success('Check your inbox to confirm your email address.')
        return true
      }

      if (data.user && data.session) {
        // Insert profiles row
        await supabase.from('profiles').insert({
          id: data.user.id,
          full_name: seededProfile.full_name,
          email: u.email,
          current_level: seededProfile.current_level,
          target_level: seededProfile.target_level,
          team: seededProfile.team,
          manager: seededProfile.manager,
          manager_email: seededProfile.manager_email,
          skip_level: seededProfile.skip_level,
          avatar_url: u.avatarUrl ?? null,
          job_title: seededProfile.job_title,
        })

        // Insert user_settings row with defaults
        await supabase.from('user_settings').insert({
          user_id: data.user.id,
          notifications: DEFAULT_NOTIFICATIONS,
          integrations: DEFAULT_INTEGRATIONS,
        })

        const profile = await fetchProfile(data.user.id)
        setUser(profile)
        setUserId(data.user.id)
      }

      return true
    },
    [],
  )

  // ── signout ───────────────────────────────────────────────────────────────

  const signout = useCallback(async (): Promise<void> => {
    const { error } = await supabase.auth.signOut()
    if (error) console.error('[auth] signOut error:', error.message)
    setUser(null)
    setUserId(null)
  }, [])

  // ── updateUser ────────────────────────────────────────────────────────────

  const updateUser = useCallback(
    async (patch: Partial<AuthUser>, _password?: string): Promise<boolean> => {
      if (!user) return false

      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) return false

      // D23: session-based saves for all account types (no password re-auth gate).

      // If email is changing, update it in Supabase Auth
      if (patch.email && patch.email !== user.email) {
        const { error: emailError } = await supabase.auth.updateUser({
          email: patch.email,
        })
        if (emailError) {
          toast.error(getSafeErrorMessage(emailError, 'Unable to update email right now.'))
          return false
        }
      }

      // Map AuthUser patch → profiles columns
      const profilePatch: ProfileUpdate = {}
      if (patch.fullName !== undefined) profilePatch.full_name = patch.fullName
      if (patch.email !== undefined) profilePatch.email = patch.email
      if (patch.currentLevel !== undefined) {
        const unifiedCurrentLevel = patch.currentLevel.trim()
        profilePatch.current_level = unifiedCurrentLevel
        profilePatch.job_title = unifiedCurrentLevel || null
      }
      if (patch.targetLevel !== undefined) profilePatch.target_level = patch.targetLevel
      if (patch.team !== undefined) profilePatch.team = patch.team
      if (patch.manager !== undefined) profilePatch.manager = patch.manager
      if (patch.managerEmail !== undefined) profilePatch.manager_email = patch.managerEmail
      if (patch.skipLevel !== undefined) {
        profilePatch.skip_level = patch.skipLevel?.trim() ? patch.skipLevel.trim() : null
      }
      if (patch.avatarUrl !== undefined) profilePatch.avatar_url = patch.avatarUrl ?? null
      if (patch.jobTitle !== undefined && patch.currentLevel === undefined) {
        const unifiedCurrentLevel = patch.jobTitle.trim()
        profilePatch.current_level = unifiedCurrentLevel
        profilePatch.job_title = unifiedCurrentLevel || null
      }
      if (patch.roleIntent !== undefined) {
        profilePatch.role_intent = patch.roleIntent?.trim() ? patch.roleIntent.trim() : null
      }

      if (Object.keys(profilePatch).length > 0) {
        const { error: updateError } = await supabase
          .from('profiles')
          .update(profilePatch)
          .eq('id', authUser.id)

        if (updateError) {
          toast.error(getSafeErrorMessage(updateError, 'Unable to update profile right now.'))
          return false
        }
      }

      setUser((prev) => (prev ? { ...prev, ...patch } : prev))
      return true
    },
    [user],
  )

  // ── SSO ───────────────────────────────────────────────────────────────────

  const signInWithGoogle = useCallback(async (): Promise<void> => {
    const redirectTo = getOAuthRedirectUrl()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    })
    if (error) {
      toast.error(getOAuthProviderErrorMessage(error.message, 'Google'))
    }
  }, [])

  const signInWithMicrosoft = useCallback(async (): Promise<void> => {
    const redirectTo = getOAuthRedirectUrl()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'azure',
      // Supabase requires Azure to return an email; without this scope Auth fails with
      // "Error getting user email from external provider".
      options: { redirectTo, scopes: 'email openid profile offline_access' },
    })
    if (error) {
      toast.error(getOAuthProviderErrorMessage(error.message, 'Microsoft'))
    }
  }, [])

  const requestMagicLink = useCallback(
    async (email: string, intent: 'signin' | 'signup' = 'signin'): Promise<boolean> => {
      const normalized = email.trim().toLowerCase()
      if (!normalized || !normalized.includes('@')) {
        toast.error('Enter a valid work email.')
        return false
      }

      const redirectTo = getOAuthRedirectUrl()
      const { error } = await supabase.auth.signInWithOtp({
        email: normalized,
        options: {
          emailRedirectTo: redirectTo,
          shouldCreateUser: intent === 'signup' || intent === 'signin',
        },
      })

      if (error) {
        // Common causes: Brevo blocking Supabase's IPs for SMTP keys, or a bad SMTP key or sender.
        console.error('[auth] signInWithOtp failed', {
          message: error.message,
          code: (error as { code?: string }).code,
          status: error.status,
        })
        // A 5xx here is a mail delivery fault on our side, so the raw message is no use to a visitor.
        const fallback =
          'We could not send your sign-in link. Continue with Google or Microsoft, or try again in a few minutes.'
        toast.error(
          (error.status ?? 0) >= 500 ? fallback : getSafeErrorMessage(error, fallback),
        )
        return false
      }

      toast.success('Check your email for a sign-in link.')
      return true
    },
    [],
  )

  // ── Password linking / recovery ───────────────────────────────────────────

  const requestPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    const normalized = email.trim().toLowerCase()
    if (!normalized) {
      toast.error('Enter the email address for your account.')
      return false
    }

    const redirectTo = getOAuthRedirectUrl()
    const { error } = await supabase.auth.resetPasswordForEmail(normalized, {
      redirectTo,
    })

    // Always present the same success UX so callers cannot probe account existence.
    if (error) {
      console.error('[auth] resetPasswordForEmail error:', error.message)
    }
    toast.success('If an account exists for that email, we sent a password reset link.')
    return true
  }, [])

  const setAccountPassword = useCallback(async (password: string): Promise<boolean> => {
    const validationError = validatePassword(password)
    if (validationError) {
      toast.error(validationError)
      return false
    }

    const { error } = await supabase.auth.updateUser({
      password,
      data: { password_set: true },
    })
    if (error) {
      toast.error(getSafeErrorMessage(error, 'Unable to set your password right now.'))
      return false
    }

    setHasPasswordLogin(true)
    await refreshPasswordLoginState()
    setHasPasswordLogin(true)
    toast.success('Password saved. You can sign in with email and password next time.')
    return true
  }, [refreshPasswordLoginState])

  const changeAccountPassword = useCallback(
    async (currentPassword: string, nextPassword: string): Promise<boolean> => {
      if (!user) return false

      const validationError = validatePassword(nextPassword)
      if (validationError) {
        toast.error(validationError)
        return false
      }

      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      })
      if (verifyError) {
        toast.error('Current password is incorrect.')
        return false
      }

      const { error } = await supabase.auth.updateUser({
        password: nextPassword,
        data: { password_set: true },
      })
      if (error) {
        toast.error(getSafeErrorMessage(error, 'Unable to change your password right now.'))
        return false
      }

      setHasPasswordLogin(true)
      await refreshPasswordLoginState()
      setHasPasswordLogin(true)
      toast.success('Password updated.')
      return true
    },
    [refreshPasswordLoginState, user],
  )

  const completePasswordRecovery = useCallback(
    async (password: string): Promise<boolean> => {
      const validationError = validatePassword(password)
      if (validationError) {
        toast.error(validationError)
        return false
      }

      const { error } = await supabase.auth.updateUser({
        password,
        data: { password_set: true },
      })
      if (error) {
        toast.error(getSafeErrorMessage(error, 'Unable to reset your password right now.'))
        return false
      }

      setHasPasswordLogin(true)
      await refreshPasswordLoginState()
      setHasPasswordLogin(true)
      setPasswordRecoveryPending(false)
      toast.success('Password updated. You can sign in with email and password.')
      return true
    },
    [refreshPasswordLoginState],
  )

  const clearPasswordRecovery = useCallback(() => {
    setPasswordRecoveryPending(false)
  }, [])

  // ── completeProfile (OAuth onboarding) ────────────────────────────────────

  const completeProfile = useCallback(
    async (
      patch: Pick<AuthUser, 'currentLevel'> &
        Partial<Pick<AuthUser, 'targetLevel' | 'team' | 'fullName'>>,
    ): Promise<boolean> => {
      if (!userId) return false

      const unifiedCurrentLevel = patch.currentLevel.trim()
      const profilePatch: ProfileUpdate = {
        current_level: unifiedCurrentLevel,
        job_title: unifiedCurrentLevel || null,
      }
      if (patch.targetLevel !== undefined) profilePatch.target_level = patch.targetLevel.trim()
      if (patch.team !== undefined) profilePatch.team = patch.team.trim()
      if (patch.fullName !== undefined) profilePatch.full_name = patch.fullName.trim()

      const { error: updateError } = await supabase
        .from('profiles')
        .update(profilePatch)
        .eq('id', userId)

      if (updateError) {
        toast.error(getSafeErrorMessage(updateError, 'Unable to save your profile right now.'))
        return false
      }

      const profile = await fetchProfile(userId)
      setUser(profile)
      return true
    },
    [userId],
  )

  // ── Render ────────────────────────────────────────────────────────────────

  const value: AuthCtx = {
    user,
    userId,
    loading,
    hasPasswordLogin,
    passwordRecoveryPending,
    signin,
    signup,
    requestMagicLink,
    signout,
    updateUser,
    signInWithGoogle,
    signInWithMicrosoft,
    completeProfile,
    requestPasswordReset,
    setAccountPassword,
    changeAccountPassword,
    completePasswordRecovery,
    clearPasswordRecovery,
  }

  return (
    <AuthContext.Provider value={value}>
      {/* Children are always rendered so consumers can decide what to show while
          the initial session check is in flight. This is required for server-side
          rendering of the public landing page (crawlable SEO content). Each
          consumer (AppGate, ExtensionPopup) handles its own `loading` state. */}
      {children}
    </AuthContext.Provider>
  )
}
