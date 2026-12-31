<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Plus,
  Pencil,
  Trash2,
  Library,
  Star,
  Upload,
  X,
  BookMarked,
  CheckCircle2,
  Search,
} from 'lucide-vue-next'
import type { Book, BookFormat, BookStatus } from '@/types/domain'
import { useBooksStore } from '@/modules/books/booksStore'
import { useAppStore } from '@/stores/appStore'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { formatShortDate } from '@/lib/dates'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'

const booksStore = useBooksStore()
const appStore = useAppStore()
const { showToast } = useToast()
const { confirm } = useConfirm()

const activeYear = computed(() => appStore.currentToday.slice(0, 4))
const activeTab = ref<'reading' | 'want_to_read' | 'finished' | 'paused' | 'all'>('reading')
const searchQuery = ref('')
const filterFinishedYear = ref('')

const tabs = computed(() => [
  { value: 'reading', label: `Reading (${booksStore.readingBooks.length})` },
  { value: 'want_to_read', label: `Want to Read (${booksStore.wantToReadBooks.length})` },
  { value: 'finished', label: `Finished (${booksStore.finishedBooks.length})` },
  { value: 'paused', label: `Paused (${booksStore.pausedBooks.length})` },
  { value: 'all', label: `All (${booksStore.books.length})` },
])

const finishedThisYearCount = computed(
  () => booksStore.finishedBooks.filter((b) => (b.finishedAt ?? '').startsWith(activeYear.value)).length
)

const finishedYears = computed(() => {
  const set = new Set<string>([activeYear.value])
  for (const b of booksStore.finishedBooks) {
    if (b.finishedAt) set.add(b.finishedAt.slice(0, 4))
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a))
})

const visibleBooks = computed(() => {
  let list: Book[] = []
  if (activeTab.value === 'reading') list = booksStore.readingBooks
  else if (activeTab.value === 'want_to_read') list = booksStore.wantToReadBooks
  else if (activeTab.value === 'finished') list = booksStore.finishedBooks
  else if (activeTab.value === 'paused') list = booksStore.pausedBooks
  else list = booksStore.books

  if (activeTab.value === 'finished' && filterFinishedYear.value) {
    list = list.filter((b) => (b.finishedAt ?? '').startsWith(filterFinishedYear.value))
  }

  const q = searchQuery.value.trim().toLowerCase()
  if (q) {
    list = list.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        (b.notes ?? '').toLowerCase().includes(q)
    )
  }
  return list
})

const statusLabels: Record<BookStatus, string> = {
  reading: 'Reading',
  want_to_read: 'Want to Read',
  finished: 'Finished',
  paused: 'Paused',
}

const formatLabels: Record<BookFormat, string> = {
  physical: 'Physical',
  ebook: 'E-book',
  audiobook: 'Audiobook',
}

// Inline progress update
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

function startReadingBook(book: Book) {
  booksStore.updateBook(book.id, { status: 'reading' }, appStore.currentToday)
  showToast(`Started reading "${book.title}"`)
}

// Add / Edit Book Dialog
const dialogOpen = ref(false)
const editingId = ref<string | null>(null)
const formTitle = ref('')
const formAuthor = ref('')
const formStatus = ref<BookStatus>('reading')
const formFormat = ref<'' | BookFormat>('physical')
const formCoverUrl = ref('')
const formCurrentPage = ref('')
const formTotalPages = ref('')
const formRating = ref<number>(0)
const formStartedAt = ref('')
const formFinishedAt = ref('')
const formNotes = ref('')
const coverUploading = ref(false)
const coverError = ref('')
const coverFileInputRef = ref<HTMLInputElement | null>(null)

function openAddBook() {
  editingId.value = null
  formTitle.value = ''
  formAuthor.value = ''
  formStatus.value = activeTab.value === 'all' ? 'reading' : activeTab.value
  formFormat.value = 'physical'
  formCoverUrl.value = ''
  formCurrentPage.value = ''
  formTotalPages.value = ''
  formRating.value = 0
  formStartedAt.value = formStatus.value === 'reading' ? appStore.currentToday : ''
  formFinishedAt.value = formStatus.value === 'finished' ? appStore.currentToday : ''
  formNotes.value = ''
  coverError.value = ''
  dialogOpen.value = true
}

