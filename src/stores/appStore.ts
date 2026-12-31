import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import type {
  AppSettings,
  DashboardWidgetSettings,
  DateMode,
  ISODate,
  StyleTheme,
  TextSizePreference,
  ThemePreference,
} from '@/types/domain'
import { DEFAULT_DEMO_DATE, getActualKualaLumpurDate } from '@/lib/dates'

export const useAppStore = defineStore('app', () => {
  const settings = ref<AppSettings>({
    theme: 'light',
    styleTheme: 'clean',
    textSize: 'large',
    dateMode: 'demo',
    demoDate: DEFAULT_DEMO_DATE,
    affirmations: [],
    dashboardWidgets: {
      showSchedule: true,
      showHabits: true,
      showPomodoro: true,
      showCurrentlyReading: true,
      showGoalsSummary: true,
      showFinanceSummary: false,
    },
    showHolidaysOnCalendar: true,
  })

  const affirmationIndex = ref(0)

  const currentToday = computed<ISODate>(() => {
    return settings.value.dateMode === 'demo'
      ? settings.value.demoDate
      : getActualKualaLumpurDate()
  })

  const currentAffirmation = computed<string>(() => {
    const list = settings.value.affirmations
    if (list.length === 0) {
      return 'Move through today unhurried and present.'
    }
    return list[affirmationIndex.value % list.length]
  })

  function rotateAffirmation() {
    if (settings.value.affirmations.length <= 1) return
    affirmationIndex.value = (affirmationIndex.value + 1) % settings.value.affirmations.length
  }

  function applyTheme(pref: ThemePreference) {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    const useDark = pref === 'dark' || (pref === 'system' && prefersDark)
    root.classList.toggle('dark', useDark)
  }

  function applyStyleTheme(style: StyleTheme) {
    if (typeof document === 'undefined') return
    document.documentElement.dataset.theme = style
  }

  function applyTextSize(size: TextSizePreference) {
    if (typeof document === 'undefined') return
    document.documentElement.dataset.textSize = size
  }

  watch(
    () => settings.value.theme,
    (next) => applyTheme(next),
    { immediate: true }
  )

  watch(
    () => settings.value.styleTheme,
    (next) => applyStyleTheme(next),
    { immediate: true }
  )

  watch(
    () => settings.value.textSize,
    (next) => applyTextSize(next),
    { immediate: true }
  )

  function setTheme(theme: ThemePreference) {
    settings.value.theme = theme
  }

  function setStyleTheme(style: StyleTheme) {
    settings.value.styleTheme = style
  }

  function setTextSize(size: TextSizePreference) {
    settings.value.textSize = size
  }

  function setDateMode(mode: DateMode) {
    settings.value.dateMode = mode
  }

  function setDemoDate(date: ISODate) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      settings.value.demoDate = date
    }
  }

  function addAffirmation(text: string) {
    const trimmed = text.trim()
    if (!trimmed) return
    settings.value.affirmations.push(trimmed)
  }

  function updateAffirmation(index: number, text: string) {
    const trimmed = text.trim()
    if (!trimmed || index < 0 || index >= settings.value.affirmations.length) return
    settings.value.affirmations[index] = trimmed
  }

  function removeAffirmation(index: number) {
    if (index < 0 || index >= settings.value.affirmations.length) return
    settings.value.affirmations.splice(index, 1)
    if (affirmationIndex.value >= settings.value.affirmations.length) {
      affirmationIndex.value = 0
    }
  }

  function toggleWidget(key: keyof DashboardWidgetSettings) {
    settings.value.dashboardWidgets[key] = !settings.value.dashboardWidgets[key]
  }

  function setShowHolidays(show: boolean) {
    settings.value.showHolidaysOnCalendar = show
  }

  function hydrate(next: AppSettings) {
    settings.value = {
      ...next,
      affirmations: [...next.affirmations],
      dashboardWidgets: {
        showSchedule: next.dashboardWidgets?.showSchedule ?? true,
        showHabits: next.dashboardWidgets?.showHabits ?? true,
        showPomodoro: next.dashboardWidgets?.showPomodoro ?? true,
        showCurrentlyReading: next.dashboardWidgets?.showCurrentlyReading ?? true,
        showGoalsSummary: next.dashboardWidgets?.showGoalsSummary ?? true,
        showFinanceSummary: next.dashboardWidgets?.showFinanceSummary ?? false,
      },
    }
    applyTheme(settings.value.theme)
    applyStyleTheme(settings.value.styleTheme)
    applyTextSize(settings.value.textSize)
  }

  return {
    settings,
    affirmationIndex,
    currentToday,
    currentAffirmation,
    rotateAffirmation,
    applyTheme,
    setTheme,
    setStyleTheme,
    setTextSize,
    setDateMode,
    setDemoDate,
    addAffirmation,
    updateAffirmation,
    removeAffirmation,
    toggleWidget,
    setShowHolidays,
    hydrate,
  }
})
