<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Plus, Pencil, Trash2, Wallet } from 'lucide-vue-next'
import type { FinanceTransaction, ISODate, TransactionType, YearMonth } from '@/types/domain'
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  useFinanceStore,
} from '@/modules/finance/financeStore'
import { useAppStore } from '@/stores/appStore'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { addMonths, formatMonthYear, formatShortDate, getYearMonth } from '@/lib/dates'
import { formatPercent, formatRM, parseRMToSen, senToDecimalString } from '@/lib/currency'
import { FINANCE_CHART_PALETTE } from '@/lib/colors'
import DateNavigator from '@/components/DateNavigator.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'

const financeStore = useFinanceStore()
const appStore = useAppStore()
const { showToast } = useToast()
const { confirm } = useConfirm()

const currentMonth = computed(() => getYearMonth(appStore.currentToday))
const selectedMonth = ref<YearMonth>(currentMonth.value)

watch(currentMonth, (next) => {
  selectedMonth.value = next
})

const activeTab = ref<'transactions' | 'budgets'>('transactions')
const tabs = computed(() => [
  { value: 'transactions', label: 'Transactions', count: monthTransactions.value.length },
  { value: 'budgets', label: 'Budgets & Breakdown' },
])

const monthTransactions = computed(() => financeStore.getTransactionsForMonth(selectedMonth.value))
const summary = computed(() => financeStore.getMonthlySummary(selectedMonth.value))
const breakdown = computed(() => financeStore.getCategoryBreakdown(selectedMonth.value))
const hoveredCategory = ref<string | null>(null)
const activeSegment = computed(() =>
  donutSegments.value.find((s) => s.category === hoveredCategory.value) ?? null
)

// SVG Donut chart segments
const donutSegments = computed(() => {
  const nonZero = breakdown.value.filter((item) => item.spentSen > 0)
  const radius = 64
  const circumference = 2 * Math.PI * radius
  let cumulative = 0

  return nonZero.map((item, idx) => {
    const dash = item.share * circumference
    const offset = -cumulative
    cumulative += dash
    return {
      ...item,
      color: FINANCE_CHART_PALETTE[idx % FINANCE_CHART_PALETTE.length],
      dashArray: `${dash} ${circumference - dash}`,
      dashOffset: offset,
    }
  })
})

// Transaction Dialog
const txDialogOpen = ref(false)
const editingTxId = ref<string | null>(null)
const txType = ref<TransactionType>('expense')
const txDate = ref<ISODate>(appStore.currentToday)
const txCategory = ref('Groceries')
const txAmountRM = ref('')
const txDescription = ref('')
const txNotes = ref('')

const availableCategories = computed(() =>
  txType.value === 'income' ? DEFAULT_INCOME_CATEGORIES : DEFAULT_EXPENSE_CATEGORIES
)

watch(txType, (next) => {
  const list = next === 'income' ? DEFAULT_INCOME_CATEGORIES : DEFAULT_EXPENSE_CATEGORIES
  if (!list.includes(txCategory.value)) {
    txCategory.value = list[0]
  }
})

function openAddTx() {
  editingTxId.value = null
  txType.value = 'expense'
  txDate.value = selectedMonth.value === currentMonth.value
    ? appStore.currentToday
    : `${selectedMonth.value}-01`
  txCategory.value = 'Groceries'
  txAmountRM.value = ''
  txDescription.value = ''
  txNotes.value = ''
  txDialogOpen.value = true
}

function openEditTx(tx: FinanceTransaction) {
  editingTxId.value = tx.id
  txType.value = tx.type
  txDate.value = tx.date
  txCategory.value = tx.category
  txAmountRM.value = senToDecimalString(tx.amountSen)
  txDescription.value = tx.description
  txNotes.value = tx.notes ?? ''
  txDialogOpen.value = true
}

function saveTx() {
  const amountSen = parseRMToSen(txAmountRM.value)
  if (!txDescription.value.trim() || amountSen <= 0) return

  const payload = {
    date: txDate.value,
    type: txType.value,
    category: txCategory.value,
    amountSen,
    description: txDescription.value,
    notes: txNotes.value || undefined,
  }

  if (editingTxId.value) {
    financeStore.updateTransaction(editingTxId.value, payload)
    showToast('Transaction updated')
  } else {
    financeStore.addTransaction(payload)
    showToast('Transaction recorded')
  }
  txDialogOpen.value = false
}

async function handleDeleteTx(tx: FinanceTransaction) {
  const ok = await confirm({
    title: `Delete "${tx.description}"?`,
    description: 'This transaction will be removed from your monthly cashflow.',
    confirmLabel: 'Delete Transaction',
    tone: 'caution',
  })
  if (!ok) return
  financeStore.deleteTransaction(tx.id)
  showToast('Transaction deleted', 'info')
}

