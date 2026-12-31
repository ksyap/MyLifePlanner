<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Library,
  BookMarked,
  ArrowRight,
  Star,
  CheckCircle2,
} from 'lucide-vue-next'
import type { Book, BookFormat } from '@/types/domain'
import { useBooksStore } from '@/modules/books/booksStore'
import { useAppStore } from '@/stores/appStore'
import { useToast } from '@/composables/useToast'
import { formatShortDate } from '@/lib/dates'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'

const booksStore = useBooksStore()
const appStore = useAppStore()
const { showToast } = useToast()

const formatLabels: Record<BookFormat, string> = {
  physical: 'Physical',
  ebook: 'E-book',
  audiobook: 'Audiobook',
}

const updatingProgressId = ref<string | null>(null)
const progressInput = ref('')

function startUpdateProgress(book: Book) {
  updatingProgressId.value = book.id
  progressInput.value = String(book.currentPage ?? 0)
}

function saveInlineProgress(book: Book) {
  const parsed = Number(progressInput.value)
  if (!Number.isNaN(parsed) && parsed >= 0) {
    booksStore.updateProgress(book.id, parsed, appStore.currentToday)
    showToast('Reading progress updated')
  }
  updatingProgressId.value = null
}

function markBookFinished(book: Book) {
  booksStore.updateBook(book.id, { status: 'finished' }, appStore.currentToday)
  showToast(`Finished "${book.title}"!`)
}
</script>

<template>
  <UiCard>
    <div class="flex items-center justify-between gap-2 mb-3">
      <div class="flex items-center gap-2">
        <Library class="h-4 w-4 text-[var(--accent-primary)]" />
        <h3 class="font-display text-base font-medium text-[var(--text-primary)]">
          Currently Reading
        </h3>
      </div>
      <RouterLink
        to="/books"
        class="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--accent-primary)]"
      >
        <span>All Books</span>
        <ArrowRight class="h-3 w-3" />
      </RouterLink>
    </div>

    <div v-if="booksStore.readingBooks.length > 0" class="space-y-3">
      <div
        v-for="book in booksStore.readingBooks"
        :key="book.id"
        class="flex gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-3.5"
      >
        <!-- Book Cover Thumbnail (same size as Books & Reading) -->
        <RouterLink
          to="/books"
          class="h-32 w-22 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 flex items-center justify-center"
        >
          <img
            v-if="book.coverUrl"
            :src="book.coverUrl"
            :alt="`Cover of ${book.title}`"
            class="h-full w-full object-cover"
            loading="lazy"
          />
          <div v-else class="flex flex-col items-center justify-center px-2 text-center text-[var(--text-muted)]">
            <BookMarked class="h-6 w-6 opacity-50 mb-1" />
            <span class="text-[10px] leading-tight line-clamp-2 opacity-70">{{ book.title }}</span>
          </div>
        </RouterLink>

        <!-- Book Details -->
        <div class="min-w-0 flex-1 flex flex-col justify-between gap-2.5">
          <div>
            <RouterLink to="/books" class="group block">
              <h4 class="font-display text-lg font-medium leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors line-clamp-2">
                {{ book.title }}
              </h4>
            </RouterLink>
            <p v-if="book.author" class="text-xs text-[var(--text-muted)] truncate mt-0.5">
              {{ book.author }}
            </p>

            <!-- Metadata Badges -->
            <div class="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <span
                v-if="book.format"
                class="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px]"
              >
                {{ formatLabels[book.format] }}
              </span>
              <span
                v-if="book.rating"
                class="inline-flex items-center gap-0.5 text-amber-500 font-medium tabular-nums"
                :title="`${book.rating} out of 5 stars`"
              >
                <Star class="h-3 w-3 fill-current" />
                <span>{{ book.rating }}</span>
              </span>
            </div>

            <!-- Progress Bar -->
            <div v-if="booksStore.getProgressPercent(book) !== null" class="mt-3 space-y-1">
              <div class="flex items-center justify-between text-[11px] text-[var(--text-muted)] tabular-nums">
                <span>Page {{ book.currentPage ?? 0 }} / {{ book.totalPages }}</span>
                <span>{{ booksStore.getProgressPercent(book) }}%</span>
              </div>
              <div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  class="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                  :style="{ width: `${booksStore.getProgressPercent(book)}%` }"
                />
              </div>
            </div>

            <!-- Notes Preview -->
            <p
              v-if="book.notes"
              class="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-2"
            >
              {{ book.notes }}
            </p>
          </div>

          <!-- Quick Actions Footer -->
          <div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <div class="text-[11px] text-[var(--text-muted)] tabular-nums">
              <span v-if="book.startedAt">
                Started {{ formatShortDate(book.startedAt) }}
              </span>
            </div>

            <div class="flex items-center gap-1.5">
              <form
                v-if="updatingProgressId === book.id"
                class="flex items-center gap-1.5"
                @submit.prevent="saveInlineProgress(book)"
              >
                <UiInput
                  v-model="progressInput"
                  type="number"
                  min="0"
                  :max="book.totalPages"
                  class="w-20 py-1 text-xs"
                  placeholder="Page"
                />
                <UiButton type="submit" size="sm">Save</UiButton>
                <UiButton variant="ghost" size="sm" @click="updatingProgressId = null">Cancel</UiButton>
              </form>

              <template v-else>
                <UiButton
                  v-if="book.totalPages"
                  variant="secondary"
                  size="sm"
                  @click="startUpdateProgress(book)"
                >
                  Update Page
                </UiButton>
                <UiButton variant="ghost" size="sm" @click="markBookFinished(book)">
                  <CheckCircle2 class="h-3.5 w-3.5" />
                  <span>Finish</span>
                </UiButton>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      v-else
      class="rounded-xl border border-dashed border-[var(--border-strong)] py-4 px-3 text-center text-xs text-[var(--text-muted)]"
    >
      No book on your Currently Reading shelf yet.
      <RouterLink to="/books" class="text-[var(--accent-primary)] hover:underline ml-1">
        Add a book
      </RouterLink>
    </div>
  </UiCard>
</template>
