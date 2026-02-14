<script setup lang="ts">
definePageMeta({
  layout: 'wizard',
  middleware: 'auth',
})

useHead({
  title: 'Create Video - Story Teller',
})

const config = useRuntimeConfig()
const token = useCookie('auth_token')

// Step management
const currentStep = ref(1)
const totalSteps = 4

// Form data
const topic = ref('')
const selectedTone = ref('informative')
const selectedIdeaId = ref<number | null>(null)
const selectedScriptId = ref<number | null>(null)

// Character limit
const maxCharacters = 500

// Tone options
const toneOptions = [
  { id: 'informative', label: 'Informative', icon: 'school' },
  { id: 'dramatic', label: 'Dramatic', icon: 'theater_comedy' },
  { id: 'casual', label: 'Casual', icon: 'coffee' },
  { id: 'humorous', label: 'Humorous', icon: 'sentiment_very_satisfied' },
]

// API states
const isGeneratingIdeas = ref(false)
const isGeneratingScript = ref(false)
const isStartingGeneration = ref(false)

// Generated data
interface Idea {
  id: number
  title: string
  description: string
  duration?: string
}

interface Scene {
  id: number
  order: number
  narration: string
  visual_description: string
}

interface Script {
  id: number
  title: string
  scenes: Scene[]
}

const ideas = ref<Idea[]>([])
const script = ref<Script | null>(null)
const videoId = ref<number | null>(null)
const error = ref('')

// Step labels
const stepLabels = ['Topic & Tone', 'Select Idea', 'Review Script', 'Complete']

// Computed
const progressWidth = computed(() => `${(currentStep.value / totalSteps) * 100}%`)
const characterCount = computed(() => topic.value.length)
const isOverLimit = computed(() => characterCount.value > maxCharacters)

// Polling configuration
const POLL_INTERVAL = 2000 // 2 seconds
const MAX_POLL_ATTEMPTS = 60 // 2 minutes max

// Generic poll for status
async function pollForStatus(videoIdToPoll: number, targetStatus: string): Promise<boolean> {
  let attempts = 0

  while (attempts < MAX_POLL_ATTEMPTS) {
    try {
      const response = await $fetch<{ status: string }>(`/videos/${videoIdToPoll}/status`, {
        baseURL: config.public.apiBase,
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token.value}`,
        },
      })

      if (response.status === targetStatus) {
        // Fetch the video details (uses API Resource, so wrapped in data)
        const videoResponse = await $fetch<{ data: { ideas: Idea[]; script: Script } }>(`/videos/${videoIdToPoll}`, {
          baseURL: config.public.apiBase,
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token.value}`,
          },
        })

        if (targetStatus === 'ideas_ready') {
          ideas.value = videoResponse.data.ideas
        } else if (targetStatus === 'script_ready') {
          script.value = videoResponse.data.script
          selectedScriptId.value = videoResponse.data.script.id
        }

        return true
      }

      if (response.status === 'failed') {
        error.value = `Failed to generate ${targetStatus === 'ideas_ready' ? 'ideas' : 'script'}. Please try again.`
        return false
      }

      // Wait before next poll
      await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL))
      attempts++
    } catch (err: unknown) {
      const e = err as { data?: { message?: string } }
      error.value = e.data?.message || 'Failed to check status'
      return false
    }
  }

  error.value = `${targetStatus === 'ideas_ready' ? 'Ideas' : 'Script'} generation timed out. Please try again.`
  return false
}

