import type { CalendarCategory, CoreValueColorKey } from '@/types/domain'

export interface ValueColorStyle {
  key: CoreValueColorKey
  label: string
  varName: string
  softVarName: string
  hexLight: string
}

export const VALUE_COLOR_PALETTE: ValueColorStyle[] = [
  { key: 'sage', label: 'Sage Green', varName: 'var(--val-sage)', softVarName: 'var(--val-sage-soft)', hexLight: '#5b7866' },
  { key: 'slate', label: 'Slate Blue', varName: 'var(--val-slate)', softVarName: 'var(--val-slate-soft)', hexLight: '#567085' },
  { key: 'sand', label: 'Warm Sand', varName: 'var(--val-sand)', softVarName: 'var(--val-sand-soft)', hexLight: '#9e8152' },
  { key: 'terracotta', label: 'Soft Terracotta', varName: 'var(--val-terracotta)', softVarName: 'var(--val-terracotta-soft)', hexLight: '#a96a56' },
  { key: 'moss', label: 'Muted Moss', varName: 'var(--val-moss)', softVarName: 'var(--val-moss-soft)', hexLight: '#6c7a52' },
  { key: 'lavender', label: 'Dusk Lavender', varName: 'var(--val-lavender)', softVarName: 'var(--val-lavender-soft)', hexLight: '#7b6f8d' },
  { key: 'clay', label: 'Warm Clay', varName: 'var(--val-clay)', softVarName: 'var(--val-clay-soft)', hexLight: '#8d6e63' },
  { key: 'mist', label: 'Sea Mist', varName: 'var(--val-mist)', softVarName: 'var(--val-mist-soft)', hexLight: '#5f7f82' },
]

export function getValueColorTokens(color?: CoreValueColorKey): ValueColorStyle {
  return VALUE_COLOR_PALETTE.find((c) => c.key === color) ?? VALUE_COLOR_PALETTE[0]
}

export const CALENDAR_CATEGORY_COLORS: Record<CalendarCategory, { color: string; soft: string }> = {
  Personal: { color: 'var(--val-sage)', soft: 'var(--val-sage-soft)' },
  Family: { color: 'var(--val-terracotta)', soft: 'var(--val-terracotta-soft)' },
  Health: { color: 'var(--val-slate)', soft: 'var(--val-slate-soft)' },
  Learning: { color: 'var(--val-sand)', soft: 'var(--val-sand-soft)' },
  Travel: { color: 'var(--val-mist)', soft: 'var(--val-mist-soft)' },
}

export const FINANCE_CHART_PALETTE = [
  'var(--val-sage)',
  'var(--val-slate)',
  'var(--val-sand)',
  'var(--val-terracotta)',
  'var(--val-moss)',
  'var(--val-mist)',
  'var(--val-clay)',
  'var(--val-lavender)',
]
