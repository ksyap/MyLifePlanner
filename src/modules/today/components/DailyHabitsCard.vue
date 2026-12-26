<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Check, CircleDot, Repeat } from 'lucide-vue-next'
import type { Habit, HabitStatus, ISODate } from '@/types/domain'
import { useHabitsStore } from '@/modules/habits/habitsStore'
import { useValuesStore } from '@/modules/values/valuesStore'
import { useAppStore } from '@/stores/appStore'
import {
  getWeekDates,
  getWeekStart,
  isFutureDate,
  isHabitScheduledForDate,
} from '@/lib/dates'
import { getValueColorTokens } from '@/lib/colors'
import { cn } from '@/lib/utils'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'

const props = defineProps<{
  date: ISODate
}>()

const habitsStore = useHabitsStore()
const valuesStore = useValuesStore()
const appStore = useAppStore()

const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

const weekDates = computed(() => getWeekDates(getWeekStart(props.date)))
const habits = computed(() => habitsStore.activeHabits)

const scheduledToday = computed(() => habitsStore.getHabitsForDate(props.date))
const completedToday = computed(() =>
  scheduledToday.value.filter((h) => {
    const status = habitsStore.getHabitStatus(h.id, props.date)
    return status === 'completed' || status === 'mvd'
  }).length
)

const completionRateToday = computed(() => {
  if (scheduledToday.value.length === 0) return 0
  return Math.round((completedToday.value / scheduledToday.value.length) * 100)
})

const weekRangeText = computed(() => {
  const start = weekDates.value[0]
  const end = weekDates.value[6]
  return start && end ? `${start.slice(5)} → ${end.slice(5)}` : ''
})

function dayNum(isoDate: ISODate): string {
  return String(Number(isoDate.slice(8, 10)))
}

function getColor(valueId?: string) {
  return getValueColorTokens(valuesStore.getValueById(valueId)?.color)
}

function statusLabel(status: HabitStatus): string {
  if (status === 'completed') return 'Done'
  if (status === 'mvd') return 'MVD'
  return 'Open'
}

/** Calm weekly count for a single habit (excluding future dates) */
function getHabitWeekProgress(habit: Habit): { showedUp: number; scheduled: number } {
  let showedUp = 0
  let scheduled = 0
  for (const d of weekDates.value) {
    if (isFutureDate(d, appStore.currentToday)) continue
    if (!isHabitScheduledForDate(habit, d)) continue
    scheduled += 1
    const s = habitsStore.getHabitStatus(habit.id, d)
    if (s === 'completed' || s === 'mvd') showedUp += 1
  }
  return { showedUp, scheduled }
}
</script>

