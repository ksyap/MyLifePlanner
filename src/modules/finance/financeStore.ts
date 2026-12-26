import { ref } from 'vue'
import { defineStore } from 'pinia'
import type {
  FinanceBudget,
  FinanceTransaction,
  ISODate,
  TransactionType,
  YearMonth,
} from '@/types/domain'
import { createId } from '@/lib/utils'

export const DEFAULT_INCOME_CATEGORIES = [
  'Dividends & Passive Income',
  'EPF / Fixed Deposit Draw',
  'Rental Income',
  'Other Income',
]

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Groceries',
  'Utilities',
  'Dining',
  'Health & Wellness',
  'Transport',
  'Family',
  'Leisure',
  'Travel',
  'Home & Misc',
]

export const useFinanceStore = defineStore('finance', () => {
  const transactions = ref<FinanceTransaction[]>([])
  const budgets = ref<FinanceBudget[]>([])

  function getTransactionsForMonth(month: YearMonth): FinanceTransaction[] {
    return transactions.value
      .filter((tx) => tx.date.startsWith(month))
      .sort((a, b) => b.date.localeCompare(a.date))
  }

  function getMonthlySummary(month: YearMonth) {
    const list = getTransactionsForMonth(month)
    let incomeSen = 0
    let expenseSen = 0

    for (const tx of list) {
      if (tx.type === 'income') incomeSen += tx.amountSen
      else expenseSen += tx.amountSen
    }

    const netSavingsSen = incomeSen - expenseSen
    const savingsRate = incomeSen > 0 ? netSavingsSen / incomeSen : 0

    return {
      incomeSen,
      expenseSen,
      netSavingsSen,
      savingsRate,
      count: list.length,
    }
  }

  function getCategoryBreakdown(month: YearMonth) {
    const list = getTransactionsForMonth(month).filter((tx) => tx.type === 'expense')
    const totals = new Map<string, number>()

    for (const b of budgets.value) {
      totals.set(b.category, 0)
    }
    for (const tx of list) {
      totals.set(tx.category, (totals.get(tx.category) ?? 0) + tx.amountSen)
    }

    const totalExpenseSen = list.reduce((sum, tx) => sum + tx.amountSen, 0)

    return Array.from(totals.entries())
      .map(([category, spentSen]) => {
        const budget = budgets.value.find((b) => b.category === category)
        const limitSen = budget?.limitSen ?? 0
        const share = totalExpenseSen > 0 ? spentSen / totalExpenseSen : 0
        const budgetProgress = limitSen > 0 ? spentSen / limitSen : 0
        return {
          category,
          spentSen,
          limitSen,
          share,
          budgetProgress,
        }
      })
      .sort((a, b) => b.spentSen - a.spentSen || b.limitSen - a.limitSen)
  }

  function addTransaction(input: {
    date: ISODate
    type: TransactionType
    category: string
    amountSen: number
    description: string
    notes?: string
  }) {
    const tx: FinanceTransaction = {
      id: createId('tx'),
      date: input.date,
      type: input.type,
      category: input.category.trim(),
      amountSen: Math.max(0, Math.round(input.amountSen)),
      description: input.description.trim(),
      notes: input.notes?.trim() || undefined,
    }
    transactions.value.unshift(tx)
    return tx
  }

  function updateTransaction(
    id: string,
    patch: Partial<Omit<FinanceTransaction, 'id'>>
  ) {
    const target = transactions.value.find((tx) => tx.id === id)
    if (!target) return
    if (patch.date !== undefined) target.date = patch.date
    if (patch.type !== undefined) target.type = patch.type
    if (patch.category !== undefined) target.category = patch.category.trim()
    if (patch.amountSen !== undefined) target.amountSen = Math.max(0, Math.round(patch.amountSen))
    if (patch.description !== undefined) target.description = patch.description.trim()
    if (patch.notes !== undefined) target.notes = patch.notes?.trim() || undefined
  }

  function deleteTransaction(id: string) {
    transactions.value = transactions.value.filter((tx) => tx.id !== id)
  }

  function setBudget(category: string, limitSen: number) {
    const clean = category.trim()
    if (!clean) return
    const existing = budgets.value.find((b) => b.category === clean)
    const rounded = Math.max(0, Math.round(limitSen))
    if (existing) {
      existing.limitSen = rounded
    } else {
      budgets.value.push({ category: clean, limitSen: rounded })
    }
  }

  function deleteBudget(category: string) {
    budgets.value = budgets.value.filter((b) => b.category !== category)
  }

  function hydrate(next: { transactions: FinanceTransaction[]; budgets: FinanceBudget[] }) {
    transactions.value = next.transactions.map((t) => ({ ...t }))
    budgets.value = next.budgets.map((b) => ({ ...b }))
  }

  return {
    transactions,
    budgets,
    getTransactionsForMonth,
    getMonthlySummary,
    getCategoryBreakdown,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    setBudget,
    deleteBudget,
    hydrate,
  }
})
