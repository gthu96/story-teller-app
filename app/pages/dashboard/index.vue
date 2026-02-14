<script setup lang="ts">
definePageMeta({
  layout: 'dashboard',
  middleware: 'auth',
})

useHead({
  title: 'Dashboard - Story Teller',
})

const authStore = useAuthStore()

interface Video {
  id: number
  title: string
  status: 'pending' | 'generating' | 'completed' | 'failed'
  thumbnail_url: string | null
  video_url: string | null
  duration: string | null
  aspect_ratio: string | null
  created_at: string
  updated_at: string
}

interface PaginatedResponse {
  data: Video[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}

// Fetch user stats
const { data: stats, status: statsStatus } = useApi<{
  videos_count: number
  credits_remaining: number
  credits_total: number
  videos_this_month: number
  videos_limit: number
  plan_name: string
}>('/dashboard/stats')

// Fetch recent videos
const { data: videos, status: videosStatus } = useApi<PaginatedResponse>('/videos', {
  query: { per_page: 5 },
})

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function getStatusConfig(status: Video['status']) {
  const configs = {
    completed: {
      label: 'Ready',
      bgClass: 'bg-green-100',
      textClass: 'text-green-700',
      borderClass: 'border-green-200',
      dotClass: 'bg-green-600',
      icon: null,
    },
    generating: {
      label: 'Generating',
      bgClass: 'bg-yellow-100',
      textClass: 'text-yellow-800',
      borderClass: 'border-yellow-200',
      dotClass: null,
      icon: 'sync',
    },
    pending: {
      label: 'Draft',
      bgClass: 'bg-gray-100',
      textClass: 'text-gray-600',
      borderClass: 'border-gray-200',
      dotClass: 'bg-gray-400',
      icon: null,
    },
    failed: {
      label: 'Failed',
      bgClass: 'bg-red-100',
      textClass: 'text-red-700',
      borderClass: 'border-red-200',
      dotClass: null,
      icon: 'close',
    },
  }
  return configs[status] || configs.pending
}

function getThumbnailConfig(video: Video) {
  if (video.status === 'completed' && video.thumbnail_url) {
    return { type: 'image', url: video.thumbnail_url }
  }
  if (video.status === 'generating') {
    return { type: 'icon', icon: 'autorenew', bgClass: 'bg-primary/5', iconClass: 'text-primary animate-spin' }
  }
  if (video.status === 'failed') {
    return { type: 'icon', icon: 'error', bgClass: 'bg-red-50', iconClass: 'text-red-400' }
  }
  return { type: 'icon', icon: 'edit_document', bgClass: 'bg-gray-100', iconClass: 'text-text-sub' }
}
</script>

<template>
  <div class="flex flex-col gap-8">
    <!-- Page Heading & Hero Action -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div class="flex flex-col gap-1">
        <h1 class="text-3xl md:text-4xl font-black tracking-tight text-text-main">
          Welcome back, {{ authStore.user?.name?.split(' ')[0] }}
        </h1>
        <p class="text-text-sub text-sm md:text-base">Ready to create your next viral video?</p>
      </div>
      <NuxtLink
        to="/videos/create"
        class="flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-primary/25 hover:shadow-primary/40 active:scale-95 group"
      >
        <span class="material-symbols-outlined group-hover:rotate-90 transition-transform">add</span>
        <span>Create New Video</span>
      </NuxtLink>
    </div>

    <!-- Quick Stats Row -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="bg-surface-light p-6 rounded-xl border border-border-light shadow-sm flex items-center justify-between">
        <div class="flex flex-col gap-1">
          <p class="text-text-sub text-sm font-medium">Current Plan</p>
          <p class="text-2xl font-bold text-text-main">
            <span v-if="statsStatus === 'pending'">...</span>
            <span v-else>{{ stats?.plan_name ?? 'Free' }}</span>
          </p>
        </div>
        <div class="size-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
          <span class="material-symbols-outlined">diamond</span>
        </div>
      </div>

