<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Sun,
  Moon,
  Monitor,
  Sparkles,
  Feather,
  CalendarClock,
  Plus,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  ShieldCheck,
  LogOut,
} from 'lucide-vue-next'
import type { StyleTheme, TextSizePreference, ThemePreference } from '@/types/domain'
import { useAppStore } from '@/stores/appStore'
import { useAuthStore } from '@/stores/authStore'
import {
  applyImportedPlannerData,
  exportPlannerDataJson,
  flushCloudSave,
  resetCloudHydrationState,
  resetPlannerToDemoData,
  validatePlannerImport,
} from '@/services/storageCoordinator'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { DEFAULT_DEMO_DATE, formatFriendlyDate, getActualKualaLumpurDate } from '@/lib/dates'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'

const router = useRouter()
const appStore = useAppStore()
const authStore = useAuthStore()
const { showToast } = useToast()
const { confirm } = useConfirm()

// Account security (Change Password)
const currentPassword = ref('')
const newPassword = ref('')
const confirmNewPassword = ref('')
const passwordError = ref('')
const updatingPassword = ref(false)

async function handleChangePassword() {
  passwordError.value = ''
  if (newPassword.value.length < 8) {
    passwordError.value = 'New password must be at least 8 characters.'
    return
  }
  if (newPassword.value !== confirmNewPassword.value) {
    passwordError.value = 'New passwords do not match.'
    return
  }
  updatingPassword.value = true
  try {
    const res = await authStore.changePassword(currentPassword.value, newPassword.value)
    if (!res.ok) {
      passwordError.value = res.error ?? 'Could not update password.'
      return
    }
    currentPassword.value = ''
    newPassword.value = ''
    confirmNewPassword.value = ''
    showToast('Password updated — other devices signed out')
  } finally {
    updatingPassword.value = false
  }
}

async function handleSignOut() {
  await flushCloudSave()
  await authStore.logout()
  resetCloudHydrationState()
  await router.replace('/login')
}

const styleThemeOptions: {
  value: StyleTheme
  label: string
  badge: string
  description: string
  fontPreview: string
  swatches: string[]
  icon: typeof Feather
}[] = [
  {
    value: 'clean',
    label: 'Zen Calm',
    badge: 'Default',
    description: 'Crisp Inter typography, warm stationery paper & pine ink.',
    fontPreview: 'Calm, structured & minimal',
    swatches: ['#FAF8F5', '#2E5E4E', '#486882', '#AE624E'],
    icon: Feather,
  },
  {
    value: 'cute',
    label: 'Cute (Pebble)',
    badge: 'Stacked Pebble',
    description: 'Warm oat-beige linen, espresso-charcoal pills, matte-pastel pebbles & Plus Jakarta Sans typography.',
    fontPreview: 'Tactile, playful & calm',
    swatches: ['#EDE8E2', '#1E1C1A', '#8FBFA8', '#E8A0A8', '#E89B72', '#D6CFC7'],
    icon: Sparkles,
  },
]

