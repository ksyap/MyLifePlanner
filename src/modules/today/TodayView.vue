<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import {
  RefreshCw,
  SlidersHorizontal,
  Eye,
  EyeOff,
  Target,
  Wallet,
  ArrowRight,
} from 'lucide-vue-next'
import { useAppStore } from '@/stores/appStore'
import { useGoalsStore } from '@/modules/goals/goalsStore'
import { useFinanceStore } from '@/modules/finance/financeStore'
import { useWeeklyStore } from '@/modules/weekly/weeklyStore'
import { useMonthlyStore } from '@/modules/monthly/monthlyStore'
import { useHabitsStore } from '@/modules/habits/habitsStore'
import {
  formatFriendlyDate,
  formatMonthYear,
  getWeekStart,
  getYearMonth,
} from '@/lib/dates'
import { formatPercent, formatRM } from '@/lib/currency'
import UiButton from '@/components/ui/UiButton.vue'
import UiCard from '@/components/ui/UiCard.vue'
import ValueDot from '@/components/ValueDot.vue'
import WeeklyStripNav from '@/modules/today/components/WeeklyStripNav.vue'
import PebbleStackIllustration from '@/modules/today/components/PebbleStackIllustration.vue'
import TodayFocusCard from '@/modules/today/components/TodayFocusCard.vue'
import PomodoroCard from '@/modules/today/components/PomodoroCard.vue'
import CurrentlyReadingCard from '@/modules/today/components/CurrentlyReadingCard.vue'
import DailyHabitsCard from '@/modules/today/components/DailyHabitsCard.vue'
import EveningCheckInCard from '@/modules/today/components/EveningCheckInCard.vue'
import DailySchedulePanel from '@/modules/today/components/DailySchedulePanel.vue'

const appStore = useAppStore()
const goalsStore = useGoalsStore()
const financeStore = useFinanceStore()
const weeklyStore = useWeeklyStore()
const monthlyStore = useMonthlyStore()
const habitsStore = useHabitsStore()

const isCutePebble = computed(() => appStore.settings.styleTheme === 'cute')

const selectedDate = ref(appStore.currentToday)
const customizeOpen = ref(false)

watch(
  () => appStore.currentToday,
  (nextToday) => {
    selectedDate.value = nextToday
  }
)

const shortGreeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
})

const widgets = computed(() => appStore.settings.dashboardWidgets)
const activeMonth = computed(() => getYearMonth(selectedDate.value))
const activeWeekStart = computed(() => getWeekStart(selectedDate.value))
const activeMonthlyPlan = computed(() => monthlyStore.getPlan(activeMonth.value))
const activeWeeklyPlan = computed(() => weeklyStore.getPlan(activeWeekStart.value))
const financeSummary = computed(() => financeStore.getMonthlySummary(activeMonth.value))

// Gentle daily rhythm breakdown for Cute (Pebble) Hero Card
const pebbleDailyStats = computed(() => {
  const scheduledHabits = habitsStore.getHabitsForDate(selectedDate.value)
  const habitsDone = scheduledHabits.filter((h) => {
    const s = habitsStore.getHabitStatus(h.id, selectedDate.value)
    return s === 'completed' || s === 'mvd'
  }).length

  const todayActions = habitsStore.getActionsForDate(selectedDate.value, appStore.currentToday)
  const pinnedFocus = todayActions.filter((a) => a.pinnedToday)
  const pinnedDone = pinnedFocus.filter((a) => a.completed).length
  const otherTodayActions = todayActions.filter((a) => !a.pinnedToday)
  const otherDone = otherTodayActions.filter((a) => a.completed).length

  const total = scheduledHabits.length + todayActions.length
  const completed = habitsDone + pinnedDone + otherDone
  const overallPercent = total === 0 ? 0 : Math.round((completed / total) * 100)

  return {
    overallPercent,
    categories: [
      {
        label: 'Habits',
        done: habitsDone,
        total: scheduledHabits.length,
        percent: scheduledHabits.length ? Math.round((habitsDone / scheduledHabits.length) * 100) : 0,
        color: '#8FBFA8',
      },
      {
        label: 'Top Focus',
        done: pinnedDone,
        total: pinnedFocus.length,
        percent: pinnedFocus.length ? Math.round((pinnedDone / pinnedFocus.length) * 100) : 0,
        color: '#E8A0A8',
      },
      {
        label: 'Actions',
        done: otherDone,
        total: otherTodayActions.length,
        percent: otherTodayActions.length ? Math.round((otherDone / otherTodayActions.length) * 100) : 0,
        color: '#E89B72',
      },
    ],
  }
})

const widgetItems: { key: keyof typeof appStore.settings.dashboardWidgets; label: string }[] = [
  { key: 'showPomodoro', label: 'Pomodoro Focus' },
  { key: 'showCurrentlyReading', label: 'Currently Reading' },
  { key: 'showHabits', label: 'Today’s Habits · Weekly Grid' },
  { key: 'showSchedule', label: 'Gentle Schedule' },
  { key: 'showGoalsSummary', label: 'Direction Glance' },
  { key: 'showFinanceSummary', label: 'Monthly Finance Glance' },
]
</script>