      <div class="bg-surface-light p-6 rounded-xl border border-border-light shadow-sm flex items-center justify-between">
        <div class="flex flex-col gap-1">
          <p class="text-text-sub text-sm font-medium">Videos this month</p>
          <p class="text-2xl font-bold text-text-main">
            <span v-if="statsStatus === 'pending'">...</span>
            <template v-else>
              {{ stats?.videos_this_month ?? 0 }}
              <span class="text-sm font-normal text-text-sub">/ {{ stats?.videos_limit ?? 20 }}</span>
            </template>
          </p>
        </div>
        <div class="size-12 rounded-full bg-green-100 flex items-center justify-center text-green-600">
          <span class="material-symbols-outlined">movie</span>
        </div>
      </div>
    </div>

    <!-- Recent Videos Section -->
    <div class="flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <h3 class="text-lg font-bold text-text-main">Recent Videos</h3>
        <NuxtLink to="/videos" class="text-sm font-semibold text-primary hover:text-primary/80">
          View All
        </NuxtLink>
      </div>

      <!-- Loading state -->
      <div v-if="videosStatus === 'pending'" class="bg-surface-light border border-border-light rounded-xl shadow-sm p-12 text-center">
        <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        <p class="mt-2 text-sm text-text-sub">Loading videos...</p>
      </div>

      <!-- Empty state -->
      <div
        v-else-if="!videos?.data?.length"
        class="bg-surface-light border border-border-light rounded-xl shadow-sm p-12 text-center"
      >
        <span class="material-symbols-outlined text-5xl text-gray-300">video_library</span>
        <h3 class="mt-4 text-sm font-medium text-text-main">No videos yet</h3>
        <p class="mt-1 text-sm text-text-sub">Get started by creating your first video.</p>
        <div class="mt-6">
          <NuxtLink
            to="/videos/create"
            class="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors"
          >
            <span class="material-symbols-outlined text-lg">add</span>
            Create Video
          </NuxtLink>
        </div>
      </div>