const themeOptions: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Warm Light', icon: Sun },
  { value: 'dark', label: 'Quiet Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]

const textSizeOptions: { value: TextSizePreference; label: string; hint: string }[] = [
  { value: 'normal', label: 'Standard', hint: '16px base' },
  { value: 'large', label: 'Large', hint: '18px base' },
  { value: 'xlarge', label: 'Extra Large', hint: '20px base' },
]

// Affirmations management
const newAffirmation = ref('')

function handleAddAffirmation() {
  if (!newAffirmation.value.trim()) return
  appStore.addAffirmation(newAffirmation.value)
  newAffirmation.value = ''
  showToast('Affirmation added')
}

// JSON Export
function handleExportJson() {
  const json = exportPlannerDataJson()
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `my-2027-life-planner-backup-${appStore.currentToday}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  showToast('Backup exported as JSON')
}

// JSON Import (with validation & confirmation before replacing existing data)
const fileInputRef = ref<HTMLInputElement | null>(null)
const importError = ref('')

function triggerImportPicker() {
  importError.value = ''
  fileInputRef.value?.click()
}

async function handleImportFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  importError.value = ''
  try {
    const raw = await file.text()
    const result = validatePlannerImport(raw)
    if (!result.valid || !result.data) {
      importError.value = result.error ?? 'Invalid backup file.'
      showToast('Import cancelled — file could not be validated', 'warn')
      return
    }

    const ok = await confirm({
      title: 'Replace current data with backup?',
      description: `Valid backup detected (schema v${result.data.schemaVersion}). Importing will replace your current local planner data. Your existing data will not be touched if you cancel.`,
      confirmLabel: 'Import Backup',
      tone: 'caution',
    })
    if (!ok) return

    await applyImportedPlannerData(result.data)
    showToast('Backup imported and synced to cloud')
  } catch {
    importError.value = 'Unable to read the selected file. Existing data was preserved.'
    showToast('Import failed — existing data preserved', 'warn')
  }
}

async function handleResetDemo() {
  const ok = await confirm({
    title: 'Reset to 2027 Demo Data?',
    description:
      'This will restore the original seeded dataset anchored at Monday, 4 January 2027. Any custom edits in your cloud account will be replaced.',
    confirmLabel: 'Reset Demo Data',
    tone: 'caution',
  })
  if (!ok) return
  await resetPlannerToDemoData()
  showToast('Original 2027 demo dataset restored')
}
</script>

<template>
  <div class="space-y-6 max-w-4xl">
    <header>
      <div class="text-xs font-medium uppercase tracking-[0.1em] text-[var(--accent-primary)]">
        Preferences & Local Backup
      </div>
      <h1 class="mt-1 font-display text-3xl font-normal text-[var(--text-primary)]">
        Settings & Data
      </h1>
      <p class="mt-1 text-sm text-[var(--text-muted)]">
        All changes save automatically to your browser’s local storage. Export a JSON backup anytime.
      </p>
    </header>

    <!-- Theme Preference -->
    <UiCard>
      <h2 class="font-display text-lg font-medium text-[var(--text-primary)] mb-1">
        Appearance
      </h2>
      <p class="text-xs text-[var(--text-muted)] mb-4">
        Pick your visual theme, light/dark mode, and reading size.
      </p>

      <!-- Visual Theme Selector -->
      <div class="mb-5">
        <h3 class="text-sm font-semibold text-foreground mb-1">Visual Theme</h3>
        <p class="text-xs text-muted-foreground mb-3">
          Switch between the default Zen Calm look or Cute pastel stationery with bigger rounded typography.
        </p>
        <div class="grid gap-3 sm:grid-cols-2">
          <button
            v-for="opt in styleThemeOptions"
            :key="opt.value"
            type="button"
            :aria-pressed="appStore.settings.styleTheme === opt.value"
            :class="[
              'flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all cursor-pointer',
              appStore.settings.styleTheme === opt.value
                ? 'border-primary bg-primary/10 shadow-xs'
                : 'border-border bg-background/70 hover:border-input',
            ]"
            @click="appStore.setStyleTheme(opt.value); showToast(`${opt.label} theme applied`)"
          >
            <div class="flex w-full items-center justify-between gap-2">
              <span class="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                <component :is="opt.icon" class="size-4 text-primary" />
                <span>{{ opt.label }}</span>
              </span>
              <span
                class="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground"
              >
                {{ opt.badge }}
              </span>
            </div>
            <p class="text-xs text-muted-foreground leading-relaxed">
              {{ opt.description }}
            </p>
            <div class="flex w-full items-center justify-between pt-1">
              <span
                class="text-xs font-medium text-foreground/85"
                :style="{
                  fontFamily:
                    opt.value === 'cute'
                      ? `'Plus Jakarta Sans', sans-serif`
                      : `'Inter', sans-serif`,
                }"
              >
                {{ opt.fontPreview }}
              </span>
              <div class="flex items-center gap-1">
                <span
                  v-for="hex in opt.swatches"
                  :key="hex"
                  class="size-3.5 rounded-full border border-border/80"
                  :style="{ backgroundColor: hex }"
                />
              </div>
            </div>
          </button>
        </div>
      </div>

      <div class="pt-5 border-t border-border/80">
        <h3 class="text-sm font-semibold text-foreground mb-1">Colour Mode</h3>
        <p class="text-xs text-muted-foreground mb-3">
          Works with both Zen Calm and Cute (Pebble) themes.
        </p>
        <div class="grid gap-2.5 sm:grid-cols-3">
          <button
            v-for="opt in themeOptions"
            :key="opt.value"
            type="button"
            :aria-pressed="appStore.settings.theme === opt.value"
            :class="[
              'flex items-center justify-center gap-2 rounded-xl border py-3 px-4 text-sm font-medium transition-all cursor-pointer',
              appStore.settings.theme === opt.value
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 text-[var(--text-secondary)] hover:border-[var(--border-strong)]',
            ]"
            @click="appStore.setTheme(opt.value)"
          >
            <component :is="opt.icon" class="h-4 w-4" />
            <span>{{ opt.label }}</span>
          </button>
        </div>
      </div>

      <div class="mt-5 pt-5 border-t border-border/80">
        <h3 class="text-sm font-semibold text-foreground mb-1">Text Size</h3>
        <p class="text-xs text-muted-foreground mb-3">
          Adjust overall reading comfort across all screens.
        </p>
        <div class="grid gap-2.5 sm:grid-cols-3">
          <button
            v-for="opt in textSizeOptions"
            :key="opt.value"
            type="button"
            :aria-pressed="appStore.settings.textSize === opt.value"
            :class="[
              'flex flex-col items-center justify-center rounded-xl border py-2.5 px-4 transition-all cursor-pointer',
              appStore.settings.textSize === opt.value
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border bg-background/70 text-secondary-foreground hover:border-input',
            ]"
            @click="appStore.setTextSize(opt.value)"
          >
            <span class="text-sm font-medium">{{ opt.label }}</span>
            <span class="text-xs opacity-75">{{ opt.hint }}</span>
          </button>
        </div>
      </div>
    </UiCard>

    <!-- Demo Date vs Actual Date Mode -->
    <UiCard>
      <div class="flex items-start gap-3 mb-4">
        <div
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
        >
          <CalendarClock class="h-4.5 w-4.5" />
        </div>
        <div>
          <h2 class="font-display text-lg font-medium text-[var(--text-primary)]">
            Date Mode (Asia/Kuala_Lumpur)
          </h2>
          <p class="text-xs text-[var(--text-muted)]">
            Switch between a controllable Demo Date (default Monday, 4 January 2027) or today’s actual KL date.
          </p>
        </div>
      </div>

      <div class="grid gap-3 sm:grid-cols-2 mb-4">
        <button
          type="button"
          :class="[
            'rounded-xl border p-3.5 text-left transition-all cursor-pointer',
            appStore.settings.dateMode === 'demo'
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]/70'
              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 hover:border-[var(--border-strong)]',
          ]"
          @click="appStore.setDateMode('demo')"
        >
          <div class="text-sm font-medium text-[var(--text-primary)]">Demo Date Mode</div>
          <div class="mt-0.5 text-xs text-[var(--text-muted)]">
            Simulated date: {{ formatFriendlyDate(appStore.settings.demoDate) }}
          </div>
        </button>

        <button
          type="button"
          :class="[
            'rounded-xl border p-3.5 text-left transition-all cursor-pointer',
            appStore.settings.dateMode === 'actual'
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]/70'
              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 hover:border-[var(--border-strong)]',
          ]"
          @click="appStore.setDateMode('actual')"
        >
          <div class="text-sm font-medium text-[var(--text-primary)]">Actual Date Mode</div>
          <div class="mt-0.5 text-xs text-[var(--text-muted)]">
            Live Kuala Lumpur: {{ formatFriendlyDate(getActualKualaLumpurDate()) }}
          </div>
        </button>
      </div>

      <div v-if="appStore.settings.dateMode === 'demo'" class="flex flex-wrap items-center gap-3">
        <div class="w-48">
          <UiInput
            type="date"
            :model-value="appStore.settings.demoDate"
            @update:model-value="appStore.setDemoDate($event)"
          />
        </div>
        <UiButton
          variant="ghost"
          size="sm"
          @click="appStore.setDemoDate(DEFAULT_DEMO_DATE); showToast('Demo date reset to 4 Jan 2027')"
        >
          Reset to 4 Jan 2027
        </UiButton>
      </div>
    </UiCard>

    <!-- Daily Affirmations Manager -->
    <UiCard>
      <h2 class="font-display text-lg font-medium text-[var(--text-primary)] mb-1">
        Daily Affirmations
      </h2>
      <p class="text-xs text-[var(--text-muted)] mb-4">
        Gentle reminders rotated at the top of your Today view.
      </p>

      <ul class="space-y-2 mb-4">
        <li
          v-for="(aff, idx) in appStore.settings.affirmations"
          :key="idx"
          class="flex items-center gap-2"
        >
          <UiInput
            :model-value="aff"
            @update:model-value="appStore.updateAffirmation(idx, $event)"
          />
          <button
            type="button"
            class="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--val-terracotta)] cursor-pointer"
            aria-label="Remove affirmation"
            @click="appStore.removeAffirmation(idx)"
          >
            <Trash2 class="h-4 w-4" />
          </button>
        </li>
      </ul>

      <form class="flex flex-wrap gap-2" @submit.prevent="handleAddAffirmation">
        <UiInput
          v-model="newAffirmation"
          placeholder="Add a calm reminder for your mornings…"
          class="flex-1 min-w-[220px]"
        />
        <UiButton type="submit" variant="secondary">
          <Plus class="h-4 w-4" />
          <span>Add</span>
        </UiButton>
      </form>
    </UiCard>

    <!-- Data Portability & Reset -->
    <UiCard>
      <h2 class="font-display text-lg font-medium text-[var(--text-primary)] mb-1">
        Data Backup & Demo Reset
      </h2>
      <p class="text-xs text-[var(--text-muted)] mb-4">
        Export a versioned JSON snapshot, restore a validated backup, or return to the original 2027 demo dataset.
      </p>

      <div class="flex flex-wrap items-center gap-3">
        <UiButton variant="secondary" @click="handleExportJson">
          <Download class="h-4 w-4" />
          <span>Export JSON Backup</span>
        </UiButton>

        <UiButton variant="secondary" @click="triggerImportPicker">
          <Upload class="h-4 w-4" />
          <span>Import JSON Backup</span>
        </UiButton>
        <input
          ref="fileInputRef"
          type="file"
          accept="application/json,.json"
          class="hidden"
          @change="handleImportFile"
        />

        <UiButton variant="caution" @click="handleResetDemo">
          <RotateCcw class="h-4 w-4" />
          <span>Reset Demo Data</span>
        </UiButton>
      </div>

      <p
        v-if="importError"
        class="mt-3 rounded-xl bg-[var(--val-terracotta-soft)] px-3.5 py-2.5 text-xs text-[var(--val-terracotta)]"
      >
        {{ importError }}
      </p>
    </UiCard>

    <!-- Account & Security -->
    <UiCard>
      <div class="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 class="flex items-center gap-2 font-display text-lg font-medium text-[var(--text-primary)]">
            <ShieldCheck class="h-4 w-4 text-[var(--accent-primary)]" />
            <span>Account &amp; Security</span>
          </h2>
          <p class="text-xs text-[var(--text-muted)] mt-0.5">
            Signed in as <strong class="text-[var(--text-primary)]">{{ authStore.user?.username ?? 'Personal User' }}</strong> · Synced with Cloudflare D1.
          </p>
        </div>

        <UiButton variant="secondary" size="sm" @click="handleSignOut">
          <LogOut class="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </UiButton>
      </div>

      <form class="space-y-3 max-w-md" @submit.prevent="handleChangePassword">
        <div class="text-xs font-medium text-[var(--text-secondary)]">Change Password</div>
        <UiInput
          v-model="currentPassword"
          type="password"
          autocomplete="current-password"
          placeholder="Current password"
          required
        />
        <UiInput
          v-model="newPassword"
          type="password"
          autocomplete="new-password"
          placeholder="New password (at least 8 characters)"
          required
        />
        <UiInput
          v-model="confirmNewPassword"
          type="password"
          autocomplete="new-password"
          placeholder="Confirm new password"
          required
        />

        <p
          v-if="passwordError"
          class="rounded-xl bg-[var(--val-terracotta-soft)] px-3.5 py-2 text-xs text-[var(--val-terracotta)]"
        >
          {{ passwordError }}
        </p>

        <UiButton type="submit" size="sm" :disabled="updatingPassword">
          {{ updatingPassword ? 'Updating…' : 'Update Password' }}
        </UiButton>
      </form>
    </UiCard>
  </div>
</template>
