import { ref } from 'vue'
import { defineStore } from 'pinia'

export interface AuthUser {
  id: string
  username: string
}

export const useAuthStore = defineStore('auth', () => {
  const checked = ref(false)
  const hasUser = ref(true)
  const authenticated = ref(false)
  const user = ref<AuthUser | null>(null)
  const loading = ref(false)

  async function checkStatus(force = false): Promise<boolean> {
    if (checked.value && !force) return authenticated.value
    loading.value = true
    try {
      const res = await fetch('/api/auth/status', {
        credentials: 'include',
        headers: { Accept: 'application/json' },
      })
      if (!res.ok) {
        authenticated.value = false
        user.value = null
        return false
      }
      const data = (await res.json()) as {
        hasUser: boolean
        authenticated: boolean
        user: AuthUser | null
      }
      hasUser.value = data.hasUser
      authenticated.value = data.authenticated
      user.value = data.user
      checked.value = true
      return data.authenticated
    } catch {
      authenticated.value = false
      user.value = null
      return false
    } finally {
      loading.value = false
    }
  }

  async function setupAccount(
    username: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> {
    loading.value = true
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const data = (await res.json().catch(() => ({}))) as { user?: AuthUser; error?: string }
      if (!res.ok) {
        return { ok: false, error: data.error ?? 'Could not create account' }
      }
      hasUser.value = true
      authenticated.value = true
      user.value = data.user ?? null
      checked.value = true
      return { ok: true }
    } catch {
      return { ok: false, error: 'Unable to reach server. Please try again.' }
    } finally {
      loading.value = false
    }
  }

  async function login(
    username: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> {
    loading.value = true
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const data = (await res.json().catch(() => ({}))) as { user?: AuthUser; error?: string }
      if (!res.ok) {
        return { ok: false, error: data.error ?? 'Invalid username or password' }
      }
      hasUser.value = true
      authenticated.value = true
      user.value = data.user ?? null
      checked.value = true
      return { ok: true }
    } catch {
      return { ok: false, error: 'Unable to reach server. Please try again.' }
    } finally {
      loading.value = false
    }
  }

  async function logout(): Promise<void> {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
    } finally {
      authenticated.value = false
      user.value = null
    }
  }

  async function changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (!res.ok) {
        return { ok: false, error: data.error ?? 'Could not update password' }
      }
      return { ok: true }
    } catch {
      return { ok: false, error: 'Unable to reach server. Please try again.' }
    }
  }

  function markUnauthenticated() {
    authenticated.value = false
    user.value = null
  }

  return {
    checked,
    hasUser,
    authenticated,
    user,
    loading,
    checkStatus,
    setupAccount,
    login,
    logout,
    changePassword,
    markUnauthenticated,
  }
})
