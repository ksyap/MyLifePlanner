<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Plus, Flag, Trash2 } from 'lucide-vue-next'
import type { CalendarCategory, CalendarEvent, ISODate, YearMonth } from '@/types/domain'
import { useCalendarStore } from '@/modules/calendar/calendarStore'
import { useAppStore } from '@/stores/appStore'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import {
  addDays,
  addMonths,
  formatDayMonth,
  formatFriendlyDate,
  formatMonthYear,
  formatWeekRange,
  getIsoWeekday,
  getMonthCalendarGrid,
  getShortWeekdayLabel,
  getWeekDates,
  getWeekStart,
  getYearMonth,
} from '@/lib/dates'
import { CALENDAR_CATEGORY_COLORS } from '@/lib/colors'
import DateNavigator from '@/components/DateNavigator.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'

const calendarStore = useCalendarStore()
const appStore = useAppStore()
const { showToast } = useToast()
const { confirm } = useConfirm()

const viewMode = ref<'month' | 'week' | 'year'>('month')
const viewTabs = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'year', label: 'Year' },
]

const categories: CalendarCategory[] = ['Personal', 'Family', 'Health', 'Learning', 'Travel']
const weekdayHeaders = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const selectedMonth = ref<YearMonth>(getYearMonth(appStore.currentToday))
const selectedWeekStart = ref<ISODate>(getWeekStart(appStore.currentToday))
const selectedYear = ref<number>(Number(appStore.currentToday.slice(0, 4)))
const selectedDay = ref<ISODate>(appStore.currentToday)

watch(
  () => appStore.currentToday,
  (next) => {
    selectedMonth.value = getYearMonth(next)
    selectedWeekStart.value = getWeekStart(next)
    selectedYear.value = Number(next.slice(0, 4))
    selectedDay.value = next
  }
)

const monthCells = computed(() => getMonthCalendarGrid(selectedMonth.value))
const weekDates = computed(() => getWeekDates(selectedWeekStart.value))
const yearMonths = computed<YearMonth[]>(() =>
  Array.from({ length: 12 }, (_, i) => `${selectedYear.value}-${i + 1 < 10 ? '0' : ''}${i + 1}`)
)

const showHolidays = computed(() => appStore.settings.showHolidaysOnCalendar)

function stepPeriod(delta: number) {
  if (viewMode.value === 'month') {
    selectedMonth.value = addMonths(selectedMonth.value, delta)
  } else if (viewMode.value === 'week') {
    selectedWeekStart.value = addDays(selectedWeekStart.value, delta * 7)
  } else {
    selectedYear.value += delta
  }
}

function goCurrentPeriod() {
  selectedMonth.value = getYearMonth(appStore.currentToday)
  selectedWeekStart.value = getWeekStart(appStore.currentToday)
  selectedYear.value = Number(appStore.currentToday.slice(0, 4))
  selectedDay.value = appStore.currentToday
}

const periodTitle = computed(() => {
  if (viewMode.value === 'month') return formatMonthYear(selectedMonth.value)
  if (viewMode.value === 'week') return formatWeekRange(selectedWeekStart.value)
  return `${selectedYear.value} Overview`
})

// Event Dialog
const eventDialogOpen = ref(false)
const editingEventId = ref<string | null>(null)
const evTitle = ref('')
const evDate = ref<ISODate>(appStore.currentToday)
const evEndDate = ref('')
const evAllDay = ref(false)
const evStartTime = ref('09:00')
const evEndTime = ref('10:30')
const evCategory = ref<CalendarCategory>('Personal')
const evNotes = ref('')

function openAddEvent(date?: ISODate) {
  editingEventId.value = null
  evTitle.value = ''
  evDate.value = date ?? selectedDay.value
  evEndDate.value = ''
  evAllDay.value = false
  evStartTime.value = '09:00'
  evEndTime.value = '10:30'
  evCategory.value = 'Personal'
  evNotes.value = ''
  eventDialogOpen.value = true
}

function openEditEvent(ev: CalendarEvent) {
  editingEventId.value = ev.id
  evTitle.value = ev.title
  evDate.value = ev.date
  evEndDate.value = ev.endDate ?? ''
  evAllDay.value = ev.allDay
  evStartTime.value = ev.startTime ?? '09:00'
  evEndTime.value = ev.endTime ?? '10:30'
  evCategory.value = ev.category
  evNotes.value = ev.notes ?? ''
  eventDialogOpen.value = true
}

