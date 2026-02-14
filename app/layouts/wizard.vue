<script setup lang="ts">
const authStore = useAuthStore()
</script>

<template>
  <div class="min-h-screen flex flex-col bg-background-light">
    <!-- Top Navigation -->
    <header class="w-full border-b border-border-light bg-surface-light/50 backdrop-blur-sm sticky top-0 z-50">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between h-16">
          <!-- Logo Section -->
          <NuxtLink to="/dashboard" class="flex items-center gap-3">
            <div class="text-primary">
              <span class="material-symbols-outlined text-3xl">movie_filter</span>
            </div>
            <h1 class="text-lg font-bold tracking-tight text-text-main">StoryTeller.AI</h1>
          </NuxtLink>

          <!-- User Profile -->
          <div class="flex items-center gap-4">
            <button class="p-2 text-text-sub hover:text-text-main transition-colors rounded-full">
              <span class="material-symbols-outlined">notifications</span>
            </button>
            <div
              class="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold border-2 border-surface-light shadow-sm cursor-pointer"
            >
              {{ authStore.user?.name?.charAt(0)?.toUpperCase() ?? 'U' }}
            </div>
          </div>
        </div>
      </div>
    </header>

    <!-- Main Content Area -->
    <main class="flex-grow flex flex-col items-center justify-start pt-8 pb-12 px-4 sm:px-6">
      <slot />
    </main>
  </div>
</template>
