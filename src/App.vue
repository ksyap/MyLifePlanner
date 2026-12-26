<script setup lang="ts">
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppShell from '@/layouts/AppShell.vue'
import UiConfirmDialog from '@/components/ui/UiConfirmDialog.vue'
import UiToastContainer from '@/components/ui/UiToastContainer.vue'

const route = useRoute()
const isPublicRoute = computed(() => Boolean(route.meta.public))
</script>

<template>
  <RouterView v-if="isPublicRoute" />
  <AppShell v-else>
    <RouterView />
  </AppShell>
  <UiConfirmDialog />
  <UiToastContainer />
</template>
