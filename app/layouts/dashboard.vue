<script setup lang="ts">
const authStore = useAuthStore()
const route = useRoute()

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: 'dashboard' },
  { name: 'My Videos', href: '/videos', icon: 'video_library' },
  { name: 'Templates', href: '/templates', icon: 'style' },
  { name: 'Settings', href: '/settings', icon: 'settings' },
]

const isActiveRoute = (href: string) => {
  if (href === '/dashboard') {
    return route.path === '/dashboard'
  }
  return route.path === href || route.path.startsWith(href + '/')
}

const isSidebarOpen = ref(false)

// Fetch user stats for credits display
const { data: stats } = useApi<{
  credits_remaining: number
  credits_total: number
}>('/dashboard/stats')

async function handleLogout() {
  await authStore.logout()
}
</script>

<template>
  <div class="flex h-screen w-full bg-background-light overflow-hidden">
    <!-- Mobile sidebar backdrop -->
    <div
      v-if="isSidebarOpen"
      class="fixed inset-0 z-40 bg-gray-600/75 md:hidden"
      @click="isSidebarOpen = false"
    />

    <!-- Mobile sidebar -->
    <aside
      v-if="isSidebarOpen"
      class="fixed inset-y-0 left-0 z-50 w-64 flex flex-col border-r border-border-light bg-surface-light md:hidden"
    >
      <div class="p-6 flex items-center gap-3">
        <div class="bg-primary/10 p-2 rounded-lg text-primary">
          <span class="material-symbols-outlined text-3xl">auto_videocam</span>
        </div>
        <div class="flex flex-col">
          <h1 class="text-text-main text-lg font-bold leading-none">Story Teller</h1>
          <p class="text-text-sub text-xs font-medium mt-1">Creator Pro</p>
        </div>
      </div>

      <nav class="flex-1 flex flex-col gap-2 px-4 py-2">
        <NuxtLink
          v-for="item in navigation"
          :key="item.name"
          :to="item.href"
          class="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors"
          :class="[
            isActiveRoute(item.href)
              ? 'bg-primary/10 text-primary'
              : 'text-text-sub hover:bg-background-light hover:text-text-main',
          ]"
          @click="isSidebarOpen = false"
        >
          <span class="material-symbols-outlined" :class="{ fill: isActiveRoute(item.href) }">{{ item.icon }}</span>
          <span class="text-sm" :class="isActiveRoute(item.href) ? 'font-semibold' : 'font-medium'">{{ item.name }}</span>
        </NuxtLink>
      </nav>

      <div class="p-4 border-t border-border-light">
        <a
          href="#"
          class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-text-sub hover:bg-background-light hover:text-text-main transition-colors"
        >
          <span class="material-symbols-outlined">help</span>
          <span class="text-sm font-medium">Support</span>
        </a>
      </div>
    </aside>

    <!-- Desktop sidebar -->
    <aside class="hidden md:flex w-64 flex-col border-r border-border-light bg-surface-light h-full shrink-0">
      <div class="p-6 flex items-center gap-3">
        <div class="bg-primary/10 p-2 rounded-lg text-primary">
          <span class="material-symbols-outlined text-3xl">auto_videocam</span>
        </div>
        <div class="flex flex-col">
          <h1 class="text-text-main text-lg font-bold leading-none">Story Teller</h1>
          <p class="text-text-sub text-xs font-medium mt-1">Creator Pro</p>
        </div>
      </div>

      <nav class="flex-1 flex flex-col gap-2 px-4 py-2">
        <NuxtLink
          v-for="item in navigation"
          :key="item.name"
          :to="item.href"
          class="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors"
          :class="[
            isActiveRoute(item.href)
              ? 'bg-primary/10 text-primary'
              : 'text-text-sub hover:bg-background-light hover:text-text-main',
          ]"
        >
          <span class="material-symbols-outlined" :class="{ fill: isActiveRoute(item.href) }">{{ item.icon }}</span>
          <span class="text-sm" :class="isActiveRoute(item.href) ? 'font-semibold' : 'font-medium'">{{ item.name }}</span>
        </NuxtLink>
      </nav>

      <div class="p-4 border-t border-border-light">
        <a
          href="#"
          class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-text-sub hover:bg-background-light hover:text-text-main transition-colors"
        >
          <span class="material-symbols-outlined">help</span>
          <span class="text-sm font-medium">Support</span>
        </a>
        <button
          class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-text-sub hover:bg-background-light hover:text-text-main transition-colors w-full mt-1"
          @click="handleLogout"
        >
          <span class="material-symbols-outlined">logout</span>
          <span class="text-sm font-medium">Logout</span>
        </button>
      </div>
    </aside>

    <!-- Main Content Wrapper -->
    <div class="flex-1 flex flex-col h-full overflow-hidden">
      <!-- Top Header -->
      <header class="h-16 flex items-center justify-between px-6 bg-surface-light border-b border-border-light z-10 shrink-0">
        <!-- Mobile menu button and title -->
        <div class="flex items-center gap-4 md:hidden">
          <button class="text-text-main p-1 -ml-2" @click="isSidebarOpen = true">
            <span class="material-symbols-outlined">menu</span>
          </button>
          <h2 class="text-lg font-bold">Story Teller</h2>
        </div>

        <!-- Desktop spacer -->
        <div class="hidden md:block" />

        <!-- Right side actions -->
        <div class="flex items-center gap-4 ml-auto">
          <!-- Credits Badge -->
          <div class="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-primary/10 text-primary rounded-full border border-primary/20">
            <span class="material-symbols-outlined text-sm">bolt</span>
            <span class="text-xs font-bold whitespace-nowrap">
              {{ stats?.credits_remaining ?? 0 }} / {{ stats?.credits_total ?? 100 }} Credits
            </span>
          </div>

          <!-- Notifications -->
          <button class="relative p-2 text-text-sub hover:text-primary transition-colors">
            <span class="material-symbols-outlined">notifications</span>
            <span class="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-surface-light" />
          </button>

          <!-- Profile -->
          <div class="flex items-center gap-3 pl-2 border-l border-border-light">
            <div
              class="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold cursor-pointer"
            >
              {{ authStore.user?.name?.charAt(0)?.toUpperCase() ?? 'U' }}
            </div>
            <span class="hidden md:block text-sm font-medium text-text-main">{{ authStore.user?.name }}</span>
            <span class="material-symbols-outlined text-text-sub text-lg hidden md:block">expand_more</span>
          </div>
        </div>
      </header>

      <!-- Scrollable Content -->
      <main class="flex-1 overflow-y-auto bg-background-light p-4 md:p-8">
        <div class="max-w-6xl mx-auto">
          <slot />
        </div>
      </main>
    </div>
  </div>
</template>