<template>
  <UiCard class="flex flex-col">
    <!-- Header matching MyPlanner Weekly Habit Grid -->
    <div class="flex flex-wrap items-start justify-between gap-2 pb-3">
      <div class="space-y-0.5">
        <h2 class="flex items-center gap-2 text-base font-semibold text-foreground">
          <Repeat class="size-4 text-primary" />
          <span>Today’s Habits · Weekly Grid</span>
        </h2>
        <p class="text-xs text-muted-foreground tabular-nums">
          {{ completedToday }} / {{ scheduledToday.length }} on {{ date }} ({{ completionRateToday }}%) ·
          {{ weekRangeText }}
        </p>
      </div>

      <div class="flex items-center gap-3">
        <div class="hidden sm:flex items-center gap-2.5 text-[11px] text-muted-foreground">
          <span class="inline-flex items-center gap-1">
            <span class="size-2.5 rounded-[3px] border border-input bg-background" />
            Open
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="size-2.5 rounded-[3px] border border-dashed border-primary bg-primary/15" />
            MVD
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="size-2.5 rounded-[3px] bg-primary" />
            Done
          </span>
        </div>

        <RouterLink to="/habits" class="text-xs font-medium text-primary hover:underline">
          All Habits
        </RouterLink>
      </div>
    </div>

    <!-- Weekly Grid Table -->
    <div v-if="habits.length > 0" class="overflow-x-auto -mx-1 px-1">
      <table class="w-full text-xs border-collapse min-w-[480px]">
        <thead>
          <tr class="border-b border-border/80 text-muted-foreground">
            <th class="text-left py-2 pr-3 font-medium">Habit</th>
            <th
              v-for="(isoDate, idx) in weekDates"
              :key="isoDate"
              :class="
                cn(
                  'text-center py-1.5 px-1 font-normal rounded-t-md',
                  isoDate === date && 'bg-primary/10 text-primary font-semibold'
                )
              "
            >
              <div class="text-[10px] font-medium uppercase tracking-wider">
                {{ WEEKDAY_SHORT[idx] }}
              </div>
              <div class="text-[11px] tabular-nums">{{ dayNum(isoDate) }}</div>
            </th>
            <th class="text-right py-2 pl-3 font-medium">Week</th>
          </tr>
        </thead>

        <tbody class="divide-y divide-border/60">
          <tr
            v-for="habit in habits"
            :key="habit.id"
            class="hover:bg-muted/30 transition-colors"
          >
            <td class="py-2.5 pr-3">
              <div class="flex items-start gap-2 min-w-0">
                <span
                  class="mt-1 size-2.5 rounded-full shrink-0"
                  :style="{ backgroundColor: getColor(habit.valueId).varName }"
                />
                <div class="min-w-0">
                  <div class="font-medium text-foreground truncate max-w-[200px] sm:max-w-[280px] lg:max-w-[340px]">
                    {{ habit.title }}
                  </div>
                  <div
                    class="text-[11px] text-muted-foreground truncate max-w-[200px] sm:max-w-[280px] lg:max-w-[340px]"
                    :title="`MVD: ${habit.mvdLabel}`"
                  >
                    MVD: {{ habit.mvdLabel }}
                  </div>
                </div>
              </div>
            </td>

            <td
              v-for="isoDate in weekDates"
              :key="`${habit.id}-${isoDate}`"
              :class="cn('py-2 px-1 text-center', isoDate === date && 'bg-primary/6')"
            >
              <template v-if="isHabitScheduledForDate(habit, isoDate)">
                <button
                  type="button"
                  :title="`${habit.title} (${isoDate}): ${statusLabel(habitsStore.getHabitStatus(habit.id, isoDate))} — click to cycle, right-click to step back`"
                  :aria-label="`${habit.title} on ${isoDate}: ${statusLabel(habitsStore.getHabitStatus(habit.id, isoDate))}`"
                  :aria-pressed="habitsStore.getHabitStatus(habit.id, isoDate) !== 'empty'"
                  :class="
                    cn(
                      'habit-cell-btn inline-flex size-7 items-center justify-center rounded-lg border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                      habitsStore.getHabitStatus(habit.id, isoDate) === 'empty' &&
                        'border-input bg-background/70 hover:border-primary/60',
                      isFutureDate(isoDate, appStore.currentToday) && 'opacity-45'
                    )
                  "
                  :style="
                    habitsStore.getHabitStatus(habit.id, isoDate) === 'completed'
                      ? {
                          backgroundColor: getColor(habit.valueId).varName,
                          borderColor: getColor(habit.valueId).varName,
                          color: 'var(--habit-check-fg, #FFFFFF)',
                        }
                      : habitsStore.getHabitStatus(habit.id, isoDate) === 'mvd'
                        ? {
                            backgroundColor: getColor(habit.valueId).softVarName,
                            borderColor: getColor(habit.valueId).varName,
                            borderStyle: 'dashed',
                            color: 'var(--habit-mvd-fg, ' + getColor(habit.valueId).varName + ')',
                          }
                        : undefined
                  "
                  @click="habitsStore.cycleHabitStatus(habit.id, isoDate, 'forward')"
                  @contextmenu.prevent="habitsStore.cycleHabitStatus(habit.id, isoDate, 'backward')"
                >
                  <Check
                    v-if="habitsStore.getHabitStatus(habit.id, isoDate) === 'completed'"
                    class="size-3.5 stroke-[2.5]"
                  />
                  <CircleDot
                    v-else-if="habitsStore.getHabitStatus(habit.id, isoDate) === 'mvd'"
                    class="size-3.5"
                  />
                </button>
              </template>
              <span
                v-else
                class="inline-flex size-7 items-center justify-center text-muted-foreground/35 select-none"
                title="Rest day for this habit"
              >
                ·
              </span>
            </td>

            <td class="py-2 pl-3 text-right whitespace-nowrap">
              <span
                class="inline-flex items-center rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium tabular-nums text-secondary-foreground"
                title="Days showed up (Full or MVD) vs scheduled so far this week"
              >
                {{ getHabitWeekProgress(habit).showedUp }}/{{ getHabitWeekProgress(habit).scheduled }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>

      <p class="mt-2.5 text-xs text-muted-foreground">
        Tap any square to cycle Open → MVD → Done (right-click on desktop to step back). MVD counts as showing up.
      </p>
    </div>

    <div
      v-else
      class="rounded-xl border border-dashed border-border/80 px-4 py-6 text-center space-y-3"
    >
      <p class="text-xs text-muted-foreground">
        No active habits yet. Add repeatable habits to track your Mon–Sun rhythm right here.
      </p>
      <RouterLink to="/habits">
        <UiButton size="sm">Manage Habits</UiButton>
      </RouterLink>
    </div>
  </UiCard>
</template>
