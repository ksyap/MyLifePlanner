<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-vue-next'
import { useToast } from '@/composables/useToast'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'

type PomodoroMode = 'focus' | 'shortBreak' | 'longBreak'

const MODE_CONFIG: Record<PomodoroMode, { label: string; defaultMinutes: number; hint: string }> = {
  focus: { label: 'Focus', defaultMinutes: 25, hint: 'One calm block of single-tasking.' },
  shortBreak: { label: 'Short Break', defaultMinutes: 5, hint: 'Step away, stretch, or sip water.' },
  longBreak: { label: 'Long Break', defaultMinutes: 15, hint: 'Unwind and let your mind settle.' },
}

const FOCUS_PRESETS = [15, 25, 45] as const

const { showToast } = useToast()

const mode = ref<PomodoroMode>('focus')
const focusMinutes = ref<number>(25)
const remainingSeconds = ref<number>(25 * 60)
const isRunning = ref(false)
const soundEnabled = ref(true)
const completedRounds = ref(0)
const focusNote = ref('')

let intervalId: number | undefined
let targetEndMs = 0

const totalSeconds = computed(() => {
  if (mode.value === 'focus') return focusMinutes.value * 60
  return MODE_CONFIG[mode.value].defaultMinutes * 60
})

const progressPercent = computed(() => {
  if (totalSeconds.value <= 0) return 0
  const elapsed = totalSeconds.value - remainingSeconds.value
  return Math.max(0, Math.min(100, (elapsed / totalSeconds.value) * 100))
})

const formattedTime = computed(() => {
  const mins = Math.floor(remainingSeconds.value / 60)
  const secs = remainingSeconds.value % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
})

function playGentleChime() {
  if (!soundEnabled.value || typeof window === 'undefined') return
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    const notes = [523.25, 659.25] // C5 -> E5 soft chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.22)
      gain.gain.setValueAtTime(0.001, now + idx * 0.22)
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.22 + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.22 + 0.65)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + idx * 0.22)
      osc.stop(now + idx * 0.22 + 0.7)
    })
  } catch {
    // Ignore audio context restrictions
  }
}

function stopTimer() {
  isRunning.value = false
  if (intervalId !== undefined) {
    window.clearInterval(intervalId)
    intervalId = undefined
  }
}

function handleComplete(skipped = false) {
  stopTimer()
  if (!skipped) {
    playGentleChime()
  }

  if (mode.value === 'focus') {
    if (!skipped) {
      completedRounds.value += 1
      showToast('Focus session complete — time for a gentle break')
    }
    const nextMode: PomodoroMode =
      completedRounds.value > 0 && completedRounds.value % 4 === 0 ? 'longBreak' : 'shortBreak'
    mode.value = nextMode
    remainingSeconds.value = MODE_CONFIG[nextMode].defaultMinutes * 60
  } else {
    if (!skipped) {
      showToast('Break complete — ready whenever you are', 'info')
    }
    mode.value = 'focus'
    remainingSeconds.value = focusMinutes.value * 60
  }
}

function startTimer() {
  if (isRunning.value) return
  if (remainingSeconds.value <= 0) {
    remainingSeconds.value = totalSeconds.value
  }
  isRunning.value = true
  targetEndMs = Date.now() + remainingSeconds.value * 1000
  intervalId = window.setInterval(() => {
    const left = Math.max(0, Math.ceil((targetEndMs - Date.now()) / 1000))
    remainingSeconds.value = left
    if (left <= 0) {
      handleComplete(false)
    }
  }, 250)
}

function toggleRun() {
  if (isRunning.value) {
    stopTimer()
  } else {
    startTimer()
  }
}

function resetTimer() {
  stopTimer()
  remainingSeconds.value = totalSeconds.value
}

function selectMode(next: PomodoroMode) {
  stopTimer()
  mode.value = next
  remainingSeconds.value =
    next === 'focus' ? focusMinutes.value * 60 : MODE_CONFIG[next].defaultMinutes * 60
}

function selectFocusPreset(minutes: number) {
  stopTimer()
  focusMinutes.value = minutes
  if (mode.value === 'focus') {
    remainingSeconds.value = minutes * 60
  }
}

onUnmounted(() => {
  stopTimer()
})
</script>

