/**
 * Currency & numeric formatting helpers for MYR (RM).
 * All monetary amounts are stored internally as integer sen (RM 1.00 = 100 sen).
 */

export function formatRM(amountSen: number, options?: { showDecimals?: boolean; showSign?: boolean }): string {
  const showDecimals = options?.showDecimals ?? true
  const showSign = options?.showSign ?? false
  const isNegative = amountSen < 0
  const absRM = Math.abs(amountSen) / 100

  const formatted = new Intl.NumberFormat('en-MY', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(absRM)

  const sign = isNegative ? '−' : showSign && amountSen > 0 ? '+' : ''
  return `${sign}RM ${formatted}`
}

export function parseRMToSen(input: string | number): number {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return 0
    return Math.round(input * 100)
  }
  const cleaned = input.replace(/[^0-9.-]/g, '')
  const parsed = Number.parseFloat(cleaned)
  if (!Number.isFinite(parsed)) return 0
  return Math.round(parsed * 100)
}

export function senToDecimalString(amountSen: number): string {
  return (amountSen / 100).toFixed(2)
}

export function formatPercent(ratio: number, decimals = 0): string {
  if (!Number.isFinite(ratio)) return '0%'
  return `${(ratio * 100).toFixed(decimals)}%`
}