function saveEvent() {
  if (!evTitle.value.trim()) return
  const payload = {
    title: evTitle.value,
    date: evDate.value,
    endDate: evEndDate.value || undefined,
    allDay: evAllDay.value,
    startTime: evAllDay.value ? undefined : evStartTime.value,
    endTime: evAllDay.value ? undefined : evEndTime.value,
    category: evCategory.value,
    notes: evNotes.value || undefined,
  }
  if (editingEventId.value) {
    calendarStore.updateEvent(editingEventId.value, payload)
    showToast('Event updated')
  } else {
    calendarStore.addEvent(payload)
    showToast('Event added to calendar')
  }
  eventDialogOpen.value = false
}

async function handleDeleteEvent() {
  if (!editingEventId.value) return
  const ok = await confirm({
    title: 'Delete this calendar event?',
    description: 'This event will be removed from your calendar.',
    confirmLabel: 'Delete Event',
    tone: 'caution',
  })
  if (!ok) return
  calendarStore.deleteEvent(editingEventId.value)
  eventDialogOpen.value = false
  showToast('Event deleted', 'info')
}

// Holidays Manager Dialog
const holidaysDialogOpen = ref(false)
const newHolDate = ref(`${appStore.currentToday.slice(0, 4)}-01-01`)
const newHolName = ref('')
const newHolRegion = ref('National')

function addCustomHoliday() {
  if (!newHolName.value.trim() || !newHolDate.value) return
  calendarStore.addHoliday({
    date: newHolDate.value,
    name: newHolName.value,
    region: newHolRegion.value,
  })
  newHolName.value = ''
  showToast('Holiday added')
}

