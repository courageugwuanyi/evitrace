// src/lib/supabase.ts
// Supabase client singleton — safe to import in client-side code.
// Does NOT import from any .server.ts file.

import { createBrowserClient } from '@supabase/ssr'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!url || url.trim() === '') {
  throw new Error('VITE_SUPABASE_URL is not set')
}
if (!key || key.trim() === '') {
  throw new Error('VITE_SUPABASE_ANON_KEY is not set')
}

const browserAuthOptions = {
  flowType: 'pkce' as const,
  // OAuth callback is handled explicitly in AuthProvider to avoid SSR races.
  detectSessionInUrl: false,
  persistSession: true,
  autoRefreshToken: true,
}

function createAppSupabaseClient(): SupabaseClient<Database> {
  if (typeof window !== 'undefined') {
    return createBrowserClient<Database>(url, key, {
      auth: browserAuthOptions,
    })
  }

  // SSR placeholder: never attempt PKCE exchange or session detection on the server.
  return createClient<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}

export const supabase = createAppSupabaseClient()

export type { Database }
