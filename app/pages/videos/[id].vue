<script setup lang="ts">
definePageMeta({
  layout: 'dashboard',
  middleware: 'auth',
})

const route = useRoute()
const videoId = route.params.id

interface Scene {
  id: number
  order: number
  narration: string
  visual_description: string
  image_url: string | null
  animation_url: string | null
  status: 'pending' | 'generating' | 'completed' | 'failed'
}

interface Video {
  id: number
  title: string
  status: 'pending' | 'generating_images' | 'generating_animations' | 'generating_voiceover' | 'merging' | 'completed' | 'failed'
  video_url: string | null
  scenes: Scene[]
  created_at: string
  updated_at: string
}

const { data: videoResponse, status, refresh } = useApi<{ data: Video }>(`/videos/${videoId}`)
const video = computed(() => videoResponse.value?.data)

useHead({
  title: computed(() => video.value ? `${video.value.title} - Story Teller` : 'Video - Story Teller'),
})

// Auto-refresh while generating
const refreshInterval = ref<ReturnType<typeof setInterval> | null>(null)

watch(videoResponse, (newResponse) => {
  const newVideo = newResponse?.data
  if (newVideo && !['completed', 'failed'].includes(newVideo.status)) {
    if (!refreshInterval.value) {
      refreshInterval.value = setInterval(() => {
        refresh()
      }, 5000) // Refresh every 5 seconds
    }
  } else if (refreshInterval.value) {
    clearInterval(refreshInterval.value)
    refreshInterval.value = null
  }
})

onUnmounted(() => {
  if (refreshInterval.value) {
    clearInterval(refreshInterval.value)
  }
})

const statusLabels: Record<Video['status'], string> = {
  pending: 'Pending',
  generating_images: 'Generating Images',
  generating_animations: 'Generating Animations',
  generating_voiceover: 'Generating Voiceover',
  merging: 'Creating Final Video',
  completed: 'Completed',
  failed: 'Failed',
}

const statusColors: Record<Video['status'], string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  generating_images: 'bg-blue-100 text-blue-800',
  generating_animations: 'bg-blue-100 text-blue-800',
  generating_voiceover: 'bg-blue-100 text-blue-800',
  merging: 'bg-purple-100 text-purple-800',
  completed: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// Calculate progress
const progress = computed(() => {
  if (!video.value) return 0
  if (video.value.status === 'completed') return 100
  if (video.value.status === 'failed') return 0

  const stages = ['pending', 'generating_images', 'generating_animations', 'generating_voiceover', 'merging', 'completed']
  const currentIndex = stages.indexOf(video.value.status)
  return Math.round((currentIndex / (stages.length - 1)) * 100)
})
</script>

<template>
  <div>
    <!-- Loading state -->
    <div v-if="status === 'pending'" class="text-center py-12">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      <p class="mt-2 text-sm text-gray-500">Loading video...</p>
    </div>

    <!-- Video details -->
    <div v-else-if="video">
      <div class="mb-6">
        <NuxtLink
          to="/videos"
          class="inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
        >
          <svg class="mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
          Back to Videos
        </NuxtLink>
      </div>

      <div class="bg-white shadow rounded-lg overflow-hidden">
        <!-- Header -->
        <div class="px-6 py-4 border-b border-gray-200">
          <div class="flex items-center justify-between">
            <div>
              <h1 class="text-2xl font-bold text-gray-900">{{ video.title }}</h1>
              <p class="mt-1 text-sm text-gray-500">
                Created {{ formatDate(video.created_at) }}
              </p>
            </div>
            <span
              class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium"
              :class="statusColors[video.status]"
            >
              {{ statusLabels[video.status] }}
            </span>
          </div>
        </div>

        <!-- Progress bar -->
        <div
          v-if="!['completed', 'failed'].includes(video.status)"
          class="px-6 py-4 bg-gray-50 border-b border-gray-200"
        >
          <div class="flex items-center justify-between mb-2">
            <span class="text-sm font-medium text-gray-700">Generation Progress</span>
            <span class="text-sm text-gray-500">{{ progress }}%</span>
          </div>
          <div class="w-full bg-gray-200 rounded-full h-2.5">
            <div
              class="bg-indigo-600 h-2.5 rounded-full transition-all duration-500"
              :style="{ width: `${progress}%` }"
            />
          </div>
        </div>

        <!-- Video player (if completed) -->
        <div v-if="video.status === 'completed' && video.video_url" class="p-6 border-b border-gray-200">
          <h2 class="text-lg font-medium text-gray-900 mb-4">Final Video</h2>
          <div class="aspect-video bg-black rounded-lg overflow-hidden">
            <video
              :src="video.video_url"
              controls
              class="w-full h-full"
            />
          </div>
          <div class="mt-4">
            <a
              :href="video.video_url"
              download
              class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700"
            >
              <svg class="-ml-1 mr-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download Video
            </a>
          </div>
        </div>

        <!-- Scenes -->
        <div class="p-6">
          <h2 class="text-lg font-medium text-gray-900 mb-4">Scenes</h2>
          <div class="space-y-4">
            <div
              v-for="scene in video.scenes"
              :key="scene.id"
              class="border border-gray-200 rounded-lg overflow-hidden"
            >
              <div class="flex items-center gap-2 px-4 py-2 bg-gray-50 border-b border-gray-200">
                <span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 text-sm font-medium">
                  {{ scene.order }}
                </span>
                <span class="text-sm font-medium text-gray-700">Scene {{ scene.order }}</span>
                <span
                  class="ml-auto inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize"
                  :class="{
                    'bg-yellow-100 text-yellow-800': scene.status === 'pending',
                    'bg-blue-100 text-blue-800': scene.status === 'generating',
                    'bg-green-100 text-green-800': scene.status === 'completed',
                    'bg-red-100 text-red-800': scene.status === 'failed',
                  }"
                >
                  {{ scene.status }}
                </span>
              </div>
              <div class="p-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <!-- Scene content -->
                  <div class="space-y-3">
                    <div>
                      <span class="text-xs font-medium text-gray-500 uppercase">Narration</span>
                      <p class="text-sm text-gray-900">{{ scene.narration }}</p>
                    </div>
                    <div>
                      <span class="text-xs font-medium text-gray-500 uppercase">Visual</span>
                      <p class="text-sm text-gray-600">{{ scene.visual_description }}</p>
                    </div>
                  </div>
                  <!-- Scene media -->
                  <div class="space-y-2">
                    <div v-if="scene.animation_url" class="aspect-video bg-gray-100 rounded overflow-hidden">
                      <video
                        :src="scene.animation_url"
                        autoplay
                        loop
                        muted
                        class="w-full h-full object-cover"
                      />
                    </div>
                    <div v-else-if="scene.image_url" class="aspect-video bg-gray-100 rounded overflow-hidden">
                      <img
                        :src="scene.image_url"
                        :alt="`Scene ${scene.order}`"
                        class="w-full h-full object-cover"
                      />
                    </div>
                    <div v-else class="aspect-video bg-gray-100 rounded flex items-center justify-center">
                      <span class="text-sm text-gray-400">
                        {{ scene.status === 'generating' ? 'Generating...' : 'No media yet' }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Error state -->
    <div v-else class="text-center py-12 bg-white rounded-lg shadow">
      <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
      <h3 class="mt-2 text-sm font-medium text-gray-900">Video not found</h3>
      <p class="mt-1 text-sm text-gray-500">The video you're looking for doesn't exist.</p>
      <div class="mt-6">
        <NuxtLink
          to="/videos"
          class="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
        >
          Back to Videos
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