const sortedHolidays = computed(() =>
  [...calendarStore.publicHolidays].sort((a, b) => a.date.localeCompare(b.date))
)
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <div class="text-xs font-medium uppercase tracking-[0.1em] text-[var(--accent-primary)]">
          Life · Malaysia Calendar
        </div>
        <h1 class="mt-1 font-display text-3xl font-normal text-[var(--text-primary)]">
          {{ periodTitle }}
        </h1>
        <p class="mt-1 text-sm text-[var(--text-muted)]">
          Appointments, family gatherings, and Malaysian public holidays at a gentle glance.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <UiButton variant="secondary" size="sm" @click="holidaysDialogOpen = true">
          <Flag class="h-3.5 w-3.5" />
          <span>MY Holidays</span>
        </UiButton>
        <UiButton @click="openAddEvent()">
          <Plus class="h-4 w-4" />
          <span>New Event</span>
        </UiButton>
      </div>
    </header>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <UiTabs v-model="viewMode" :tabs="viewTabs" />

      <div class="flex flex-wrap items-center gap-3">
        <label class="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
          <input
            type="checkbox"
            :checked="showHolidays"
            class="accent-[var(--accent-primary)] h-3.5 w-3.5 cursor-pointer"
            @change="appStore.setShowHolidays(!showHolidays)"
          />
          <span>Show MY Holidays</span>
        </label>

        <DateNavigator
          label=""
          current-label="Today"
          @prev="stepPeriod(-1)"
          @today="goCurrentPeriod"
          @next="stepPeriod(1)"
        />
      </div>
    </div>

    <!-- Subtle Category & Holiday Legend -->
    <div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <span
        v-for="cat in categories"
        :key="cat"
        class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium"
        :style="{
          backgroundColor: CALENDAR_CATEGORY_COLORS[cat].soft,
          color: CALENDAR_CATEGORY_COLORS[cat].color,
        }"
      >
        <span
          class="size-1.5 rounded-full"
          :style="{ backgroundColor: CALENDAR_CATEGORY_COLORS[cat].color }"
        />
        <span>{{ cat }}</span>
      </span>
      <span
        v-if="showHolidays"
        class="inline-flex items-center gap-1.5 rounded-full bg-[var(--val-sand-soft)] px-2.5 py-0.5 font-medium text-[var(--val-sand)]"
      >
        <span class="size-1.5 rounded-full bg-[var(--val-sand)]" />
        <span>MY Holiday</span>
      </span>
    </div>

    <!-- MONTH VIEW -->
    <div v-if="viewMode === 'month'" class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px] items-start">
      <UiCard :padded="false" class="overflow-hidden">
        <div class="grid grid-cols-7 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50">
          <div
            v-for="day in weekdayHeaders"
            :key="day"
            class="py-2.5 text-center text-xs font-medium text-[var(--text-muted)]"
          >
            {{ day }}
          </div>
        </div>

        <div class="grid grid-cols-7 divide-x divide-y divide-[var(--border-subtle)]/70">
          <div
            v-for="cell in monthCells"
            :key="cell.date"
            :class="[
              'min-h-[88px] sm:min-h-[104px] p-1.5 sm:p-2 transition-colors cursor-pointer',
              !cell.inCurrentMonth ? 'bg-[var(--bg-subtle)]/30 opacity-55' : 'bg-[var(--bg-surface)]',
              selectedDay === cell.date ? 'ring-2 ring-inset ring-[var(--accent-primary)]/50' : '',
            ]"
            @click="selectedDay = cell.date"
          >
            <div class="flex items-center justify-between">
              <span
                :class="[
                  'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs tabular-nums',
                  cell.date === appStore.currentToday
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] font-semibold'
                    : 'text-[var(--text-primary)]',
                ]"
              >
                {{ Number(cell.date.slice(8, 10)) }}
              </span>
            </div>

            <div class="mt-1 space-y-1">
              <div
                v-for="hol in showHolidays ? calendarStore.getHolidaysForDate(cell.date) : []"
                :key="hol.id"
                class="truncate rounded-md bg-[var(--val-sand-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--val-sand)]"
                :title="hol.name"
              >
                {{ hol.name }}
              </div>
              <button
                v-for="ev in calendarStore.getEventsForDate(cell.date).slice(0, 2)"
                :key="ev.id"
                type="button"
                class="block w-full truncate rounded-md px-1.5 py-0.5 text-left text-[10px] font-medium cursor-pointer"
                :style="{
                  backgroundColor: CALENDAR_CATEGORY_COLORS[ev.category].soft,
                  color: CALENDAR_CATEGORY_COLORS[ev.category].color,
                }"
                @click.stop="openEditEvent(ev)"
              >
                {{ ev.allDay ? '' : `${ev.startTime} ` }}{{ ev.title }}
              </button>
              <div
                v-if="calendarStore.getEventsForDate(cell.date).length > 2"
                class="text-[10px] text-[var(--text-muted)] px-1"
              >
                +{{ calendarStore.getEventsForDate(cell.date).length - 2 }} more
              </div>
            </div>
          </div>
        </div>
      </UiCard>

      <!-- Selected Day Sidebar -->
      <UiCard>
        <div class="flex items-center justify-between gap-2 mb-3">
          <div>
            <div class="text-xs text-[var(--text-muted)]">Selected Day</div>
            <h3 class="font-display text-lg font-medium text-[var(--text-primary)]">
              {{ formatFriendlyDate(selectedDay) }}
            </h3>
          </div>
          <UiButton variant="secondary" size="icon" aria-label="Add event on this day" @click="openAddEvent(selectedDay)">
            <Plus class="h-4 w-4" />
          </UiButton>
        </div>

        <div class="space-y-2.5">
          <div
            v-for="hol in showHolidays ? calendarStore.getHolidaysForDate(selectedDay) : []"
            :key="hol.id"
            class="rounded-xl bg-[var(--val-sand-soft)] px-3 py-2 text-xs text-[var(--val-sand)]"
          >
            <div class="font-medium">{{ hol.name }}</div>
            <div class="opacity-80">Malaysian Public Holiday · {{ hol.region }}</div>
          </div>

          <button
            v-for="ev in calendarStore.getEventsForDate(selectedDay)"
            :key="ev.id"
            type="button"
            class="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3 text-left hover:border-[var(--border-strong)] cursor-pointer"
            @click="openEditEvent(ev)"
          >
            <div class="flex items-center justify-between gap-2">
              <span
                class="rounded-full px-2 py-0.5 text-[10px] font-medium"
                :style="{
                  backgroundColor: CALENDAR_CATEGORY_COLORS[ev.category].soft,
                  color: CALENDAR_CATEGORY_COLORS[ev.category].color,
                }"
              >
                {{ ev.category }}
              </span>
              <span class="text-[11px] tabular-nums text-[var(--text-muted)]">
                {{ ev.allDay ? 'All day' : `${ev.startTime}–${ev.endTime}` }}
              </span>
            </div>
            <div class="mt-1.5 text-sm font-medium text-[var(--text-primary)]">{{ ev.title }}</div>
            <p v-if="ev.notes" class="mt-1 text-xs text-[var(--text-muted)]">{{ ev.notes }}</p>
          </button>

          <p
            v-if="
              calendarStore.getEventsForDate(selectedDay).length === 0 &&
              (!showHolidays || calendarStore.getHolidaysForDate(selectedDay).length === 0)
            "
            class="rounded-xl border border-dashed border-[var(--border-strong)] py-6 px-3 text-center text-xs text-[var(--text-muted)]"
          >
            Wide open day — nothing scheduled.
          </p>
        </div>
      </UiCard>
    </div>

    <!-- WEEK VIEW -->
    <div v-else-if="viewMode === 'week'" class="grid gap-3 md:grid-cols-7">
      <UiCard
        v-for="d in weekDates"
        :key="d"
        :padded="false"
        class="p-3 flex flex-col min-h-[240px]"
      >
        <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 mb-2.5">
          <div>
            <div class="text-xs font-medium text-[var(--text-muted)]">
              {{ getShortWeekdayLabel(getIsoWeekday(d)) }}
            </div>
            <div
              :class="[
                'text-sm font-semibold tabular-nums',
                d === appStore.currentToday ? 'text-[var(--accent-primary)]' : 'text-[var(--text-primary)]',
              ]"
            >
              {{ formatDayMonth(d) }}
            </div>
          </div>
          <button
            type="button"
            class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            aria-label="Add event"
            @click="openAddEvent(d)"
          >
            <Plus class="h-3.5 w-3.5" />
          </button>
        </div>

        <div class="space-y-1.5 flex-1">
          <div
            v-for="hol in showHolidays ? calendarStore.getHolidaysForDate(d) : []"
            :key="hol.id"
            class="rounded-lg bg-[var(--val-sand-soft)] px-2 py-1 text-[11px] font-medium text-[var(--val-sand)]"
          >
            {{ hol.name }}
          </div>
          <button
            v-for="ev in calendarStore.getEventsForDate(d)"
            :key="ev.id"
            type="button"
            class="w-full rounded-lg p-2 text-left text-xs cursor-pointer"
            :style="{
              backgroundColor: CALENDAR_CATEGORY_COLORS[ev.category].soft,
              color: CALENDAR_CATEGORY_COLORS[ev.category].color,
            }"
            @click="openEditEvent(ev)"
          >
            <div class="font-medium leading-snug">{{ ev.title }}</div>
            <div class="mt-0.5 text-[10px] opacity-80 tabular-nums">
              {{ ev.allDay ? 'All day' : `${ev.startTime}–${ev.endTime}` }}
            </div>
          </button>
        </div>
      </UiCard>
    </div>

    <!-- YEAR VIEW -->
    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <UiCard
        v-for="ym in yearMonths"
        :key="ym"
        :padded="false"
        class="p-4 cursor-pointer hover:border-[var(--accent-primary)] transition-colors"
        @click="selectedMonth = ym; viewMode = 'month'"
      >
        <div class="flex items-center justify-between mb-2">
          <h3 class="font-display text-base font-medium text-[var(--text-primary)]">
            {{ formatMonthYear(ym).split(' ')[0] }}
          </h3>
          <span class="text-xs text-[var(--text-muted)] tabular-nums">
            {{ calendarStore.events.filter((e) => e.date.startsWith(ym)).length }} events
          </span>
        </div>
        <div class="space-y-1 text-xs">
          <div
            v-for="hol in showHolidays
              ? calendarStore.publicHolidays.filter((h) => h.enabled && h.date.startsWith(ym))
              : []"
            :key="hol.id"
            class="truncate text-[var(--val-sand)]"
          >
            {{ hol.date.slice(8, 10) }} · {{ hol.name }}
          </div>
          <div
            v-for="ev in calendarStore.events.filter((e) => e.date.startsWith(ym)).slice(0, 3)"
            :key="ev.id"
            class="truncate text-[var(--text-secondary)]"
          >
            {{ ev.date.slice(8, 10) }} · {{ ev.title }}
          </div>
          <div
            v-if="
              calendarStore.events.filter((e) => e.date.startsWith(ym)).length === 0 &&
              (!showHolidays ||
                calendarStore.publicHolidays.filter((h) => h.enabled && h.date.startsWith(ym)).length === 0)
            "
            class="text-[var(--text-muted)]/70 italic"
          >
            Quiet month
          </div>
        </div>
      </UiCard>
    </div>

    <!-- Add / Edit Event Dialog -->
    <UiDialog
      :open="eventDialogOpen"
      :title="editingEventId ? 'Edit Calendar Event' : 'New Calendar Event'"
      @close="eventDialogOpen = false"
    >
      <form id="calendar-event-form" class="space-y-4" @submit.prevent="saveEvent">
        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">Title</label>
          <UiInput v-model="evTitle" placeholder="e.g., Home-cooked Lunch with Mum" required />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">Date</label>
            <UiInput v-model="evDate" type="date" required />
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              End Date (optional, multi-day)
            </label>
            <UiInput v-model="evEndDate" type="date" />
          </div>
        </div>

        <div class="flex items-center justify-between">
          <label class="inline-flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
            <input v-model="evAllDay" type="checkbox" class="accent-[var(--accent-primary)] h-4 w-4" />
            <span>All-day event</span>
          </label>
          <div class="w-40">
            <UiSelect v-model="evCategory">
              <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
            </UiSelect>
          </div>
        </div>

        <div v-if="!evAllDay" class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">Start Time</label>
            <UiInput v-model="evStartTime" type="time" />
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">End Time</label>
            <UiInput v-model="evEndTime" type="time" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">Notes</label>
          <UiTextarea v-model="evNotes" :rows="2" placeholder="Location or details…" />
        </div>
      </form>

      <template #footer>
        <UiButton
          v-if="editingEventId"
          variant="caution"
          size="sm"
          class="mr-auto"
          @click="handleDeleteEvent"
        >
          <Trash2 class="h-3.5 w-3.5" />
          <span>Delete</span>
        </UiButton>
        <UiButton variant="ghost" @click="eventDialogOpen = false">Cancel</UiButton>
        <UiButton type="submit" form="calendar-event-form">
          {{ editingEventId ? 'Save Changes' : 'Create Event' }}
        </UiButton>
      </template>
    </UiDialog>

    <!-- Malaysian Public Holidays Manager Dialog -->
    <UiDialog
      :open="holidaysDialogOpen"
      title="Malaysian Public Holidays"
      subtitle="Toggle holidays on/off or add state-specific holidays."
      max-width="lg"
      @close="holidaysDialogOpen = false"
    >
      <div class="space-y-4">
        <form class="grid gap-2 sm:grid-cols-[140px_1fr_auto]" @submit.prevent="addCustomHoliday">
          <UiInput v-model="newHolDate" type="date" required />
          <UiInput v-model="newHolName" placeholder="Add state or custom holiday…" required />
          <UiButton type="submit" size="sm">Add</UiButton>
        </form>

        <ul class="divide-y divide-[var(--border-subtle)] max-h-80 overflow-y-auto">
          <li
            v-for="hol in sortedHolidays"
            :key="hol.id"
            class="flex items-center justify-between gap-3 py-2.5 text-sm"
          >
            <label class="flex items-center gap-2.5 cursor-pointer min-w-0">
              <input
                type="checkbox"
                :checked="hol.enabled"
                class="accent-[var(--accent-primary)] h-4 w-4 cursor-pointer"
                @change="calendarStore.updateHoliday(hol.id, { enabled: !hol.enabled })"
              />
              <span class="tabular-nums text-xs text-[var(--text-muted)] shrink-0">{{ hol.date }}</span>
              <span class="truncate text-[var(--text-primary)]">{{ hol.name }}</span>
            </label>
            <button
              type="button"
              class="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--val-terracotta)] cursor-pointer"
              aria-label="Delete holiday"
              @click="calendarStore.deleteHoliday(hol.id)"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </li>
        </ul>
      </div>

      <template #footer>
        <UiButton @click="holidaysDialogOpen = false">Done</UiButton>
      </template>
    </UiDialog>
  </div>
</template>