// Step 1: Generate ideas from topic
async function generateIdeas() {
  if (!topic.value.trim()) {
    error.value = 'Please enter a topic'
    return
  }

  if (isOverLimit.value) {
    error.value = 'Topic exceeds character limit'
    return
  }

  error.value = ''
  isGeneratingIdeas.value = true

  try {
    // Start idea generation (returns video ID)
    const response = await $fetch<{ video_id: number }>('/videos/generate-ideas', {
      baseURL: config.public.apiBase,
      method: 'POST',
      body: { topic: topic.value, tone: selectedTone.value },
      headers: {
        Authorization: `Bearer ${token.value}`,
      },
    })

    videoId.value = response.video_id

    // Poll for ideas to be ready
    const success = await pollForStatus(response.video_id, 'ideas_ready')

    if (success) {
      currentStep.value = 2
    }
  } catch (err: unknown) {
    const e = err as { data?: { message?: string } }
    error.value = e.data?.message || 'Failed to generate ideas'
  } finally {
    isGeneratingIdeas.value = false
  }
}

// Step 2: Select idea and generate script
async function generateScript() {
  if (!selectedIdeaId.value) {
    error.value = 'Please select an idea'
    return
  }

  error.value = ''
  isGeneratingScript.value = true

  try {
    // Start script generation
    await $fetch('/videos/generate-script', {
      baseURL: config.public.apiBase,
      method: 'POST',
      body: { idea_id: selectedIdeaId.value },
      headers: {
        Authorization: `Bearer ${token.value}`,
      },
    })

    // Poll for script to be ready
    const success = await pollForStatus(videoId.value!, 'script_ready')

    if (success) {
      currentStep.value = 3
    }
  } catch (err: unknown) {
    const e = err as { data?: { message?: string } }
    error.value = e.data?.message || 'Failed to generate script'
  } finally {
    isGeneratingScript.value = false
  }
}

// Step 3: Review script and start generation
async function startVideoGeneration() {
  if (!selectedScriptId.value) return

  error.value = ''
  isStartingGeneration.value = true

  try {
    const response = await $fetch<{ video_id: number }>('/videos/start-generation', {
      baseURL: config.public.apiBase,
      method: 'POST',
      body: { script_id: selectedScriptId.value },
      headers: {
        Authorization: `Bearer ${token.value}`,
      },
    })

    videoId.value = response.video_id
    currentStep.value = 4
  } catch (err: unknown) {
    const e = err as { data?: { message?: string } }
    error.value = e.data?.message || 'Failed to start video generation'
  } finally {
    isStartingGeneration.value = false
  }
}

// Go back to previous step
function goBack() {
  if (currentStep.value > 1) {
    error.value = ''
    currentStep.value--
  }
}
</script>

