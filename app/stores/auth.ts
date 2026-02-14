import { defineStore } from 'pinia'

interface User {
  id: number
  name: string
  email: string
  email_verified_at: string | null
  created_at: string
  updated_at: string
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
    isAuthenticated: false,
    isLoading: true,
  }),

  getters: {
    currentUser: (state) => state.user,
    isLoggedIn: (state) => state.isAuthenticated,
  },

  actions: {
    async login(email: string, password: string) {
      const config = useRuntimeConfig()
      const token = useCookie('auth_token', { maxAge: 60 * 60 * 24 * 7 }) // 7 days

      try {
        const response = await $fetch<{ token: string; user: User }>(
          '/auth/login',
          {
            baseURL: config.public.apiBase,
            method: 'POST',
            body: { email, password },
          }
        )

        token.value = response.token
        this.user = response.user
        this.isAuthenticated = true

        return { success: true }
      } catch (error: unknown) {
        const err = error as { data?: { message?: string } }
        return {
          success: false,
          message: err.data?.message || 'Login failed',
        }
      }
    },

    async register(name: string, email: string, password: string, passwordConfirmation: string) {
      const config = useRuntimeConfig()
      const token = useCookie('auth_token', { maxAge: 60 * 60 * 24 * 7 })

      try {
        const response = await $fetch<{ token: string; user: User }>(
          '/auth/register',
          {
            baseURL: config.public.apiBase,
            method: 'POST',
            body: {
              name,
              email,
              password,
              password_confirmation: passwordConfirmation,
            },
          }
        )

        token.value = response.token
        this.user = response.user
        this.isAuthenticated = true

        return { success: true }
      } catch (error: unknown) {
        const err = error as { data?: { message?: string; errors?: Record<string, string[]> } }
        return {
          success: false,
          message: err.data?.message || 'Registration failed',
          errors: err.data?.errors,
        }
      }
    },

    async logout() {
      const config = useRuntimeConfig()
      const token = useCookie('auth_token')

      try {
        await $fetch('/auth/logout', {
          baseURL: config.public.apiBase,
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token.value}`,
          },
        })
      } catch {
        // Ignore logout errors
      } finally {
        token.value = null
        this.user = null
        this.isAuthenticated = false
        navigateTo('/auth/login')
      }
    },

    async fetchUser() {
      const config = useRuntimeConfig()
      const token = useCookie('auth_token')

      if (!token.value) {
        this.isLoading = false
        return
      }

      try {
        const user = await $fetch<User>('/auth/user', {
          baseURL: config.public.apiBase,
          headers: {
            Authorization: `Bearer ${token.value}`,
          },
        })

        this.user = user
        this.isAuthenticated = true
      } catch {
        token.value = null
        this.user = null
        this.isAuthenticated = false
      } finally {
        this.isLoading = false
      }
    },
  },
})
