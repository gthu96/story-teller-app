export default defineNuxtRouteMiddleware(async () => {
  const authStore = useAuthStore()

  // Wait for auth to initialize if still loading
  if (authStore.isLoading) {
    await authStore.fetchUser()
  }

  if (!authStore.isAuthenticated) {
    return navigateTo('/auth/login')
  }
})
