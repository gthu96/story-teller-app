<script setup lang="ts">
definePageMeta({
  layout: 'default',
})

useHead({
  title: 'Story Teller - AI Video Generation',
})
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <div class="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div class="text-center">
        <h1 class="text-4xl font-bold text-gray-900 mb-4">
          Welcome to Story Teller
        </h1>
        <p class="text-xl text-gray-600 mb-8">
          AI-powered short-form video generation
        </p>
        <div class="space-x-4">
          <NuxtLink
            to="/auth/login"
            class="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
          >
            Login
          </NuxtLink>
          <NuxtLink
            to="/auth/register"
            class="inline-flex items-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
          >
            Register
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>
