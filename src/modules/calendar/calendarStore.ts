import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { CalendarCategory, CalendarEvent, ISODate, PublicHoliday } from '@/types/domain'
import { createId } from '@/lib/utils'

export const useCalendarStore = defineStore('calendar', () => {
  const events = ref<CalendarEvent[]>([])
  const publicHolidays = ref<PublicHoliday[]>([])

  function getEventsForDate(date: ISODate): CalendarEvent[] {
    return events.value
      .filter((ev) => {
        if (ev.endDate && ev.endDate >= ev.date) {
          return date >= ev.date && date <= ev.endDate
        }
        return ev.date === date
      })
      .sort((a, b) => {
        if (a.allDay && !b.allDay) return -1
        if (!a.allDay && b.allDay) return 1
        return (a.startTime ?? '').localeCompare(b.startTime ?? '')
      })
  }

  function getHolidaysForDate(date: ISODate): PublicHoliday[] {
    return publicHolidays.value.filter((h) => h.enabled && h.date === date)
  }

  function addEvent(input: {
    title: string
    date: ISODate
    endDate?: ISODate
    allDay: boolean
    startTime?: string
    endTime?: string
    category: CalendarCategory
    notes?: string
  }) {
    const ev: CalendarEvent = {
      id: createId('ev'),
      title: input.title.trim(),
      date: input.date,
      endDate: input.endDate && input.endDate >= input.date ? input.endDate : undefined,
      allDay: input.allDay,
      startTime: input.allDay ? undefined : input.startTime || '09:00',
      endTime: input.allDay ? undefined : input.endTime || '10:00',
      category: input.category,
      notes: input.notes?.trim() || undefined,
    }
    events.value.push(ev)
    return ev
  }

  function updateEvent(id: string, patch: Partial<Omit<CalendarEvent, 'id'>>) {
    const target = events.value.find((e) => e.id === id)
    if (!target) return
    if (patch.title !== undefined) target.title = patch.title.trim()
    if (patch.date !== undefined) target.date = patch.date
    if (patch.endDate !== undefined) {
      target.endDate = patch.endDate && patch.endDate >= target.date ? patch.endDate : undefined
    }
    if (patch.allDay !== undefined) target.allDay = patch.allDay
    if (patch.startTime !== undefined) target.startTime = target.allDay ? undefined : patch.startTime
    if (patch.endTime !== undefined) target.endTime = target.allDay ? undefined : patch.endTime
    if (patch.category !== undefined) target.category = patch.category
    if (patch.notes !== undefined) target.notes = patch.notes?.trim() || undefined
  }

  function deleteEvent(id: string) {
    events.value = events.value.filter((e) => e.id !== id)
  }

  function addHoliday(input: { date: ISODate; name: string; region?: string }) {
    const item: PublicHoliday = {
      id: createId('hol'),
      date: input.date,
      name: input.name.trim(),
      region: input.region?.trim() || 'National',
      enabled: true,
    }
    publicHolidays.value.push(item)
    return item
  }

  function updateHoliday(id: string, patch: Partial<Pick<PublicHoliday, 'date' | 'name' | 'region' | 'enabled'>>) {
    const target = publicHolidays.value.find((h) => h.id === id)
    if (!target) return
    if (patch.date !== undefined) target.date = patch.date
    if (patch.name !== undefined) target.name = patch.name.trim()
    if (patch.region !== undefined) target.region = patch.region.trim()
    if (patch.enabled !== undefined) target.enabled = patch.enabled
  }

  function deleteHoliday(id: string) {
    publicHolidays.value = publicHolidays.value.filter((h) => h.id !== id)
  }

  function hydrate(next: { calendarEvents: CalendarEvent[]; publicHolidays: PublicHoliday[] }) {
    events.value = next.calendarEvents.map((e) => ({ ...e }))
    publicHolidays.value = next.publicHolidays.map((h) => ({ ...h }))
  }

  return {
    events,
    publicHolidays,
    getEventsForDate,
    getHolidaysForDate,
    addEvent,
    updateEvent,
    deleteEvent,
    addHoliday,
    updateHoliday,
    deleteHoliday,
    hydrate,
  }
})
