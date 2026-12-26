import type { Habit, ISODate, Quarter, WeekdayNumber, YearMonth } from '@/types/domain'

export const TIMEZONE = 'Asia/Kuala_Lumpur'
export const DEFAULT_DEMO_DATE: ISODate = '2027-01-04'

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

const SHORT_WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

/** Parse YYYY-MM-DD safely into local Date at noon to avoid DST/UTC drift */
export function parseISODate(iso: ISODate): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0)
}

export function toISODate(date: Date): ISODate {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function getActualKualaLumpurDate(): ISODate {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
    return formatter.format(new Date())
  } catch {
    return toISODate(new Date())
  }
}

export function addDays(iso: ISODate, delta: number): ISODate {
  const dt = parseISODate(iso)
  dt.setDate(dt.getDate() + delta)
  return toISODate(dt)
}

export function addMonths(month: YearMonth, delta: number): YearMonth {
  const [y, m] = month.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1 + delta, 1, 12, 0, 0, 0)
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}`
}

/** Returns ISO weekday: 1 = Monday ... 7 = Sunday */
export function getIsoWeekday(iso: ISODate): WeekdayNumber {
  const day = parseISODate(iso).getDay()
  return (day === 0 ? 7 : day) as WeekdayNumber
}

export function getWeekStart(iso: ISODate): ISODate {
  const weekday = getIsoWeekday(iso)
  return addDays(iso, -(weekday - 1))
}

export function getWeekDates(weekStart: ISODate): ISODate[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
}

export function getYearMonth(iso: ISODate): YearMonth {
  return iso.slice(0, 7)
}

export function getDaysInMonth(month: YearMonth): number {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

export function getMonthDates(month: YearMonth): ISODate[] {
  const count = getDaysInMonth(month)
  return Array.from({ length: count }, (_, idx) => `${month}-${pad2(idx + 1)}`)
}

/** Returns a 6-row (or 5-row) Monday-first calendar grid for a given YYYY-MM */
export function getMonthCalendarGrid(month: YearMonth): {
  date: ISODate
  inCurrentMonth: boolean
}[] {
  const firstOfMonth = `${month}-01`
  const startWeekday = getIsoWeekday(firstOfMonth) // 1..7
  const gridStart = addDays(firstOfMonth, -(startWeekday - 1))
  const totalDays = getDaysInMonth(month)
  const cellsNeeded = startWeekday - 1 + totalDays > 35 ? 42 : 35

  return Array.from({ length: cellsNeeded }, (_, i) => {
    const date = addDays(gridStart, i)
    return {
      date,
      inCurrentMonth: date.startsWith(month),
    }
  })
}

export function getQuarterForMonth(month: YearMonth): Quarter {
  const m = Number(month.split('-')[1])
  if (m <= 3) return 'Q1'
  if (m <= 6) return 'Q2'
  if (m <= 9) return 'Q3'
  return 'Q4'
}

export function formatFriendlyDate(iso: ISODate): string {
  const dt = parseISODate(iso)
  const weekday = WEEKDAY_NAMES[dt.getDay()]
  const day = dt.getDate()
  const month = MONTH_NAMES[dt.getMonth()]
  const year = dt.getFullYear()
  return `${weekday}, ${day} ${month} ${year}`
}

export function formatShortDate(iso: ISODate): string {
  const dt = parseISODate(iso)
  return `${dt.getDate()} ${SHORT_MONTH_NAMES[dt.getMonth()]} ${dt.getFullYear()}`
}

export function formatDayMonth(iso: ISODate): string {
  const dt = parseISODate(iso)
  return `${dt.getDate()} ${SHORT_MONTH_NAMES[dt.getMonth()]}`
}

export function formatMonthYear(month: YearMonth): string {
  const [y, m] = month.split('-').map(Number)
  return `${MONTH_NAMES[(m || 1) - 1]} ${y}`
}

export function formatWeekRange(weekStart: ISODate): string {
  const weekEnd = addDays(weekStart, 6)
  const startDt = parseISODate(weekStart)
  const endDt = parseISODate(weekEnd)

  if (startDt.getMonth() === endDt.getMonth()) {
    return `${startDt.getDate()} – ${endDt.getDate()} ${MONTH_NAMES[startDt.getMonth()]} ${startDt.getFullYear()}`
  }
  if (startDt.getFullYear() === endDt.getFullYear()) {
    return `${startDt.getDate()} ${SHORT_MONTH_NAMES[startDt.getMonth()]} – ${endDt.getDate()} ${SHORT_MONTH_NAMES[endDt.getMonth()]} ${startDt.getFullYear()}`
  }
  return `${formatShortDate(weekStart)} – ${formatShortDate(weekEnd)}`
}

export function getShortWeekdayLabel(isoWeekday: WeekdayNumber): string {
  return SHORT_WEEKDAY_NAMES[isoWeekday - 1]
}

export function isHabitScheduledForDate(
  habit: Pick<Habit, 'archived' | 'frequency' | 'customDays'>,
  date: ISODate
): boolean {
  if (habit.archived) return false
  const day = getIsoWeekday(date)
  switch (habit.frequency) {
    case 'daily':
      return true
    case 'weekdays':
      return day >= 1 && day <= 5
    case 'weekends':
      return day === 6 || day === 7
    case 'custom':
      return (habit.customDays ?? []).includes(day)
  }
}

export function isFutureDate(date: ISODate, referenceToday: ISODate): boolean {
  return date > referenceToday
}

/** Generate 30-minute time slots from 06:00 to 23:30 (36 slots covering 06:00 - 24:00) */
export function getDailyTimeSlots(): string[] {
  const slots: string[] = []
  for (let hour = 6; hour < 24; hour++) {
    slots.push(`${pad2(hour)}:00`)
    slots.push(`${pad2(hour)}:30`)
  }
  return slots
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, totalMinutes))
  const h = Math.floor(clamped / 60)
  const m = clamped % 60
  return `${pad2(h)}:${pad2(m)}`
}

export function addMinutesToTime(time: string, deltaMinutes: number): string {
  return minutesToTime(timeToMinutes(time) + deltaMinutes)
}

export function getGreetingForDate(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning — take today gently.'
  if (hour < 17) return 'Good afternoon — move at your own pace.'
  return 'Good evening — soften into rest.'
}