<template>
  <div class="w-full max-w-[800px] flex flex-col gap-8">
    <!-- Progress Bar Section -->
    <div class="flex flex-col gap-3">
      <div class="flex justify-between items-end px-1">
        <p class="text-sm font-semibold text-primary">Step {{ currentStep }} of {{ totalSteps }}</p>
        <p class="text-sm font-medium text-text-sub">{{ stepLabels[currentStep - 1] }}</p>
      </div>
      <div class="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
        <div
          class="h-full bg-primary rounded-full transition-all duration-500 ease-out"
          :style="{ width: progressWidth }"
        />
      </div>
    </div>

    <!-- Error message -->
    <div v-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-3">
      <span class="material-symbols-outlined text-red-500">error</span>
      <span>{{ error }}</span>
    </div>

    <!-- Step 1: Topic & Tone -->
    <template v-if="currentStep === 1">
      <div class="bg-surface-light rounded-2xl shadow-sm border border-border-light p-8 md:p-10 flex flex-col gap-8">
        <!-- Heading -->
        <div class="space-y-2">
          <h2 class="text-3xl md:text-4xl font-bold text-text-main tracking-tight">Let's start with your idea.</h2>
          <p class="text-text-sub text-lg">Describe the topic you want to cover. Be as specific as you like.</p>
        </div>

        <!-- Input Form -->
        <div class="space-y-8">
          <!-- Topic Input -->
          <div class="space-y-3">
            <label class="block text-sm font-semibold text-text-main" for="topic">
              What is your video about?
            </label>
            <div class="relative">
              <textarea
                id="topic"
                v-model="topic"
                autofocus
                class="w-full min-h-[180px] p-5 rounded-xl bg-gray-50 border border-gray-200 text-text-main text-lg placeholder:text-gray-400 focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none shadow-sm"
                placeholder="e.g., The rise of electric vehicles in the 2020s or How to bake the perfect sourdough bread..."
                :class="{ 'border-red-300 focus:ring-red-500': isOverLimit }"
              />
              <div
                class="absolute bottom-4 right-4 text-xs font-medium"
                :class="isOverLimit ? 'text-red-500' : 'text-gray-400'"
              >
                {{ characterCount }}/{{ maxCharacters }}
              </div>
            </div>
          </div>

          <!-- Tone Selector -->
          <div class="space-y-4">
            <div class="flex items-center gap-2">
              <h3 class="text-sm font-semibold text-text-main">Choose a tone</h3>
              <span class="material-symbols-outlined text-gray-400 text-lg" title="Select how you want your video to sound">info</span>
            </div>
            <div class="flex flex-wrap gap-3">
              <button
                v-for="tone in toneOptions"
                :key="tone.id"
                type="button"
                class="relative flex items-center gap-2 px-6 py-3 rounded-full font-medium transition-all"
                :class="[
                  selectedTone === tone.id
                    ? 'bg-primary text-white shadow-md shadow-primary/20 hover:bg-primary/90'
                    : 'bg-gray-50 text-text-sub border border-gray-200 hover:bg-gray-100'
                ]"
                @click="selectedTone = tone.id"
              >
                <span class="material-symbols-outlined text-[20px]">{{ tone.icon }}</span>
                <span>{{ tone.label }}</span>
                <div
                  v-if="selectedTone === tone.id"
                  class="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-surface-light text-primary"
                >
                  <span class="material-symbols-outlined text-[12px] font-bold">check</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        <!-- Footer / Action -->
        <div class="pt-4 flex items-center justify-between border-t border-border-light mt-2">
          <NuxtLink
            to="/videos"
            class="text-text-sub hover:text-text-main font-medium px-4 py-2 rounded-lg transition-colors"
          >
            Cancel
          </NuxtLink>
          <button
            :disabled="isGeneratingIdeas || !topic.trim() || isOverLimit"
            class="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-8 py-3.5 rounded-full font-semibold shadow-lg shadow-primary/25 transition-all transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            @click="generateIdeas"
          >
            <span v-if="isGeneratingIdeas" class="material-symbols-outlined animate-spin text-[20px]">autorenew</span>
            <span>{{ isGeneratingIdeas ? 'Generating...' : 'Generate Video Ideas' }}</span>
            <span v-if="!isGeneratingIdeas" class="material-symbols-outlined">arrow_forward</span>
          </button>
        </div>
      </div>

      <!-- Helper Tips -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 px-4">
        <div class="flex items-start gap-3 p-4 rounded-xl bg-surface-light/50 border border-border-light/50">
          <span class="material-symbols-outlined text-primary mt-0.5">lightbulb</span>
          <div class="text-xs text-text-sub">
            <span class="font-semibold block text-text-main mb-1">Be Specific</span>
            Mention key points you want to include in the video.
          </div>
        </div>
        <div class="flex items-start gap-3 p-4 rounded-xl bg-surface-light/50 border border-border-light/50">
          <span class="material-symbols-outlined text-primary mt-0.5">style</span>
          <div class="text-xs text-text-sub">
            <span class="font-semibold block text-text-main mb-1">Tone Matters</span>
            Informative works well for tutorials, Casual for vlogs.
          </div>
        </div>
        <div class="flex items-start gap-3 p-4 rounded-xl bg-surface-light/50 border border-border-light/50">
          <span class="material-symbols-outlined text-primary mt-0.5">bolt</span>
          <div class="text-xs text-text-sub">
            <span class="font-semibold block text-text-main mb-1">Instant Ideas</span>
            We'll generate 3 different outlines for you to choose from.
          </div>
        </div>
      </div>
    </template>

    <!-- Step 2: Select Idea -->
    <template v-else-if="currentStep === 2">
      <div class="bg-surface-light rounded-2xl shadow-sm border border-border-light p-8 md:p-10 flex flex-col gap-8">
        <!-- Heading -->
        <div class="space-y-2">
          <h2 class="text-3xl md:text-4xl font-bold text-text-main tracking-tight">Choose a concept for your video</h2>
          <p class="text-text-sub text-lg">Select the best narrative arc for your audience. This will form the foundation of your script.</p>
        </div>

        <!-- Loading State -->
        <div v-if="isGeneratingScript" class="flex flex-col items-center justify-center py-12 gap-4">
          <div class="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          <p class="text-text-sub font-medium">Generating your script...</p>
        </div>

        <!-- Idea Cards -->
        <div v-else class="flex flex-col gap-4">
          <label
            v-for="(idea, index) in ideas"
            :key="idea.id"
            class="group relative flex cursor-pointer flex-col gap-4 rounded-xl border bg-surface-light p-6 shadow-sm transition-all hover:border-primary/60 hover:shadow-md"
            :class="selectedIdeaId === idea.id ? 'border-primary ring-1 ring-primary' : 'border-border-light'"
          >
            <input
              v-model="selectedIdeaId"
              :value="idea.id"
              type="radio"
              name="video_concept"
              class="peer sr-only"
            />
            <div class="flex items-start justify-between gap-4">
              <div class="flex flex-col gap-1.5 flex-1 pr-4">
                <div class="flex items-center gap-3">
                  <h3 class="text-lg font-bold text-text-main group-hover:text-primary transition-colors">
                    {{ idea.title }}
                  </h3>
                  <span
                    v-if="index === 0"
                    class="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary"
                  >
                    Recommended
                  </span>
                </div>
                <p class="text-sm leading-relaxed text-text-sub">
                  {{ idea.description }}
                </p>
              </div>
              <!-- Selection Indicator -->
              <div
                class="relative flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors"
                :class="selectedIdeaId === idea.id ? 'border-primary bg-primary' : 'border-gray-300 bg-transparent'"
              >
                <span
                  v-if="selectedIdeaId === idea.id"
                  class="material-symbols-outlined text-[16px] text-white"
                >check</span>
              </div>
            </div>
            <div v-if="idea.duration" class="flex items-center gap-2 mt-1">
              <span class="material-symbols-outlined text-[18px] text-gray-400">schedule</span>
              <span class="text-xs font-medium text-text-sub uppercase tracking-wide">{{ idea.duration }}</span>
            </div>
          </label>
        </div>

        <!-- Footer -->
        <div class="pt-4 flex items-center justify-between border-t border-border-light mt-2">
          <button
            class="flex items-center gap-2 text-text-sub hover:text-text-main font-medium px-4 py-2 rounded-lg transition-colors"
            @click="goBack"
          >
            <span class="material-symbols-outlined text-[20px]">arrow_back</span>
            Back
          </button>
          <button
            :disabled="!selectedIdeaId || isGeneratingScript"
            class="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-8 py-3.5 rounded-full font-semibold shadow-lg shadow-primary/25 transition-all transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            @click="generateScript"
          >
            <span class="material-symbols-outlined text-[20px]">auto_awesome</span>
            Generate Script
          </button>
        </div>
      </div>
    </template>

    <!-- Step 3: Review Script -->
    <template v-else-if="currentStep === 3">
      <div class="bg-surface-light rounded-2xl shadow-sm border border-border-light p-8 md:p-10 flex flex-col gap-8">
        <!-- Heading -->
        <div class="space-y-2">
          <h2 class="text-3xl md:text-4xl font-bold text-text-main tracking-tight">Review your script</h2>
          <p class="text-text-sub text-lg">Check the narration and visuals for each scene before generating your video.</p>
        </div>

        <!-- Script Content -->
        <div v-if="script" class="flex flex-col gap-6">
          <div class="pb-4 border-b border-border-light">
            <h3 class="text-xl font-bold text-text-main">{{ script.title }}</h3>
          </div>

          <!-- Scene Cards -->
          <div class="flex flex-col gap-4">
            <div
              v-for="scene in script.scenes"
              :key="scene.id"
              class="border border-border-light rounded-xl p-5 bg-gray-50/50"
            >
              <div class="flex items-center gap-3 mb-4">
                <span class="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-sm font-bold">
                  {{ scene.order }}
                </span>
                <span class="text-sm font-semibold text-text-main">Scene {{ scene.order }}</span>
              </div>
              <div class="space-y-4">
                <div>
                  <div class="flex items-center gap-2 mb-1">
                    <span class="material-symbols-outlined text-[16px] text-primary">mic</span>
                    <span class="text-xs font-semibold text-text-sub uppercase tracking-wide">Narration</span>
                  </div>
                  <p class="text-sm text-text-main leading-relaxed">{{ scene.narration }}</p>
                </div>
                <div>
                  <div class="flex items-center gap-2 mb-1">
                    <span class="material-symbols-outlined text-[16px] text-primary">image</span>
                    <span class="text-xs font-semibold text-text-sub uppercase tracking-wide">Visual</span>
                  </div>
                  <p class="text-sm text-text-sub leading-relaxed">{{ scene.visual_description }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="pt-4 flex items-center justify-between border-t border-border-light mt-2">
          <button
            class="flex items-center gap-2 text-text-sub hover:text-text-main font-medium px-4 py-2 rounded-lg transition-colors"
            @click="goBack"
          >
            <span class="material-symbols-outlined text-[20px]">arrow_back</span>
            Back
          </button>
          <button
            :disabled="isStartingGeneration"
            class="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-8 py-3.5 rounded-full font-semibold shadow-lg shadow-primary/25 transition-all transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            @click="startVideoGeneration"
          >
            <span v-if="isStartingGeneration" class="material-symbols-outlined animate-spin text-[20px]">autorenew</span>
            <span v-else class="material-symbols-outlined text-[20px]">play_circle</span>
            <span>{{ isStartingGeneration ? 'Starting...' : 'Start Video Generation' }}</span>
          </button>
        </div>
      </div>
    </template>

    <!-- Step 4: Confirmation -->
    <template v-else-if="currentStep === 4">
      <div class="bg-surface-light rounded-2xl shadow-sm border border-border-light p-8 md:p-10 flex flex-col items-center text-center gap-6">
        <!-- Success Icon -->
        <div class="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
          <span class="material-symbols-outlined text-green-600 text-[48px]">check_circle</span>
        </div>

        <!-- Heading -->
        <div class="space-y-2">
          <h2 class="text-3xl md:text-4xl font-bold text-text-main tracking-tight">Video Generation Started!</h2>
          <p class="text-text-sub text-lg max-w-md">
            Your video is now being generated. This process may take a few minutes depending on the length of your script.
          </p>
        </div>

        <!-- Info Card -->
        <div class="w-full max-w-sm p-4 rounded-xl bg-primary/5 border border-primary/10">
          <div class="flex items-center gap-3">
            <span class="material-symbols-outlined text-primary">info</span>
            <p class="text-sm text-text-sub text-left">
              You can track the progress in real-time on the video details page.
            </p>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="flex flex-col sm:flex-row gap-4 pt-4">
          <NuxtLink
            :to="`/videos/${videoId}`"
            class="flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white px-8 py-3.5 rounded-full font-semibold shadow-lg shadow-primary/25 transition-all"
          >
            <span class="material-symbols-outlined text-[20px]">visibility</span>
            View Progress
          </NuxtLink>
          <NuxtLink
            to="/videos"
            class="flex items-center justify-center gap-2 border border-border-light text-text-main hover:bg-gray-50 px-8 py-3.5 rounded-full font-semibold transition-all"
          >
            <span class="material-symbols-outlined text-[20px]">video_library</span>
            Back to Videos
          </NuxtLink>
        </div>
      </div>
    </template>
  </div>
</template>
