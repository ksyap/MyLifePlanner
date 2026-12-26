<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Lock, Eye, EyeOff, ShieldCheck, ArrowRight } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/authStore'
import { ensureCloudHydrated } from '@/services/storageCoordinator'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const errorMessage = ref('')
const submitting = ref(false)

const isSetupMode = computed(() => authStore.checked && !authStore.hasUser)

onMounted(async () => {
  await authStore.checkStatus()
  if (authStore.authenticated) {
    await ensureCloudHydrated()
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/today'
    await router.replace(redirect)
  }
})

async function handleSubmit() {
  errorMessage.value = ''

  if (!username.value.trim() || !password.value) {
    errorMessage.value = 'Please enter your username and password.'
    return
  }

  if (isSetupMode.value) {
    if (password.value.length < 8) {
      errorMessage.value = 'Please choose a password of at least 8 characters.'
      return
    }
    if (password.value !== confirmPassword.value) {
      errorMessage.value = 'Passwords do not match.'
      return
    }
  }

  submitting.value = true
  try {
    const result = isSetupMode.value
      ? await authStore.setupAccount(username.value.trim(), password.value)
      : await authStore.login(username.value.trim(), password.value)

    if (!result.ok) {
      errorMessage.value = result.error ?? 'Authentication failed.'
      return
    }

    await ensureCloudHydrated(true)
    const redirect =
      typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
        ? route.query.redirect
        : '/today'
    await router.replace(redirect)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-background text-foreground flex flex-col items-center justify-center px-4 py-10">
    <div class="w-full max-w-md space-y-6">
      <!-- Brand Heading -->
      <div class="text-center space-y-2">
        <div
          class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/12 text-primary"
        >
          <ShieldCheck v-if="isSetupMode" class="h-6 w-6" />
          <Lock v-else class="h-5 w-5" />
        </div>
        <div class="text-xs font-medium uppercase tracking-[0.14em] text-primary">
          Personal Sanctuary · Cloud Synced
        </div>
        <h1 class="font-display text-3xl font-normal text-foreground">
          My 2027 Life Planner
        </h1>
        <p class="text-sm text-muted-foreground">
          {{
            isSetupMode
              ? 'Create your private account. Once created, registration is permanently locked to you.'
              : 'Sign in to access your private planner across all your devices.'
          }}
        </p>
      </div>

      <UiCard class="p-6 sm:p-7">
        <form class="space-y-4" @submit.prevent="handleSubmit">
          <div>
            <label
              for="login-username"
              class="block text-xs font-medium text-secondary-foreground mb-1.5"
            >
              Username or Email
            </label>
            <UiInput
              id="login-username"
              v-model="username"
              autocomplete="username"
              placeholder="e.g., ksyap"
              required
            />
          </div>

          <div>
            <label
              for="login-password"
              class="block text-xs font-medium text-secondary-foreground mb-1.5"
            >
              Password
            </label>
            <div class="relative">
              <UiInput
                id="login-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                :autocomplete="isSetupMode ? 'new-password' : 'current-password'"
                :placeholder="isSetupMode ? 'At least 8 characters' : 'Enter your password'"
                class="pr-10"
                required
              />
              <button
                type="button"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" class="h-4 w-4" />
                <Eye v-else class="h-4 w-4" />
              </button>
            </div>
          </div>

          <div v-if="isSetupMode">
            <label
              for="login-confirm-password"
              class="block text-xs font-medium text-secondary-foreground mb-1.5"
            >
              Confirm Password
            </label>
            <UiInput
              id="login-confirm-password"
              v-model="confirmPassword"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="Re-enter your password"
              required
            />
          </div>

          <p
            v-if="errorMessage"
            class="rounded-xl border border-[var(--val-terracotta)]/30 bg-[var(--val-terracotta)]/10 px-3.5 py-2.5 text-xs text-[var(--val-terracotta)]"
          >
            {{ errorMessage }}
          </p>

          <UiButton
            type="submit"
            class="w-full justify-center"
            :disabled="submitting || authStore.loading"
          >
            <span>
              {{
                submitting
                  ? isSetupMode
                    ? 'Creating account…'
                    : 'Signing in…'
                  : isSetupMode
                    ? 'Create Private Account'
                    : 'Sign In'
              }}
            </span>
            <ArrowRight v-if="!submitting" class="h-4 w-4" />
          </UiButton>
        </form>
      </UiCard>

      <p class="text-center text-xs text-muted-foreground">
        Protected with PBKDF2-SHA256 hashing &amp; HttpOnly session cookies on Cloudflare D1.
      </p>
    </div>
  </div>
</template>
