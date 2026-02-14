export function useApi<T>(
  endpoint: string | (() => string),
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
    body?: Record<string, unknown>
    query?: Record<string, unknown>
    immediate?: boolean
    watch?: object[]
  } = {}
) {
  const config = useRuntimeConfig()
  const token = useCookie('auth_token')

  const key = typeof endpoint === 'function' ? endpoint() : endpoint

  return useAsyncData<T>(
    key,
    () => $fetch<T>(typeof endpoint === 'function' ? endpoint() : endpoint, {
      baseURL: config.public.apiBase as string,
      method: options.method || 'GET',
      body: options.body,
      query: options.query,
      headers: {
        Accept: 'application/json',
        ...(token.value ? { Authorization: `Bearer ${token.value}` } : {}),
      },
      onResponseError({ response }) {
        if (response.status === 401) {
          token.value = null
          navigateTo('/auth/login')
        }
      },
    }),
    {
      immediate: options.immediate !== false,
      watch: options.watch,
    }
  )
}

// Direct fetch helper for non-reactive calls
export async function apiFetch<T>(
  endpoint: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
    body?: Record<string, unknown>
    query?: Record<string, unknown>
  } = {}
): Promise<T> {
  const config = useRuntimeConfig()
  const token = useCookie('auth_token')

  return $fetch<T>(endpoint, {
    baseURL: config.public.apiBase as string,
    method: options.method || 'GET',
    body: options.body,
    query: options.query,
    headers: {
      Accept: 'application/json',
      ...(token.value ? { Authorization: `Bearer ${token.value}` } : {}),
    },
  })
}