function openEditBook(book: Book) {
  editingId.value = book.id
  formTitle.value = book.title
  formAuthor.value = book.author
  formStatus.value = book.status
  formFormat.value = book.format ?? ''
  formCoverUrl.value = book.coverUrl ?? ''
  formCurrentPage.value = book.currentPage !== undefined ? String(book.currentPage) : ''
  formTotalPages.value = book.totalPages !== undefined ? String(book.totalPages) : ''
  formRating.value = book.rating ?? 0
  formStartedAt.value = book.startedAt ?? ''
  formFinishedAt.value = book.finishedAt ?? ''
  formNotes.value = book.notes ?? ''
  coverError.value = ''
  dialogOpen.value = true
}

/** Resize and compress an uploaded book cover image to a lightweight ~15-25KB WebP/JPEG data URL */
async function compressCoverImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read image file'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Invalid image file'))
      img.onload = () => {
        const maxW = 260
        const maxH = 390
        const scale = Math.min(1, maxW / img.width, maxH / img.height)
        const targetW = Math.max(1, Math.round(img.width * scale))
        const targetH = Math.max(1, Math.round(img.height * scale))

        const canvas = document.createElement('canvas')
        canvas.width = targetW
        canvas.height = targetH
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Canvas unavailable'))
          return
        }
        ctx.drawImage(img, 0, 0, targetW, targetH)

        let dataUrl = canvas.toDataURL('image/webp', 0.82)
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82)
        }
        if (dataUrl.length > 240_000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.65)
        }
        resolve(dataUrl)
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

async function handleCoverFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  coverError.value = ''
  if (!file.type.startsWith('image/')) {
    coverError.value = 'Please choose an image file (JPG, PNG, or WebP).'
    return
  }

  coverUploading.value = true
  try {
    formCoverUrl.value = await compressCoverImage(file)
    showToast('Book cover ready')
  } catch {
    coverError.value = 'Could not process that image. Try another photo or paste an image URL.'
  } finally {
    coverUploading.value = false
  }
}

function saveBook() {
  if (!formTitle.value.trim()) return

  const currentPageNum = formCurrentPage.value.trim() !== '' ? Number(formCurrentPage.value) : undefined
  const totalPagesNum = formTotalPages.value.trim() !== '' ? Number(formTotalPages.value) : undefined

  const payload = {
    title: formTitle.value,
    author: formAuthor.value,
    status: formStatus.value,
    format: formFormat.value || undefined,
    coverUrl: formCoverUrl.value,
    currentPage: currentPageNum,
    totalPages: totalPagesNum,
    rating: formRating.value > 0 ? formRating.value : undefined,
    startedAt: formStartedAt.value || undefined,
    finishedAt: formFinishedAt.value || undefined,
    notes: formNotes.value,
  }

  if (editingId.value) {
    booksStore.updateBook(editingId.value, payload, appStore.currentToday)
    showToast('Book updated')
  } else {
    booksStore.addBook({ ...payload, createdAt: appStore.currentToday })
    showToast('Book added to your library')
  }
  dialogOpen.value = false
}

