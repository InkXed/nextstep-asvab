import { create } from 'zustand'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'

type Recruiter = Tables<'recruiters'>
type Admin = Tables<'admins'>

interface AuthState {
  user: User | null
  recruiter: Recruiter | null
  admin: Admin | null
  loading: boolean
  error: string | null
  initialize: () => Promise<void>
  loadUserProfile: (user: User) => Promise<void>
  signIn: (email: string, password: string) => Promise<boolean>
  signUp: (email: string, password: string, name: string, inviteToken: string) => Promise<boolean>
  signOut: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  recruiter: null,
  admin: null,
  loading: true,
  error: null,

  initialize: async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (session?.user) await get().loadUserProfile(session.user)
      set({ loading: false })

      supabase.auth.onAuthStateChange(async (event, session) => {
        if (
          (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') &&
          session?.user
        ) {
          const current = get().user
          if (!current || current.id !== session.user.id || (!get().recruiter && !get().admin)) {
            await get().loadUserProfile(session.user)
          }
        } else if (event === 'SIGNED_OUT') {
          set({ user: null, recruiter: null, admin: null })
        }
      })
    } catch (e) {
      set({ loading: false, error: (e as Error).message })
    }
  },

  loadUserProfile: async (user) => {
    set({ user, recruiter: null, admin: null })
    const { data: recruiter } = await supabase
      .from('recruiters')
      .select('*')
      .eq('auth_user_id', user.id)
      .maybeSingle()
    if (recruiter) set({ recruiter })
    const { data: admin } = await supabase
      .from('admins')
      .select('*')
      .eq('auth_user_id', user.id)
      .maybeSingle()
    if (admin) set({ admin })
  },

  signIn: async (email, password) => {
    set({ error: null })
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      set({ error: error.message })
      return false
    }
    return true
  },

  signUp: async (email, password, name, inviteToken) => {
    set({ error: null })
    const { data: invite } = await supabase
      .from('recruiter_invitations')
      .select('*')
      .eq('token', inviteToken)
      .is('used_at', null)
      .gt('expires_at', new Date().toISOString())
      .single()
    if (!invite) {
      set({ error: 'Invalid or expired invitation' })
      return false
    }
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) {
      set({ error: error.message })
      return false
    }
    if (data?.user && !data?.session && data.user.identities?.length === 0) {
      set({ error: 'An account with this email already exists. Please log in instead.' })
      return false
    }
    if (data.user) {
      await supabase.from('recruiters').insert({
        auth_user_id: data.user.id,
        name: name || email.split('@')[0],
        email,
      })
      await supabase
        .from('recruiter_invitations')
        .update({ used_at: new Date().toISOString() })
        .eq('id', invite.id)
    }
    return true
  },

  signOut: async () => {
    await supabase.auth.signOut()
    set({ user: null, recruiter: null, admin: null })
  },
}))
