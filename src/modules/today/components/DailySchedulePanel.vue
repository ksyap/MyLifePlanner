<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { Plus, Clock, Link2, Trash2, Check, CircleDot, CalendarClock } from 'lucide-vue-next'
import type { ISODate, ScheduleBlock } from '@/types/domain'
import { useTodayStore } from '@/modules/today/todayStore'
import { useHabitsStore } from '@/modules/habits/habitsStore'
import { useRoutinesStore } from '@/modules/routines/routinesStore'
import { useValuesStore } from '@/modules/values/valuesStore'
import { useToast } from '@/composables/useToast'
import { addMinutesToTime, getDailyTimeSlots, timeToMinutes } from '@/lib/dates'
import { getValueColorTokens } from '@/lib/colors'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'

const props = defineProps<{
  date: ISODate
}>()

const todayStore = useTodayStore()
const habitsStore = useHabitsStore()
const routinesStore = useRoutinesStore()
const valuesStore = useValuesStore()
const { showToast } = useToast()

interface DisplayBlock extends ScheduleBlock {
  isAutoHabit?: boolean
  isAutoRoutine?: boolean
}

const slots = getDailyTimeSlots()
const manualBlocks = computed(() => todayStore.getBlocksForDate(props.date))

/** Combine manual blocks + scheduled habits + daily routines */
const blocks = computed<DisplayBlock[]>(() => {
  const manual = manualBlocks.value
  const overriddenHabitIds = new Set(
    manual.map((b) => b.linkedHabitId).filter((id): id is string => Boolean(id))
  )
  const overriddenRoutineIds = new Set(
    manual.map((b) => b.linkedRoutineId).filter((id): id is string => Boolean(id))
  )

  const autoHabitBlocks: DisplayBlock[] = habitsStore
    .getHabitsForDate(props.date)
    .filter((h) => Boolean(h.preferredTime) && !overriddenHabitIds.has(h.id))
    .map((h) => ({
      id: `auto_hab_${h.id}`,
      date: props.date,
      startTime: h.preferredTime!,
      durationMinutes: h.durationMinutes ?? 30,
      label: h.title,
      valueId: h.valueId,
      linkedHabitId: h.id,
      isAutoHabit: true,
    }))

  const autoRoutineBlocks: DisplayBlock[] = routinesStore
    .getRoutinesForDate(props.date)
    .filter((r) => !overriddenRoutineIds.has(r.id))
    .map((r) => ({
      id: `auto_rtn_${r.id}`,
      date: props.date,
      startTime: r.startTime,
      durationMinutes: r.durationMinutes ?? 30,
      label: r.title,
      valueId: r.valueId,
      linkedRoutineId: r.id,
      notes: r.notes,
      isAutoRoutine: true,
    }))

  return [...manual, ...autoHabitBlocks, ...autoRoutineBlocks].sort(
    (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
  )
})

const openSpacePercent = computed(() => {
  const totalDayMinutes = 18 * 60
  const scheduledMinutes = blocks.value.reduce((sum, b) => sum + b.durationMinutes, 0)
  const clamped = Math.min(totalDayMinutes, scheduledMinutes)
  return Math.max(0, Math.round(((totalDayMinutes - clamped) / totalDayMinutes) * 100))
})
const scheduleView = ref<'blocks' | 'timeline'>('timeline')

// Current browser time tracking + auto-scroll to current slot
const timelineContainerRef = ref<HTMLElement | null>(null)

function getBrowserNowMinutes(): number {
  const now = new Date()
  return now.getHours() * 60 + now.getMinutes()
}

const nowMinutes = ref<number>(getBrowserNowMinutes())
let clockTimer: number | undefined

const currentTimeLabel = computed(() => {
  const h = String(Math.floor(nowMinutes.value / 60)).padStart(2, '0')
  const m = String(nowMinutes.value % 60).padStart(2, '0')
  return `${h}:${m}`
})

/** Find the visible slot row corresponding to the current browser time */
const currentAnchorSlot = computed<string>(() => {
  const mins = nowMinutes.value
  // If a block spans the current time, anchor to its start slot (since inner slots are hidden)
  const activeBlock = blocks.value.find((b) => {
    const start = timeToMinutes(b.startTime)
    const end = start + b.durationMinutes
    return mins >= start && mins < end
  })
  if (activeBlock && slots.includes(activeBlock.startTime)) {
    return activeBlock.startTime
  }

  // Otherwise floor to the nearest 30-min slot, clamped to [06:00, 23:30]
  const firstMin = timeToMinutes(slots[0] ?? '06:00')
  const lastMin = timeToMinutes(slots[slots.length - 1] ?? '23:30')
  const clamped = Math.max(firstMin, Math.min(lastMin, mins))
  const floored = Math.floor(clamped / 30) * 30
  const h = String(Math.floor(floored / 60)).padStart(2, '0')
  const m = String(floored % 60).padStart(2, '0')
  return `${h}:${m}`
})

async function scrollToCurrentTime(behavior: ScrollBehavior = 'smooth') {
  if (scheduleView.value !== 'timeline') return
  await nextTick()
  const container = timelineContainerRef.value
  if (!container) return
  const target = container.querySelector<HTMLElement>(`[data-slot="${currentAnchorSlot.value}"]`)
  if (!target) return
  const topOffset = Math.floor(target.offsetTop) - 2
  container.scrollTo({
    top: Math.max(0, topOffset),
    behavior,
  })
}

onMounted(() => {
  scrollToCurrentTime('auto')
  clockTimer = window.setInterval(() => {
    nowMinutes.value = getBrowserNowMinutes()
  }, 60_000)
})

onUnmounted(() => {
  if (clockTimer !== undefined) {
    window.clearInterval(clockTimer)
  }
})

watch(scheduleView, (view) => {
  if (view === 'timeline') {
    scrollToCurrentTime('auto')
  }
})

watch(
  () => props.date,
  () => {
    scrollToCurrentTime('auto')
  }
)

function getBlockStartingAt(slot: string): DisplayBlock | undefined {
  return blocks.value.find((b) => b.startTime === slot)
}

function isSlotCoveredByEarlierBlock(slot: string): boolean {
  const slotMin = timeToMinutes(slot)
  return blocks.value.some((b) => {
    const start = timeToMinutes(b.startTime)
    const end = start + b.durationMinutes
    return slotMin > start && slotMin < end
  })
}

function getBlockColor(block: ScheduleBlock) {
  const val = valuesStore.getValueById(block.valueId)
  return getValueColorTokens(val?.color)
}

function getLinkedInfo(block: ScheduleBlock): {
  kind: 'action' | 'habit'
  id: string
  text: string
  state: 'empty' | 'mvd' | 'done'
} | null {
  if (block.linkedActionId) {
    const act = habitsStore.getActionById(block.linkedActionId)
    if (act) {
      return {
        kind: 'action',
        id: act.id,
        text: `Action: ${act.title}`,
        state: act.completed ? 'done' : 'empty',
      }
    }
  }
  if (block.linkedHabitId) {
    const hab = habitsStore.getHabitById(block.linkedHabitId)
    if (hab) {
      const status = habitsStore.getHabitStatus(hab.id, props.date)
      return {
        kind: 'habit',
        id: hab.id,
        text: `Habit: ${hab.title}`,
        state: status === 'completed' ? 'done' : status === 'mvd' ? 'mvd' : 'empty',
      }
    }
  }
  return null
}

function toggleLinkedItem(block: ScheduleBlock) {
  const info = getLinkedInfo(block)
  if (!info) return
  if (info.kind === 'action') {
    habitsStore.toggleAction(info.id, props.date)
  } else {
    habitsStore.cycleHabitStatus(info.id, props.date, 'forward')
  }
}

// Dialog state for add/edit block
const dialogOpen = ref(false)
const editingId = ref<string | null>(null)
const formStartTime = ref('09:00')
const formDuration = ref('60')
const formLabel = ref('')
const formValueId = ref('')
const formLinkType = ref<'none' | 'action' | 'habit'>('none')
const formLinkedActionId = ref('')
const formLinkedHabitId = ref('')
const formLinkedRoutineId = ref('')
const formNotes = ref('')

const durationOptions = [
  { value: '30', label: '30 minutes' },
  { value: '60', label: '1 hour' },
  { value: '90', label: '1.5 hours' },
  { value: '120', label: '2 hours' },
  { value: '150', label: '2.5 hours' },
  { value: '180', label: '3 hours' },
]

function openAddDialog(startTime = '09:00') {
  editingId.value = null
  formStartTime.value = startTime
  formDuration.value = '60'
  formLabel.value = ''
  formValueId.value = ''
  formLinkType.value = 'none'
  formLinkedActionId.value = ''
  formLinkedHabitId.value = ''
  formLinkedRoutineId.value = ''
  formNotes.value = ''
  dialogOpen.value = true
}

function openEditDialog(block: DisplayBlock) {
  editingId.value = block.isAutoHabit || block.isAutoRoutine ? null : block.id
  formStartTime.value = block.startTime
  formDuration.value = String(block.durationMinutes)
  formLabel.value = block.label
  formValueId.value = block.valueId ?? ''
  formLinkedRoutineId.value = block.linkedRoutineId ?? ''
  if (block.linkedActionId) {
    formLinkType.value = 'action'
    formLinkedActionId.value = block.linkedActionId
    formLinkedHabitId.value = ''
  } else if (block.linkedHabitId) {
    formLinkType.value = 'habit'
    formLinkedHabitId.value = block.linkedHabitId
    formLinkedActionId.value = ''
  } else {
    formLinkType.value = 'none'
    formLinkedActionId.value = ''
    formLinkedHabitId.value = ''
  }
  formNotes.value = block.notes ?? ''
  dialogOpen.value = true
}

function onSelectLinkedAction(actionId: string) {
  formLinkedActionId.value = actionId
  const act = habitsStore.getActionById(actionId)
  if (act) {
    if (!formLabel.value.trim()) formLabel.value = act.title
    if (!formValueId.value && act.valueId) formValueId.value = act.valueId
  }
}

function onSelectLinkedHabit(habitId: string) {
  formLinkedHabitId.value = habitId
  const hab = habitsStore.getHabitById(habitId)
  if (hab) {
    if (!formLabel.value.trim()) formLabel.value = hab.title
    if (!formValueId.value && hab.valueId) formValueId.value = hab.valueId
  }
}

function saveBlock() {
  if (!formLabel.value.trim()) return
  const payload = {
    startTime: formStartTime.value,
    durationMinutes: Number(formDuration.value) || 30,
    label: formLabel.value,
    valueId: formValueId.value || undefined,
    linkedActionId: formLinkType.value === 'action' ? formLinkedActionId.value || undefined : undefined,
    linkedHabitId: formLinkType.value === 'habit' ? formLinkedHabitId.value || undefined : undefined,
    linkedRoutineId: formLinkedRoutineId.value || undefined,
    notes: formNotes.value || undefined,
  }

  if (editingId.value) {
    todayStore.updateScheduleBlock(editingId.value, payload)
    showToast('Time block updated')
  } else {
    todayStore.addScheduleBlock({ date: props.date, ...payload })
    showToast('Time block added')
  }
  dialogOpen.value = false
}

function removeBlock() {
  if (!editingId.value) return
  todayStore.deleteScheduleBlock(editingId.value)
  dialogOpen.value = false
  showToast('Time block removed', 'info')
}
</script>

<template>
  <UiCard class="flex flex-col">
    <div class="flex flex-wrap items-start justify-between gap-2 mb-3">
      <div>
        <h2 class="flex items-center gap-2 text-base font-semibold text-foreground">
          <CalendarClock class="size-4 text-primary" />
          <span>Gentle Schedule</span>
        </h2>
        <p class="mt-0.5 text-xs text-muted-foreground">
          Optional 30-min rhythm (06:00 – 23:30).
        </p>
      </div>

      <div class="flex items-center gap-1.5">
        <div class="inline-flex rounded-lg border border-border bg-secondary/70 p-0.5 text-xs">
          <button
            type="button"
            :class="[
              'rounded-md px-2 py-1 font-medium transition-colors cursor-pointer',
              scheduleView === 'timeline'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            ]"
            @click="scheduleView = 'timeline'"
          >
            Slots
          </button>
          <button
            type="button"
            :class="[
              'rounded-md px-2 py-1 font-medium transition-colors cursor-pointer',
              scheduleView === 'blocks'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            ]"
            @click="scheduleView = 'blocks'"
          >
            Blocks
          </button>
        </div>

        <UiButton variant="secondary" size="sm" @click="openAddDialog('09:00')">
          <Plus class="h-3.5 w-3.5" />
          <span>Add</span>
        </UiButton>
      </div>
    </div>

    <!-- Open Space Buffer Indicator -->
    <div
      class="mb-4 flex items-center justify-between gap-2 rounded-xl bg-primary/10 px-3.5 py-2 text-xs"
    >
      <span class="flex items-center gap-1.5 text-primary font-medium">
        <Clock class="h-3.5 w-3.5" />
        <span>{{ openSpacePercent }}% unscheduled buffer</span>
      </span>
      <button
        v-if="scheduleView === 'timeline'"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-full bg-card/80 px-2.5 py-0.5 text-xs font-medium text-primary hover:bg-card transition-colors cursor-pointer tabular-nums"
        title="Scroll to current time"
        @click="scrollToCurrentTime('smooth')"
      >
        <span class="h-1.5 w-1.5 rounded-full bg-primary" />
        <span>Now · {{ currentTimeLabel }}</span>
      </button>
      <span v-else class="text-muted-foreground">Leave space to breathe</span>
    </div>

    <!-- Compact Blocks-Only View -->
    <div v-if="scheduleView === 'blocks'" class="space-y-2.5">
      <div
        v-for="block in blocks"
        :key="block.id"
        class="flex items-start gap-3 overflow-hidden rounded-xl border px-3.5 py-2.5 transition-all"
        :style="{
          backgroundColor: getBlockColor(block).softVarName,
          borderColor: getBlockColor(block).varName,
        }"
      >
        <button
          v-if="getLinkedInfo(block)"
          type="button"
          class="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer"
          :title="`Toggle linked ${getLinkedInfo(block)!.kind}`"
          :style="
            getLinkedInfo(block)!.state === 'done'
              ? { backgroundColor: getBlockColor(block).varName, borderColor: getBlockColor(block).varName, color: '#FFFFFF' }
              : getLinkedInfo(block)!.state === 'mvd'
                ? { borderColor: getBlockColor(block).varName, borderStyle: 'dashed', color: getBlockColor(block).varName }
                : { borderColor: getBlockColor(block).varName }
          "
          @click.stop="toggleLinkedItem(block)"
        >
          <Check v-if="getLinkedInfo(block)!.state === 'done'" class="size-3 stroke-[2.5]" />
          <CircleDot v-else-if="getLinkedInfo(block)!.state === 'mvd'" class="size-3" />
        </button>

        <button
          type="button"
          class="flex-1 min-w-0 text-left cursor-pointer"
          @click="openEditDialog(block)"
        >
          <div class="flex items-start justify-between gap-2">
            <span class="min-w-0 break-words text-sm font-medium text-foreground leading-snug">
              {{ block.label }}
            </span>
            <span class="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
              {{ block.startTime }}–{{ addMinutesToTime(block.startTime, block.durationMinutes) }}
            </span>
          </div>
          <div
            v-if="getLinkedInfo(block)"
            class="mt-1 flex w-full min-w-0 items-center gap-1.5 text-xs text-muted-foreground"
            :title="getLinkedInfo(block)!.text"
          >
            <Link2 class="h-3 w-3 shrink-0 opacity-70" />
            <span class="min-w-0 flex-1 truncate">{{ getLinkedInfo(block)!.text }}</span>
          </div>
        </button>
      </div>

      <div
        v-if="blocks.length === 0"
        class="rounded-xl border border-dashed border-input py-8 px-4 text-center text-sm text-muted-foreground"
      >
        No time blocks scheduled — enjoy a completely open day.
      </div>
    </div>

    <!-- 30-minute timeline -->
    <div ref="timelineContainerRef" v-else class="relative max-h-[620px] overflow-y-auto pt-1 pr-1 space-y-1">
      <template v-for="slot in slots" :key="slot">
        <div
          v-if="!isSlotCoveredByEarlierBlock(slot)"
          :data-slot="slot"
          class="flex items-stretch gap-2.5"
        >
          <span
            :class="[
              'w-12 shrink-0 pt-1.5 text-right text-xs tabular-nums select-none flex items-start justify-end gap-1',
              slot === currentAnchorSlot
                ? 'font-semibold text-primary'
                : slot.endsWith(':00')
                  ? 'font-medium text-secondary-foreground'
                  : 'text-muted-foreground/55',
            ]"
          >
            <span
              v-if="slot === currentAnchorSlot"
              class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
              title="Current time"
            />
            <span>{{ slot }}</span>
          </span>

          <!-- Existing Block -->
          <div
            v-if="getBlockStartingAt(slot)"
            class="flex flex-1 min-w-0 items-start gap-2.5 overflow-hidden rounded-xl border px-3 py-2 transition-all hover:opacity-95"
            :style="{
              backgroundColor: getBlockColor(getBlockStartingAt(slot)!).softVarName,
              borderColor: getBlockColor(getBlockStartingAt(slot)!).varName,
              minHeight: `${Math.max(44, (getBlockStartingAt(slot)!.durationMinutes / 30) * 34)}px`,
            }"
          >
            <button
              v-if="getLinkedInfo(getBlockStartingAt(slot)!)"
              type="button"
              class="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer"
              :title="`Toggle linked ${getLinkedInfo(getBlockStartingAt(slot)!)!.kind}`"
              :style="
                getLinkedInfo(getBlockStartingAt(slot)!)!.state === 'done'
                  ? {
                      backgroundColor: getBlockColor(getBlockStartingAt(slot)!).varName,
                      borderColor: getBlockColor(getBlockStartingAt(slot)!).varName,
                      color: '#FFFFFF',
                    }
                  : getLinkedInfo(getBlockStartingAt(slot)!)!.state === 'mvd'
                    ? {
                        borderColor: getBlockColor(getBlockStartingAt(slot)!).varName,
                        borderStyle: 'dashed',
                        color: getBlockColor(getBlockStartingAt(slot)!).varName,
                      }
                    : { borderColor: getBlockColor(getBlockStartingAt(slot)!).varName }
              "
              @click.stop="toggleLinkedItem(getBlockStartingAt(slot)!)"
            >
              <Check
                v-if="getLinkedInfo(getBlockStartingAt(slot)!)!.state === 'done'"
                class="size-3 stroke-[2.5]"
              />
              <CircleDot
                v-else-if="getLinkedInfo(getBlockStartingAt(slot)!)!.state === 'mvd'"
                class="size-3"
              />
            </button>

            <button
              type="button"
              class="flex-1 min-w-0 text-left cursor-pointer"
              @click="openEditDialog(getBlockStartingAt(slot)!)"
            >
              <span class="block break-words text-sm font-medium text-foreground leading-snug">
                {{ getBlockStartingAt(slot)!.label }}
              </span>
              <div
                v-if="getLinkedInfo(getBlockStartingAt(slot)!)"
                class="mt-1 flex w-full min-w-0 items-center gap-1.5 text-xs text-muted-foreground"
                :title="getLinkedInfo(getBlockStartingAt(slot)!)!.text"
              >
                <Link2 class="h-3 w-3 shrink-0 opacity-70" />
                <span class="min-w-0 flex-1 truncate">{{ getLinkedInfo(getBlockStartingAt(slot)!)!.text }}</span>
              </div>
            </button>
          </div>

          <!-- Open Slot -->
          <button
            v-else
            type="button"
            class="group flex-1 h-8 rounded-lg border border-transparent border-t-border/70 px-2.5 text-left text-xs text-transparent transition-colors hover:border-input hover:bg-secondary/70 hover:text-muted-foreground cursor-pointer"
            @click="openAddDialog(slot)"
          >
            + Add at {{ slot }}
          </button>
        </div>
      </template>
    </div>

    <!-- Add / Edit Block Dialog -->
    <UiDialog
      :open="dialogOpen"
      :title="editingId ? 'Edit Schedule Block' : 'Add Schedule Block'"
      subtitle="Keep blocks loose and optional — never a rigid cage."
      @close="dialogOpen = false"
    >
      <form id="schedule-block-form" class="space-y-4" @submit.prevent="saveBlock">
        <div>
          <label class="block text-xs font-medium text-secondary-foreground mb-1.5">
            Label
          </label>
          <UiInput
            v-model="formLabel"
            placeholder="e.g., Quiet tea & reading"
            required
          />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-secondary-foreground mb-1.5">
              Start Time
            </label>
            <UiSelect v-model="formStartTime">
              <option v-for="s in slots" :key="s" :value="s">{{ s }}</option>
            </UiSelect>
          </div>
          <div>
            <label class="block text-xs font-medium text-secondary-foreground mb-1.5">
              Duration
            </label>
            <UiSelect v-model="formDuration">
              <option v-for="d in durationOptions" :key="d.value" :value="d.value">
                {{ d.label }}
              </option>
            </UiSelect>
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-secondary-foreground mb-1.5">
            Core Value (colour)
          </label>
          <UiSelect v-model="formValueId">
            <option value="">Default Pine</option>
            <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
              {{ v.name }}
            </option>
          </UiSelect>
        </div>

        <div class="rounded-xl border border-border bg-secondary/35 p-3.5 space-y-3">
          <div class="text-xs font-medium text-secondary-foreground">
            Optional Link (reuses existing record without duplicating)
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="opt in [
                { value: 'none', label: 'Standalone' },
                { value: 'action', label: 'Link Action' },
                { value: 'habit', label: 'Link Habit' },
              ]"
              :key="opt.value"
              type="button"
              :class="[
                'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                formLinkType === opt.value
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card text-secondary-foreground border border-border',
              ]"
              @click="formLinkType = opt.value as 'none' | 'action' | 'habit'"
            >
              {{ opt.label }}
            </button>
          </div>

          <UiSelect
            v-if="formLinkType === 'action'"
            :model-value="formLinkedActionId"
            @update:model-value="onSelectLinkedAction"
          >
            <option value="">Choose an existing Action…</option>
            <option v-for="a in habitsStore.actions" :key="a.id" :value="a.id">
              {{ a.title }} {{ a.completed ? '(Done)' : '' }}
            </option>
          </UiSelect>

          <UiSelect
            v-if="formLinkType === 'habit'"
            :model-value="formLinkedHabitId"
            @update:model-value="onSelectLinkedHabit"
          >
            <option value="">Choose an existing Habit…</option>
            <option v-for="h in habitsStore.activeHabits" :key="h.id" :value="h.id">
              {{ h.title }}
            </option>
          </UiSelect>
        </div>

        <div>
          <label class="block text-xs font-medium text-secondary-foreground mb-1.5">
            Notes (optional)
          </label>
          <UiTextarea v-model="formNotes" :rows="2" placeholder="Any gentle reminder…" />
        </div>
      </form>

      <template #footer>
        <UiButton
          v-if="editingId"
          variant="caution"
          size="sm"
          class="mr-auto"
          @click="removeBlock"
        >
          <Trash2 class="h-3.5 w-3.5" />
          <span>Delete</span>
        </UiButton>
        <UiButton variant="ghost" @click="dialogOpen = false">Cancel</UiButton>
        <UiButton type="submit" form="schedule-block-form">
          {{ editingId ? 'Save Changes' : 'Add Block' }}
        </UiButton>
      </template>
    </UiDialog>
  </UiCard>
</template>