async function handleDeleteBook(book: Book) {
  const ok = await confirm({
    title: `Remove "${book.title}"?`,
    description: 'This removes the book and its notes from your library.',
    confirmLabel: 'Remove Book',
    tone: 'caution',
  })
  if (!ok) return
  booksStore.deleteBook(book.id)
  showToast('Book removed', 'info')
}
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="text-xs font-medium uppercase tracking-[0.1em] text-[var(--accent-primary)]">
          Life · Personal Library
        </div>
        <h1 class="mt-1 font-display text-3xl font-normal text-[var(--text-primary)]">
          Books &amp; Reading
        </h1>
        <p class="mt-1 text-sm text-[var(--text-muted)]">
          Read for curiosity and joy — track what you’re reading, save favourite takeaways, and revisit finished books.
        </p>
      </div>

      <UiButton @click="openAddBook">
        <Plus class="h-4 w-4" />
        <span>Add Book</span>
      </UiButton>
    </header>

    <!-- Calm Reading Glance -->
    <div class="grid gap-3 grid-cols-3">
      <UiCard class="p-4">
        <div class="text-xs text-[var(--text-muted)]">Currently Reading</div>
        <div class="mt-1 font-display text-2xl font-medium tabular-nums text-[var(--text-primary)]">
          {{ booksStore.readingBooks.length }}
        </div>
      </UiCard>
      <UiCard class="p-4">
        <div class="text-xs text-[var(--text-muted)]">Finished in {{ activeYear }}</div>
        <div class="mt-1 font-display text-2xl font-medium tabular-nums text-[var(--accent-primary)]">
          {{ finishedThisYearCount }}
        </div>
      </UiCard>
      <UiCard class="p-4">
        <div class="text-xs text-[var(--text-muted)]">Want to Read</div>
        <div class="mt-1 font-display text-2xl font-medium tabular-nums text-[var(--text-primary)]">
          {{ booksStore.wantToReadBooks.length }}
        </div>
      </UiCard>
    </div>

    <!-- Shelf Tabs & Search -->
    <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <UiTabs v-model="activeTab" :tabs="tabs" />

      <div class="flex flex-wrap items-center gap-2">
        <UiSelect
          v-if="activeTab === 'finished'"
          v-model="filterFinishedYear"
          class="w-32"
        >
          <option value="">All Years</option>
          <option v-for="yr in finishedYears" :key="yr" :value="yr">{{ yr }}</option>
        </UiSelect>

        <div class="relative flex-1 sm:w-56">
          <Search class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
          <UiInput
            v-model="searchQuery"
            placeholder="Search title, author, notes…"
            class="pl-8"
          />
        </div>
      </div>
    </div>

    <!-- Books Grid -->
    <div v-if="visibleBooks.length > 0" class="grid gap-4 md:grid-cols-2">
      <UiCard v-for="book in visibleBooks" :key="book.id" class="flex gap-4">
        <!-- Book Cover Thumbnail -->
        <div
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
        </div>

        <!-- Book Details -->
        <div class="min-w-0 flex-1 flex flex-col justify-between gap-2.5">
          <div>
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <h2 class="font-display text-lg font-medium leading-snug text-[var(--text-primary)] line-clamp-2">
                  {{ book.title }}
                </h2>
                <p v-if="book.author" class="text-xs text-[var(--text-muted)] truncate mt-0.5">
                  {{ book.author }}
                </p>
              </div>

              <div class="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="Edit book"
                  @click="openEditBook(book)"
                >
                  <Pencil class="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--val-terracotta)] cursor-pointer"
                  aria-label="Delete book"
                  @click="handleDeleteBook(book)"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <!-- Metadata Badges -->
            <div class="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <span
                v-if="activeTab === 'all'"
                class="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-primary)]"
              >
                {{ statusLabels[book.status] }}
              </span>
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

            <!-- Progress Bar (when totalPages set) -->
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

            <!-- Notes / Takeaways Preview -->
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
              <span v-if="book.status === 'finished' && book.finishedAt">
                Finished {{ formatShortDate(book.finishedAt) }}
              </span>
              <span v-else-if="book.startedAt">
                Started {{ formatShortDate(book.startedAt) }}
              </span>
            </div>

            <div class="flex items-center gap-1.5">
              <!-- Inline page updater for Reading shelf -->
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

              <template v-else-if="book.status === 'reading'">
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

              <UiButton
                v-else-if="book.status === 'want_to_read' || book.status === 'paused'"
                variant="secondary"
                size="sm"
                @click="startReadingBook(book)"
              >
                Start Reading
              </UiButton>
            </div>
          </div>
        </div>
      </UiCard>
    </div>

    <UiEmptyState
      v-else
      :icon="Library"
      title="No books on this shelf yet"
      description="Add a book you're currently reading or one you'd love to pick up soon."
    >
      <template #action>
        <UiButton @click="openAddBook">
          <Plus class="h-4 w-4" />
          <span>Add Book</span>
        </UiButton>
      </template>
    </UiEmptyState>

    <!-- Add / Edit Book Dialog -->
    <UiDialog
      :open="dialogOpen"
      :title="editingId ? 'Edit Book' : 'Add Book'"
      subtitle="Upload a book cover photo (auto-compressed) or paste an image URL."
      max-width="lg"
      @close="dialogOpen = false"
    >
      <form id="book-form" class="space-y-4" @submit.prevent="saveBook">
        <!-- Cover Image Section -->
        <div class="flex flex-col sm:flex-row gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/35 p-3.5">
          <div
            class="h-32 w-22 shrink-0 self-center sm:self-start overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex items-center justify-center relative"
          >
            <img
              v-if="formCoverUrl"
              :src="formCoverUrl"
              alt="Book cover preview"
              class="h-full w-full object-cover"
            />
            <BookMarked v-else class="h-6 w-6 text-[var(--text-muted)] opacity-50" />
            <button
              v-if="formCoverUrl"
              type="button"
              class="absolute top-1 right-1 rounded-full bg-black/65 p-0.5 text-white hover:bg-black cursor-pointer"
              title="Remove cover"
              aria-label="Remove cover"
              @click="formCoverUrl = ''"
            >
              <X class="h-3 w-3" />
            </button>
          </div>

          <div class="flex-1 space-y-2.5">
            <div class="text-xs font-medium text-[var(--text-secondary)]">
              Book Cover Image (optional)
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <UiButton
                variant="secondary"
                size="sm"
                :disabled="coverUploading"
                @click="coverFileInputRef?.click()"
              >
                <Upload class="h-3.5 w-3.5" />
                <span>{{ coverUploading ? 'Compressing…' : 'Upload Photo' }}</span>
              </UiButton>
              <input
                ref="coverFileInputRef"
                type="file"
                accept="image/*"
                class="hidden"
                @change="handleCoverFileChange"
              />
              <span class="text-[11px] text-[var(--text-muted)]">
                Auto-resized to ~20 KB for fast cloud sync
              </span>
            </div>

            <UiInput
              v-model="formCoverUrl"
              placeholder="Or paste cover image URL (https://…)"
            />

            <p v-if="coverError" class="text-xs text-[var(--val-terracotta)]">
              {{ coverError }}
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Book Title
            </label>
            <UiInput v-model="formTitle" placeholder="e.g., Four Thousand Weeks" required />
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Author
            </label>
            <UiInput v-model="formAuthor" placeholder="e.g., Oliver Burkeman" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Shelf / Status
            </label>
            <UiSelect v-model="formStatus">
              <option value="reading">Currently Reading</option>
              <option value="want_to_read">Want to Read</option>
              <option value="finished">Finished</option>
              <option value="paused">Paused</option>
            </UiSelect>
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Format
            </label>
            <UiSelect v-model="formFormat">
              <option value="">Any</option>
              <option value="physical">Physical</option>
              <option value="ebook">E-book</option>
              <option value="audiobook">Audiobook</option>
            </UiSelect>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Current Page
            </label>
            <UiInput v-model="formCurrentPage" type="number" min="0" placeholder="0" />
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Total Pages
            </label>
            <UiInput v-model="formTotalPages" type="number" min="1" placeholder="e.g. 288" />
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Started Date
            </label>
            <UiInput v-model="formStartedAt" type="date" />
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Finished Date
            </label>
            <UiInput v-model="formFinishedAt" type="date" />
          </div>
        </div>

        <!-- Rating Picker -->
        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Rating (optional)
          </label>
          <div class="flex items-center gap-1.5">
            <button
              v-for="star in 5"
              :key="star"
              type="button"
              class="rounded-md p-1 transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
              :aria-label="`Rate ${star} stars`"
              @click="formRating = formRating === star ? 0 : star"
            >
              <Star
                :class="[
                  'h-5 w-5 transition-colors',
                  star <= formRating
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-[var(--text-muted)]/40',
                ]"
              />
            </button>
            <span v-if="formRating > 0" class="ml-1 text-xs text-[var(--text-muted)]">
              {{ formRating }} / 5
            </span>
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Key Takeaways / Favourite Quotes (optional)
          </label>
          <UiTextarea
            v-model="formNotes"
            :rows="3"
            placeholder="What stayed with you from this book?"
          />
        </div>
      </form>

      <template #footer>
        <UiButton variant="ghost" @click="dialogOpen = false">Cancel</UiButton>
        <UiButton type="submit" form="book-form">
          {{ editingId ? 'Save Changes' : 'Add Book' }}
        </UiButton>
      </template>
    </UiDialog>
  </div>
</template>
