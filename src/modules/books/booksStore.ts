import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Book, BookFormat, BookStatus, ISODate } from '@/types/domain'
import { createId } from '@/lib/utils'

export const useBooksStore = defineStore('books', () => {
  const books = ref<Book[]>([])

  const readingBooks = computed(() =>
    books.value
      .filter((b) => b.status === 'reading')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  )

  const wantToReadBooks = computed(() =>
    books.value
      .filter((b) => b.status === 'want_to_read')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  )

  const finishedBooks = computed(() =>
    books.value
      .filter((b) => b.status === 'finished')
      .sort((a, b) => (b.finishedAt ?? b.updatedAt).localeCompare(a.finishedAt ?? a.updatedAt))
  )

  const pausedBooks = computed(() =>
    books.value
      .filter((b) => b.status === 'paused')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  )

  function getProgressPercent(book: Book): number | null {
    if (!book.totalPages || book.totalPages <= 0) return null
    const current = book.currentPage ?? 0
    return Math.max(0, Math.min(100, Math.round((current / book.totalPages) * 100)))
  }

  function addBook(input: {
    title: string
    author?: string
    status?: BookStatus
    format?: BookFormat
    coverUrl?: string
    currentPage?: number
    totalPages?: number
    rating?: number
    startedAt?: ISODate
    finishedAt?: ISODate
    notes?: string
    valueId?: string
    createdAt: ISODate
  }) {
    const status = input.status ?? 'want_to_read'
    const now = new Date().toISOString()
    const item: Book = {
      id: createId('bk'),
      title: input.title.trim(),
      author: (input.author ?? '').trim(),
      status,
      format: input.format || undefined,
      coverUrl: input.coverUrl?.trim() || undefined,
      currentPage:
        input.currentPage !== undefined && !Number.isNaN(input.currentPage)
          ? Math.max(0, Math.round(input.currentPage))
          : undefined,
      totalPages:
        input.totalPages !== undefined && !Number.isNaN(input.totalPages) && input.totalPages > 0
          ? Math.round(input.totalPages)
          : undefined,
      rating: input.rating && input.rating >= 1 && input.rating <= 5 ? input.rating : undefined,
      startedAt:
        input.startedAt || (status === 'reading' ? input.createdAt : undefined),
      finishedAt:
        input.finishedAt || (status === 'finished' ? input.createdAt : undefined),
      notes: input.notes?.trim() || undefined,
      valueId: input.valueId || undefined,
      createdAt: input.createdAt,
      updatedAt: now,
    }
    books.value.unshift(item)
    return item
  }

  function updateBook(
    id: string,
    patch: Partial<
      Pick<
        Book,
        | 'title'
        | 'author'
        | 'status'
        | 'format'
        | 'coverUrl'
        | 'currentPage'
        | 'totalPages'
        | 'rating'
        | 'startedAt'
        | 'finishedAt'
        | 'notes'
        | 'valueId'
      >
    >,
    today?: ISODate
  ) {
    const target = books.value.find((b) => b.id === id)
    if (!target) return

    if (patch.title !== undefined) target.title = patch.title.trim()
    if (patch.author !== undefined) target.author = patch.author.trim()
    if (patch.status !== undefined) {
      target.status = patch.status
      if (patch.status === 'reading' && !target.startedAt && today) {
        target.startedAt = today
      }
      if (patch.status === 'finished') {
        if (!target.finishedAt && today) target.finishedAt = today
        if (target.totalPages && (!target.currentPage || target.currentPage < target.totalPages)) {
          target.currentPage = target.totalPages
        }
      }
    }
    if ('format' in patch) target.format = patch.format || undefined
    if ('coverUrl' in patch) target.coverUrl = patch.coverUrl?.trim() || undefined
    if ('currentPage' in patch) {
      target.currentPage =
        patch.currentPage !== undefined && !Number.isNaN(patch.currentPage)
          ? Math.max(0, Math.round(patch.currentPage))
          : undefined
    }
    if ('totalPages' in patch) {
      target.totalPages =
        patch.totalPages !== undefined && !Number.isNaN(patch.totalPages) && patch.totalPages > 0
          ? Math.round(patch.totalPages)
          : undefined
    }
    if ('rating' in patch) {
      target.rating =
        patch.rating && patch.rating >= 1 && patch.rating <= 5 ? patch.rating : undefined
    }
    if ('startedAt' in patch) target.startedAt = patch.startedAt || undefined
    if ('finishedAt' in patch) target.finishedAt = patch.finishedAt || undefined
    if ('notes' in patch) target.notes = patch.notes?.trim() || undefined
    if ('valueId' in patch) target.valueId = patch.valueId || undefined

    target.updatedAt = new Date().toISOString()
  }

  function updateProgress(id: string, currentPage: number, today: ISODate) {
    const target = books.value.find((b) => b.id === id)
    if (!target) return
    const next = Math.max(0, Math.round(currentPage))
    target.currentPage = target.totalPages ? Math.min(next, target.totalPages) : next
    if (target.totalPages && target.currentPage >= target.totalPages && target.status === 'reading') {
      target.status = 'finished'
      target.finishedAt = target.finishedAt ?? today
    }
    target.updatedAt = new Date().toISOString()
  }

  function deleteBook(id: string) {
    books.value = books.value.filter((b) => b.id !== id)
  }

  function hydrate(next: Book[]) {
    books.value = next.map((b) => ({ ...b }))
  }

  return {
    books,
    readingBooks,
    wantToReadBooks,
    finishedBooks,
    pausedBooks,
    getProgressPercent,
    addBook,
    updateBook,
    updateProgress,
    deleteBook,
    hydrate,
  }
})