      <!-- Table Card -->
      <div v-else class="bg-surface-light border border-border-light rounded-xl shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead class="bg-background-light/50 border-b border-border-light">
              <tr>
                <th class="px-6 py-4 text-xs font-semibold text-text-sub uppercase tracking-wider w-[40%]">Video Name</th>
                <th class="px-6 py-4 text-xs font-semibold text-text-sub uppercase tracking-wider w-[20%]">Date Created</th>
                <th class="px-6 py-4 text-xs font-semibold text-text-sub uppercase tracking-wider w-[20%]">Status</th>
                <th class="px-6 py-4 text-xs font-semibold text-text-sub uppercase tracking-wider w-[20%] text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border-light">
              <tr
                v-for="video in videos.data"
                :key="video.id"
                class="group hover:bg-background-light/50 transition-colors"
              >
                <td class="px-6 py-4">
                  <div class="flex items-center gap-4">
                    <!-- Thumbnail -->
                    <div
                      class="w-9 aspect-[9/16] rounded-lg shrink-0 border border-border-light relative overflow-hidden flex items-center justify-center"
                      :class="getThumbnailConfig(video).bgClass"
                    >
                      <template v-if="getThumbnailConfig(video).type === 'image'">
                        <div
                          class="absolute inset-0 bg-cover bg-center"
                          :style="{ backgroundImage: `url(${getThumbnailConfig(video).url})` }"
                        />
                        <div class="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
                      </template>
                      <span
                        v-else
                        class="material-symbols-outlined"
                        :class="[getThumbnailConfig(video).iconClass, { 'animate-spin': video.status === 'generating' }]"
                      >
                        {{ getThumbnailConfig(video).icon }}
                      </span>
                    </div>
                    <div>
                      <p
                        class="font-medium text-text-main text-sm"
                        :class="{ 'italic text-gray-500': video.status === 'pending' }"
                      >
                        {{ video.title || 'Untitled Draft' }}
                      </p>
                      <p v-if="video.status === 'completed'" class="text-xs text-text-sub">
                        {{ video.duration ?? '00:00' }} • {{ video.aspect_ratio ?? '16:9' }}
                      </p>
                      <p v-else-if="video.status === 'generating'" class="text-xs text-text-sub">
                        Generating...
                      </p>
                      <p v-else-if="video.status === 'failed'" class="text-xs text-red-500">
                        Render error
                      </p>
                      <p v-else class="text-xs text-text-sub">
                        Last edited {{ formatDate(video.updated_at) }}
                      </p>
                    </div>
                  </div>
                </td>
                <td class="px-6 py-4 text-sm text-text-sub">
                  {{ formatDate(video.created_at) }}
                </td>
                <td class="px-6 py-4">
                  <span
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border"
                    :class="[
                      getStatusConfig(video.status).bgClass,
                      getStatusConfig(video.status).textClass,
                      getStatusConfig(video.status).borderClass,
                    ]"
                  >
                    <span
                      v-if="getStatusConfig(video.status).dotClass"
                      class="w-1.5 h-1.5 rounded-full"
                      :class="getStatusConfig(video.status).dotClass"
                    />
                    <span
                      v-if="getStatusConfig(video.status).icon"
                      class="material-symbols-outlined text-[14px]"
                      :class="{ 'animate-spin': video.status === 'generating' }"
                    >
                      {{ getStatusConfig(video.status).icon }}
                    </span>
                    {{ getStatusConfig(video.status).label }}
                  </span>
                </td>
                <td class="px-6 py-4 text-right">
                  <div class="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                    <!-- Completed: View, Download, Delete -->
                    <template v-if="video.status === 'completed'">
                      <a
                        :href="video.video_url!"
                        target="_blank"
                        class="p-2 text-text-sub hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                        title="View"
                      >
                        <span class="material-symbols-outlined text-[20px]">visibility</span>
                      </a>
                      <a
                        :href="video.video_url!"
                        :download="`${video.title || 'video'}.mp4`"
                        class="p-2 text-text-sub hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                        title="Download"
                      >
                        <span class="material-symbols-outlined text-[20px]">download</span>
                      </a>
                      <button
                        class="p-2 text-text-sub hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <span class="material-symbols-outlined text-[20px]">delete</span>
                      </button>
                    </template>

                    <!-- Generating: View Details -->
                    <template v-else-if="video.status === 'generating'">
                      <NuxtLink
                        :to="`/videos/${video.id}`"
                        class="p-2 text-text-sub hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                        title="View Details"
                      >
                        <span class="material-symbols-outlined text-[20px]">info</span>
                      </NuxtLink>
                    </template>

                    <!-- Pending/Draft: Edit, Delete -->
                    <template v-else-if="video.status === 'pending'">
                      <NuxtLink
                        :to="`/videos/${video.id}`"
                        class="p-2 text-text-sub hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <span class="material-symbols-outlined text-[20px]">edit</span>
                      </NuxtLink>
                      <button
                        class="p-2 text-text-sub hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <span class="material-symbols-outlined text-[20px]">delete</span>
                      </button>
                    </template>

                    <!-- Failed: Retry, Delete -->
                    <template v-else-if="video.status === 'failed'">
                      <button
                        class="p-2 text-text-sub hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                        title="Retry"
                      >
                        <span class="material-symbols-outlined text-[20px]">replay</span>
                      </button>
                      <button
                        class="p-2 text-text-sub hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <span class="material-symbols-outlined text-[20px]">delete</span>
                      </button>
                    </template>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination / Footer -->
        <div class="px-6 py-4 border-t border-border-light bg-background-light/30 flex items-center justify-between">
          <p class="text-xs text-text-sub">
            Showing <span class="font-medium text-text-main">{{ videos.data.length }}</span> of
            <span class="font-medium text-text-main">{{ videos.meta?.total ?? videos.data.length }}</span> videos
          </p>
          <NuxtLink
            v-if="videos.meta && videos.meta.total > 5"
            to="/videos"
            class="px-3 py-1 text-xs font-medium text-text-sub hover:text-text-main hover:bg-background-light border border-transparent hover:border-border-light rounded-md transition-all"
          >
            View All
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>