// Budget edit dialog
const budgetDialogOpen = ref(false)
const budgetCategory = ref('Groceries')
const budgetLimitRM = ref('')

function openBudgetDialog(category?: string, currentLimitSen = 50000) {
  budgetCategory.value = category ?? DEFAULT_EXPENSE_CATEGORIES[0]
  budgetLimitRM.value = senToDecimalString(currentLimitSen)
  budgetDialogOpen.value = true
}

function saveBudget() {
  const limitSen = parseRMToSen(budgetLimitRM.value)
  if (!budgetCategory.value || limitSen <= 0) return
  financeStore.setBudget(budgetCategory.value, limitSen)
  budgetDialogOpen.value = false
  showToast(`Monthly budget saved for ${budgetCategory.value}`)
}
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <div class="text-xs font-medium uppercase tracking-[0.1em] text-[var(--accent-primary)]">
          Life · Calm Retirement Cashflow (MYR)
        </div>
        <h1 class="mt-1 font-display text-3xl font-normal text-[var(--text-primary)]">
          Finance Tracker
        </h1>
        <p class="mt-1 text-sm text-[var(--text-muted)]">
          Manual, mindful stewardship in Malaysian Ringgit — stored accurately in integer sen.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <DateNavigator
          label=""
          current-label="This Month"
          :is-current="selectedMonth === currentMonth"
          @prev="selectedMonth = addMonths(selectedMonth, -1)"
          @today="selectedMonth = currentMonth"
          @next="selectedMonth = addMonths(selectedMonth, 1)"
        />
        <UiButton @click="openAddTx">
          <Plus class="h-4 w-4" />
          <span>Record Entry</span>
        </UiButton>
      </div>
    </header>

    <div class="text-sm font-medium text-[var(--text-secondary)]">
      Overview for {{ formatMonthYear(selectedMonth) }}
    </div>

    <!-- Top 4 Summary Cards -->
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <UiCard>
        <div class="text-xs text-[var(--text-muted)]">Monthly Income</div>
        <div class="mt-1.5 font-display text-2xl text-[var(--val-sage)] tabular-nums">
          {{ formatRM(summary.incomeSen) }}
        </div>
      </UiCard>

      <UiCard>
        <div class="text-xs text-[var(--text-muted)]">Monthly Expenses</div>
        <div class="mt-1.5 font-display text-2xl text-[var(--text-primary)] tabular-nums">
          {{ formatRM(summary.expenseSen) }}
        </div>
      </UiCard>

      <UiCard>
        <div class="text-xs text-[var(--text-muted)]">Net Savings</div>
        <div class="mt-1.5 font-display text-2xl text-[var(--val-slate)] tabular-nums">
          {{ formatRM(summary.netSavingsSen, { showSign: true }) }}
        </div>
      </UiCard>

      <UiCard>
        <div class="text-xs text-[var(--text-muted)]">Savings Rate</div>
        <div class="mt-1.5 font-display text-2xl text-[var(--accent-primary)] tabular-nums">
          {{ formatPercent(summary.savingsRate, 1) }}
        </div>
      </UiCard>
    </div>

    <UiTabs v-model="activeTab" :tabs="tabs" />

    <!-- TRANSACTIONS TAB -->
    <div v-if="activeTab === 'transactions'">
      <UiCard v-if="monthTransactions.length > 0" :padded="false" class="overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full min-w-[600px] border-collapse text-sm">
            <thead>
              <tr class="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 text-xs text-[var(--text-muted)]">
                <th class="py-3 px-4 text-left font-medium">Date</th>
                <th class="py-3 px-4 text-left font-medium">Description</th>
                <th class="py-3 px-4 text-left font-medium">Category</th>
                <th class="py-3 px-4 text-right font-medium">Amount (RM)</th>
                <th class="py-3 px-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border-subtle)]/70">
              <tr
                v-for="tx in monthTransactions"
                :key="tx.id"
                class="hover:bg-[var(--bg-subtle)]/35 transition-colors"
              >
                <td class="py-3 px-4 text-xs tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                  {{ formatShortDate(tx.date) }}
                </td>
                <td class="py-3 px-4">
                  <div class="font-medium text-[var(--text-primary)]">{{ tx.description }}</div>
                  <div v-if="tx.notes" class="text-xs text-[var(--text-muted)]">{{ tx.notes }}</div>
                </td>
                <td class="py-3 px-4">
                  <span
                    :class="[
                      'inline-flex rounded-full px-2.5 py-0.5 text-xs',
                      tx.type === 'income'
                        ? 'bg-[var(--val-sage-soft)] text-[var(--val-sage)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
                    ]"
                  >
                    {{ tx.category }}
                  </span>
                </td>
                <td
                  :class="[
                    'py-3 px-4 text-right font-medium tabular-nums whitespace-nowrap',
                    tx.type === 'income' ? 'text-[var(--val-sage)]' : 'text-[var(--text-primary)]',
                  ]"
                >
                  {{ tx.type === 'income' ? '+' : '−' }}{{ formatRM(tx.amountSen) }}
                </td>
                <td class="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                    aria-label="Edit transaction"
                    @click="openEditTx(tx)"
                  >
                    <Pencil class="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--val-terracotta)] cursor-pointer"
                    aria-label="Delete transaction"
                    @click="handleDeleteTx(tx)"
                  >
                    <Trash2 class="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </UiCard>

      <UiEmptyState
        v-else
        :icon="Wallet"
        :title="`No entries for ${formatMonthYear(selectedMonth)}`"
        description="Record retirement dividends, transfers, or everyday expenses at your own pace."
      >
        <template #action>
          <UiButton @click="openAddTx">
            <Plus class="h-4 w-4" />
            <span>Record First Entry</span>
          </UiButton>
        </template>
      </UiEmptyState>
    </div>

    <!-- BUDGETS & BREAKDOWN TAB -->
    <div v-else class="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)] items-start">
      <!-- Monthly Budgets -->
      <UiCard>
        <div class="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2 class="font-display text-lg font-medium text-[var(--text-primary)]">
              Monthly Category Budgets
            </h2>
            <p class="text-xs text-[var(--text-muted)]">
              Gentle guideposts rather than strict limits. Click any category to adjust.
            </p>
          </div>
          <UiButton variant="secondary" size="sm" @click="openBudgetDialog()">
            <Plus class="h-3.5 w-3.5" />
            <span>Set Budget</span>
          </UiButton>
        </div>

        <div class="space-y-4">
          <div
            v-for="(item, idx) in breakdown"
            :key="item.category"
            class="space-y-1.5"
          >
            <div class="flex items-center justify-between text-sm">
              <button
                type="button"
                class="flex items-center gap-2 font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
                @click="openBudgetDialog(item.category, item.limitSen || 50000)"
              >
                <span
                  class="h-2.5 w-2.5 rounded-full"
                  :style="{ backgroundColor: FINANCE_CHART_PALETTE[idx % FINANCE_CHART_PALETTE.length] }"
                />
                <span>{{ item.category }}</span>
              </button>
              <div class="text-xs tabular-nums text-[var(--text-secondary)]">
                <span class="font-medium text-[var(--text-primary)]">{{ formatRM(item.spentSen) }}</span>
                <span v-if="item.limitSen > 0" class="text-[var(--text-muted)]">
                  / {{ formatRM(item.limitSen) }}
                </span>
              </div>
            </div>

            <div class="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                class="h-full rounded-full transition-all duration-300"
                :style="{
                  width: `${Math.min(100, Math.round((item.limitSen > 0 ? item.budgetProgress : item.share) * 100))}%`,
                  backgroundColor:
                    item.limitSen > 0 && item.spentSen > item.limitSen
                      ? 'var(--val-terracotta)'
                      : FINANCE_CHART_PALETTE[idx % FINANCE_CHART_PALETTE.length],
                }"
              />
            </div>
          </div>
        </div>
      </UiCard>

      <!-- Category Breakdown Donut Chart -->
      <UiCard>
        <h2 class="font-display text-lg font-medium text-[var(--text-primary)] mb-1">
          Spending Breakdown
        </h2>
        <p class="text-xs text-[var(--text-muted)] mb-5">
          Proportion of expenses in {{ formatMonthYear(selectedMonth) }}.
        </p>

        <div v-if="donutSegments.length > 0" class="flex flex-col items-center">
          <div class="relative h-48 w-48">
            <svg viewBox="0 0 160 160" class="h-full w-full -rotate-90">
              <circle
                cx="80"
                cy="80"
                r="64"
                fill="none"
                stroke="var(--bg-subtle)"
                stroke-width="20"
              />
              <circle
                v-for="seg in donutSegments"
                :key="seg.category"
                cx="80"
                cy="80"
                r="64"
                fill="none"
                :stroke="seg.color"
                :stroke-width="hoveredCategory === seg.category ? 24 : 20"
                :stroke-opacity="hoveredCategory && hoveredCategory !== seg.category ? 0.35 : 1"
                :stroke-dasharray="seg.dashArray"
                :stroke-dashoffset="seg.dashOffset"
                class="transition-all duration-150 cursor-pointer"
                @mouseenter="hoveredCategory = seg.category"
                @mouseleave="hoveredCategory = null"
              />
            </svg>
            <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <span class="text-xs text-muted-foreground truncate max-w-[110px]">
                {{ activeSegment ? activeSegment.category : 'Total Spent' }}
              </span>
              <span class="font-display text-base font-semibold tabular-nums text-foreground">
                {{
                  activeSegment
                    ? formatRM(activeSegment.spentSen, { showDecimals: false })
                    : formatRM(summary.expenseSen, { showDecimals: false })
                }}
              </span>
            </div>
          </div>

          <ul class="mt-6 w-full space-y-1.5">
            <li
              v-for="seg in donutSegments"
              :key="seg.category"
              :class="[
                'flex items-center justify-between rounded-lg px-2 py-1 text-xs transition-colors cursor-pointer',
                hoveredCategory === seg.category ? 'bg-secondary' : 'hover:bg-secondary/60',
              ]"
              @mouseenter="hoveredCategory = seg.category"
              @mouseleave="hoveredCategory = null"
            >
              <span class="flex items-center gap-2 text-[var(--text-secondary)]">
                <span class="h-2.5 w-2.5 rounded-full" :style="{ backgroundColor: seg.color }" />
                <span>{{ seg.category }}</span>
              </span>
              <span class="tabular-nums text-[var(--text-primary)] font-medium">
                {{ formatPercent(seg.share) }} · {{ formatRM(seg.spentSen, { showDecimals: false }) }}
              </span>
            </li>
          </ul>
        </div>

        <div
          v-else
          class="rounded-xl border border-dashed border-[var(--border-strong)] py-10 px-4 text-center text-xs text-[var(--text-muted)]"
        >
          No expenses recorded for this month yet.
        </div>
      </UiCard>
    </div>

    <!-- Transaction Dialog -->
    <UiDialog
      :open="txDialogOpen"
      :title="editingTxId ? 'Edit Transaction' : 'Record Transaction'"
      subtitle="Enter amounts in RM (e.g., 145.50). Stored internally in integer sen."
      @close="txDialogOpen = false"
    >
      <form id="tx-form" class="space-y-4" @submit.prevent="saveTx">
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="t in [
              { value: 'expense', label: 'Expense' },
              { value: 'income', label: 'Income' },
            ]"
            :key="t.value"
            type="button"
            :class="[
              'rounded-xl border py-2 text-sm font-medium transition-colors cursor-pointer',
              txType === t.value
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)]',
            ]"
            @click="txType = t.value as TransactionType"
          >
            {{ t.label }}
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">Date</label>
            <UiInput v-model="txDate" type="date" required />
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">Amount (RM)</label>
            <UiInput
              v-model="txAmountRM"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              required
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">Category</label>
          <UiSelect v-model="txCategory">
            <option v-for="c in availableCategories" :key="c" :value="c">{{ c }}</option>
          </UiSelect>
        </div>

        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">Description</label>
          <UiInput v-model="txDescription" placeholder="e.g., Weekly market groceries" required />
        </div>

        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">Notes (optional)</label>
          <UiTextarea v-model="txNotes" :rows="2" placeholder="Any gentle context…" />
        </div>
      </form>

      <template #footer>
        <UiButton variant="ghost" @click="txDialogOpen = false">Cancel</UiButton>
        <UiButton type="submit" form="tx-form">
          {{ editingTxId ? 'Save Changes' : 'Record Entry' }}
        </UiButton>
      </template>
    </UiDialog>

    <!-- Budget Dialog -->
    <UiDialog
      :open="budgetDialogOpen"
      title="Set Monthly Category Budget"
      max-width="sm"
      @close="budgetDialogOpen = false"
    >
      <form id="budget-form" class="space-y-4" @submit.prevent="saveBudget">
        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">Category</label>
          <UiSelect v-model="budgetCategory">
            <option v-for="c in DEFAULT_EXPENSE_CATEGORIES" :key="c" :value="c">{{ c }}</option>
          </UiSelect>
        </div>
        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">
            Monthly Guidepost (RM)
          </label>
          <UiInput v-model="budgetLimitRM" type="number" step="10" min="1" required />
        </div>
      </form>

      <template #footer>
        <UiButton variant="ghost" @click="budgetDialogOpen = false">Cancel</UiButton>
        <UiButton type="submit" form="budget-form">Save Budget</UiButton>
      </template>
    </UiDialog>
  </div>
</template>