<template>
  <UiCard>
    <div class="flex flex-wrap items-start justify-between gap-2 mb-4">
      <div>
        <h2 class="flex items-center gap-2 text-base font-semibold text-foreground">
          <Timer class="size-4 text-primary" />
          <span>Pomodoro Focus</span>
        </h2>
        <p class="mt-0.5 text-xs text-muted-foreground">
          {{ MODE_CONFIG[mode].hint }}
        </p>
      </div>

      <div class="flex items-center gap-1.5">
        <div class="inline-flex rounded-lg border border-border bg-secondary/70 p-0.5 text-xs">
          <button
            v-for="m in (['focus', 'shortBreak', 'longBreak'] as PomodoroMode[])"
            :key="m"
            type="button"
            :class="[
              'rounded-md px-2 py-1 font-medium transition-colors cursor-pointer',
              mode === m
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            ]"
            @click="selectMode(m)"
          >
            {{ MODE_CONFIG[m].label }}
          </button>
        </div>

        <button
          type="button"
          class="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
          :title="soundEnabled ? 'Mute completion chime' : 'Enable completion chime'"
          :aria-label="soundEnabled ? 'Mute completion chime' : 'Enable completion chime'"
          @click="soundEnabled = !soundEnabled"
        >
          <Volume2 v-if="soundEnabled" class="size-4" />
          <VolumeX v-else class="size-4" />
        </button>
      </div>
    </div>

    <div class="rounded-2xl border border-border/80 bg-secondary/35 px-4 py-5 text-center space-y-4">
      <!-- Countdown Display -->
      <div class="space-y-2">
        <div class="font-display text-5xl sm:text-6xl font-normal tracking-tight tabular-nums text-foreground">
          {{ formattedTime }}
        </div>

        <!-- Calm Progress Bar -->
        <div class="mx-auto max-w-xs h-1.5 w-full overflow-hidden rounded-full bg-secondary">
          <div
            class="h-full rounded-full bg-primary transition-all duration-300"
            :style="{ width: `${progressPercent}%` }"
          />
        </div>
      </div>

      <!-- Optional Ephemeral Focus Note -->
      <div class="mx-auto max-w-sm">
        <input
          v-model="focusNote"
          type="text"
          placeholder="Focusing on… (optional)"
          class="w-full rounded-lg border border-transparent bg-card/70 px-3 py-1.5 text-center text-xs text-foreground placeholder:text-muted-foreground focus:border-primary/40 focus:outline-none transition-colors"
        />
      </div>

      <!-- Controls -->
      <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
        <UiButton size="sm" class="min-w-[104px]" @click="toggleRun">
          <Pause v-if="isRunning" class="h-3.5 w-3.5" />
          <Play v-else class="h-3.5 w-3.5" />
          <span>{{ isRunning ? 'Pause' : 'Start' }}</span>
        </UiButton>

        <UiButton
          variant="secondary"
          size="sm"
          title="Reset timer"
          @click="resetTimer"
        >
          <RotateCcw class="h-3.5 w-3.5" />
          <span>Reset</span>
        </UiButton>

        <UiButton
          variant="ghost"
          size="sm"
          title="Skip to next phase"
          @click="handleComplete(true)"
        >
          <SkipForward class="h-3.5 w-3.5" />
          <span>Skip</span>
        </UiButton>
      </div>

      <!-- Focus Duration Presets & Session Rounds -->
      <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-xs text-muted-foreground">
        <div v-if="mode === 'focus'" class="flex items-center gap-1">
          <span class="mr-1">Length:</span>
          <button
            v-for="mins in FOCUS_PRESETS"
            :key="mins"
            type="button"
            :class="[
              'rounded-md px-2 py-0.5 tabular-nums transition-colors cursor-pointer',
              focusMinutes === mins
                ? 'bg-primary/15 text-primary font-medium'
                : 'hover:bg-accent hover:text-foreground',
            ]"
            @click="selectFocusPreset(mins)"
          >
            {{ mins }}m
          </button>
        </div>
        <div v-else class="text-xs text-muted-foreground">
          {{ MODE_CONFIG[mode].label }} · {{ MODE_CONFIG[mode].defaultMinutes }}m
        </div>

        <div class="flex items-center gap-1.5" title="Focus rounds completed this session">
          <span class="tabular-nums">{{ completedRounds }} {{ completedRounds === 1 ? 'round' : 'rounds' }}</span>
          <div class="flex items-center gap-1">
            <span
              v-for="n in 4"
              :key="n"
              :class="[
                'h-2 w-2 rounded-full transition-colors',
                completedRounds > 0 && ((completedRounds - 1) % 4) + 1 >= n
                  ? 'bg-primary'
                  : 'bg-border',
              ]"
            />
          </div>
        </div>
      </div>
    </div>
  </UiCard>
</template>