<template>
  <div class="space-y-6">
    <!-- Unified Top Hero + Weekly Strip + Theme/Intention Card -->
    <section
      :class="[
        'relative overflow-hidden border border-border/80 bg-card p-5 sm:p-7 shadow-[0_1px_2px_rgba(28,27,25,0.03)] dark:shadow-none',
        isCutePebble ? 'rounded-3xl' : 'rounded-2xl bg-journal-dots',
      ]"
    >
      <div class="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div class="space-y-2 max-w-2xl flex-1">
          <h1 class="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            {{ shortGreeting }}.
          </h1>
          <p class="text-sm sm:text-base text-muted-foreground">
            {{ formatFriendlyDate(selectedDate) }}
          </p>

          <div class="flex items-start gap-2 pt-1">
            <blockquote
              class="border-l-2 border-primary/50 pl-3.5 text-sm sm:text-base italic font-editorial text-foreground/85"
            >
              “{{ appStore.currentAffirmation }}”
            </blockquote>
            <button
              type="button"
              class="no-print mt-0.5 shrink-0 rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-primary transition-colors cursor-pointer"
              title="Next daily affirmation"
              aria-label="Rotate daily affirmation"
              @click="appStore.rotateAffirmation()"
            >
              <RefreshCw class="size-3.5" />
            </button>
          </div>

          <!-- Cute (Pebble) Gentle Progress Breakdown -->
          <div
            v-if="isCutePebble"
            class="pt-3 grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center max-w-xl"
          >
            <div class="pr-4 sm:border-r sm:border-border">
              <div class="text-xs font-medium text-muted-foreground">Today’s Rhythm</div>
              <div class="text-3xl font-bold tabular-nums text-foreground leading-tight">
                {{ pebbleDailyStats.overallPercent }}%
              </div>
            </div>
            <div class="space-y-2">
              <div
                v-for="cat in pebbleDailyStats.categories"
                :key="cat.label"
                class="flex items-center gap-2.5 text-xs"
              >
                <span class="w-16 text-muted-foreground font-medium">{{ cat.label }}</span>
                <div class="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div
                    class="h-full rounded-full transition-all duration-500"
                    :style="{ width: `${cat.percent}%`, backgroundColor: cat.color }"
                  />
                </div>
                <span class="w-9 text-right font-semibold tabular-nums text-foreground">
                  {{ cat.done }}/{{ cat.total }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-col items-start lg:items-end gap-4">
          <!-- Minimal Stacked Pebbles Illustration (Cute Pebble theme) -->
          <PebbleStackIllustration
            v-if="isCutePebble"
            :progress="pebbleDailyStats.overallPercent"
            class="self-center lg:self-end"
          />

          <div class="flex flex-wrap items-center gap-2 no-print">
            <UiButton
              variant="outline"
              size="sm"
              @click="customizeOpen = !customizeOpen"
            >
              <SlidersHorizontal class="size-3.5" />
              <span>{{ customizeOpen ? 'Done' : 'Customize' }}</span>
            </UiButton>
            <RouterLink to="/weekly">
              <UiButton variant="secondary" size="sm">
                <span>Weekly Plan</span>
                <ArrowRight class="size-3.5" />
              </UiButton>
            </RouterLink>
          </div>
        </div>
      </div>

      <!-- Inline Widget Visibility Customizer -->
      <div
        v-if="customizeOpen"
        class="no-print mt-5 pt-5 border-t border-border/80 space-y-3"
      >
        <p class="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Today Modules Visibility
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          <button
            v-for="item in widgetItems"
            :key="item.key"
            type="button"
            class="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/90 px-3 py-2 text-xs text-left transition-colors hover:bg-accent/60 cursor-pointer"
            @click="appStore.toggleWidget(item.key)"
          >
            <span
              :class="
                widgets[item.key]
                  ? 'font-medium text-foreground'
                  : 'text-muted-foreground line-through'
              "
            >
              {{ item.label }}
            </span>
            <Eye v-if="widgets[item.key]" class="size-3.5 text-primary shrink-0" />
            <EyeOff v-else class="size-3.5 text-muted-foreground shrink-0" />
          </button>
        </div>
      </div>

      <!-- Integrated Weekly Strip Navigation -->
      <div class="mt-5 pt-5 border-t border-border/75">
        <WeeklyStripNav
          :selected-date="selectedDate"
          embedded
          @select-date="selectedDate = $event"
        />
      </div>

      <!-- Integrated Monthly Theme & Weekly Intention Strip (Boxed) -->
      <div
        v-if="activeMonthlyPlan.theme || activeWeeklyPlan.intention"
        class="mt-4 rounded-xl border border-border/75 bg-secondary/45 px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground"
      >
        <RouterLink
          v-if="activeMonthlyPlan.theme"
          to="/monthly"
          class="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
        >
          <span class="font-semibold uppercase tracking-wider text-primary">
            {{ formatMonthYear(activeMonth).split(' ')[0] }} Theme
          </span>
          <span class="text-foreground font-medium">{{ activeMonthlyPlan.theme }}</span>
        </RouterLink>
        <span
          v-if="activeMonthlyPlan.theme && activeWeeklyPlan.intention"
          class="hidden sm:inline opacity-40"
        >
          ·
        </span>
        <RouterLink
          v-if="activeWeeklyPlan.intention"
          to="/weekly"
          class="inline-flex items-center gap-1.5 min-w-0 hover:text-foreground transition-colors"
        >
          <span class="font-semibold uppercase tracking-wider text-primary shrink-0">
            This Week
          </span>
          <span class="truncate text-foreground/85">{{ activeWeeklyPlan.intention }}</span>
        </RouterLink>
      </div>
    </section>

    <!-- Main Calm Two-Column Layout -->
    <div
      :class="[
        'grid gap-6 items-start',
        widgets.showSchedule ? 'xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.95fr)]' : 'grid-cols-1',
      ]"
    >
      <!-- Left Column: Daily Essentials -->
      <div class="space-y-6">
        <TodayFocusCard :date="selectedDate" />

        <PomodoroCard v-if="widgets.showPomodoro" />

        <CurrentlyReadingCard v-if="widgets.showCurrentlyReading" />

        <!-- Optional Quiet Goals Glance -->
        <UiCard v-if="widgets.showGoalsSummary">
          <div class="flex items-center justify-between gap-2 mb-3">
            <div class="flex items-center gap-2">
              <Target class="h-4 w-4 text-[var(--accent-primary)]" />
              <h3 class="font-display text-base font-medium text-[var(--text-primary)]">
                Direction Glance
              </h3>
            </div>
            <RouterLink
              to="/goals"
              class="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--accent-primary)]"
            >
              <span>All Goals</span>
              <ArrowRight class="h-3 w-3" />
            </RouterLink>
          </div>
          <div class="grid gap-2.5 sm:grid-cols-2">
            <div
              v-for="goal in goalsStore.activeGoals.slice(0, 4)"
              :key="goal.id"
              class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-3"
            >
              <div class="flex items-center justify-between gap-2">
                <ValueDot :value-id="goal.valueId" show-label />
                <span class="text-[11px] tabular-nums text-[var(--text-muted)]">
                  {{ goalsStore.getGoalProgress(goal).completed }}/{{ goalsStore.getGoalProgress(goal).total }}
                </span>
              </div>
              <div class="mt-1 text-xs font-medium text-[var(--text-primary)] line-clamp-1">
                {{ goal.title }}
              </div>
            </div>
          </div>
        </UiCard>

        <!-- Optional Quiet Finance Glance -->
        <UiCard v-if="widgets.showFinanceSummary">
          <div class="flex items-center justify-between gap-2 mb-3">
            <div class="flex items-center gap-2">
              <Wallet class="h-4 w-4 text-[var(--accent-primary)]" />
              <h3 class="font-display text-base font-medium text-[var(--text-primary)]">
                {{ formatMonthYear(activeMonth) }} Cashflow
              </h3>
            </div>
            <RouterLink
              to="/finance"
              class="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--accent-primary)]"
            >
              <span>Details</span>
              <ArrowRight class="h-3 w-3" />
            </RouterLink>
          </div>
          <div class="grid grid-cols-3 gap-3 text-center">
            <div class="rounded-xl bg-[var(--bg-subtle)]/60 p-2.5">
              <div class="text-[11px] text-[var(--text-muted)]">Income</div>
              <div class="mt-0.5 text-sm font-medium tabular-nums text-[var(--text-primary)]">
                {{ formatRM(financeSummary.incomeSen, { showDecimals: false }) }}
              </div>
            </div>
            <div class="rounded-xl bg-[var(--bg-subtle)]/60 p-2.5">
              <div class="text-[11px] text-[var(--text-muted)]">Expenses</div>
              <div class="mt-0.5 text-sm font-medium tabular-nums text-[var(--text-primary)]">
                {{ formatRM(financeSummary.expenseSen, { showDecimals: false }) }}
              </div>
            </div>
            <div class="rounded-xl bg-[var(--accent-primary-soft)]/70 p-2.5">
              <div class="text-[11px] text-[var(--accent-primary)]">Saved</div>
              <div class="mt-0.5 text-sm font-medium tabular-nums text-[var(--accent-primary)]">
                {{ formatPercent(financeSummary.savingsRate) }}
              </div>
            </div>
          </div>
        </UiCard>

        <EveningCheckInCard :date="selectedDate" />
      </div>

      <!-- Right Column: Optional Daily Schedule -->
      <DailySchedulePanel v-if="widgets.showSchedule" :date="selectedDate" />
    </div>

    <!-- Full-Width Weekly Habit Grid (Bottom) -->
    <DailyHabitsCard v-if="widgets.showHabits" :date="selectedDate" />
  </div>
</template>
