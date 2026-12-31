<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import {
  Sun,
  CalendarDays,
  CalendarRange,
  Clock,
  Target,
  Repeat,
  ListTodo,
  Compass,
  BookOpen,
  Library,
  Calendar,
  Wallet,
  Settings,
  Menu,
  X,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Cloud,
  CloudOff,
} from 'lucide-vue-next'
import { useAppStore } from '@/stores/appStore'
import { useAuthStore } from '@/stores/authStore'
import {
  cloudSyncError,
  cloudSyncState,
  flushCloudSave,
  resetCloudHydrationState,
} from '@/services/storageCoordinator'
import { formatFriendlyDate, formatShortDate } from '@/lib/dates'
import { cn } from '@/lib/utils'
import UiButton from '@/components/ui/UiButton.vue'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const authStore = useAuthStore()
const sidebarCollapsed = ref(false)
const mobileMenuOpen = ref(false)
const activeYear = computed(() => appStore.currentToday.slice(0, 4))

async function handleSignOut() {
  await flushCloudSave()
  await authStore.logout()
  resetCloudHydrationState()
  mobileMenuOpen.value = false
  await router.replace('/login')
}

interface NavItem {
  to: string
  label: string
  shortLabel: string
  icon: typeof Sun
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    title: 'Rhythm',
    items: [
      { to: '/today', label: 'Today', shortLabel: 'Today', icon: Sun },
      { to: '/weekly', label: 'Weekly', shortLabel: 'Weekly', icon: CalendarRange },
      { to: '/monthly', label: 'Monthly', shortLabel: 'Monthly', icon: CalendarDays },
    ],
  },
  {
    title: 'Direction',
    items: [
      { to: '/goals', label: 'Goals & Milestones', shortLabel: 'Goals', icon: Target },
      { to: '/habits', label: 'Habits', shortLabel: 'Habits', icon: Repeat },
      { to: '/routines', label: 'Routines', shortLabel: 'Routines', icon: Clock },
      { to: '/actions', label: 'Actions', shortLabel: 'Actions', icon: ListTodo },
      { to: '/values', label: 'Core Values', shortLabel: 'Values', icon: Compass },
    ],
  },
  {
    title: 'Life',
    items: [
      { to: '/journal', label: 'Journal & Reflection', shortLabel: 'Journal', icon: BookOpen },
      { to: '/books', label: 'Books & Reading', shortLabel: 'Books', icon: Library },
      { to: '/calendar', label: 'Calendar', shortLabel: 'Calendar', icon: Calendar },
      { to: '/finance', label: 'Finance Tracker', shortLabel: 'Finance', icon: Wallet },
    ],
  },
]

const allNavItems = computed(() => [
  ...navGroups.flatMap((g) => g.items),
  { to: '/settings', label: 'Settings & Data', shortLabel: 'Settings', icon: Settings },
])

const mobilePrimaryNav: NavItem[] = [
  { to: '/today', label: 'Today', shortLabel: 'Today', icon: Sun },
  { to: '/weekly', label: 'Weekly', shortLabel: 'Weekly', icon: CalendarRange },
  { to: '/goals', label: 'Goals & Milestones', shortLabel: 'Goals', icon: Target },
  { to: '/journal', label: 'Journal & Reflection', shortLabel: 'Journal', icon: BookOpen },
]

const mobileDrawerItems = computed(() => {
  const primaryPaths = new Set(mobilePrimaryNav.map((i) => i.to))
  return allNavItems.value.filter((i) => !primaryPaths.has(i.to))
})

const isDark = computed(() => {
  if (appStore.settings.theme === 'dark') return true
  if (appStore.settings.theme === 'light') return false
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
})

function toggleQuickTheme() {
  appStore.setTheme(isDark.value ? 'light' : 'dark')
}

function isActive(path: string) {
  return route.path === path
}
</script>

<template>
  <div class="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
    <!-- Desktop Collapsible Sidebar (MyPlanner design) -->
    <aside
      :class="
        cn(
          'no-print hidden lg:flex lg:flex-col lg:shrink-0 border-r border-sidebar-border bg-sidebar/95 transition-[width] duration-200 ease-out sticky top-0 h-screen',
          sidebarCollapsed ? 'w-[74px]' : 'w-[268px]'
        )
      "
    >
      <!-- Brand Header -->
      <div
        :class="
          cn(
            'flex items-center h-16 px-4 border-b border-sidebar-border/80',
            sidebarCollapsed ? 'justify-center' : 'justify-between'
          )
        "
      >
        <RouterLink
          to="/today"
          class="flex items-center gap-2.5 min-w-0 group focus-visible:outline-none"
        >
          <span
            class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground text-xs font-semibold tracking-tight tabular-nums shadow-xs"
          >
            {{ activeYear.slice(2) }}
          </span>
          <div v-if="!sidebarCollapsed" class="min-w-0 leading-tight">
            <p class="font-editorial text-base font-semibold tracking-tight text-foreground truncate">
              Life Planner
            </p>
            <p class="text-[11px] text-muted-foreground tracking-wide tabular-nums">
              MYT · {{ activeYear }}
            </p>
          </div>
        </RouterLink>

        <UiButton
          v-if="!sidebarCollapsed"
          variant="ghost"
          size="icon"
          aria-label="Collapse sidebar"
          class="text-muted-foreground hover:text-foreground"
          @click="sidebarCollapsed = true"
        >
          <PanelLeftClose class="size-4" />
        </UiButton>
      </div>

      <!-- Navigation Links -->
      <nav aria-label="Primary navigation" class="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div v-for="group in navGroups" :key="group.title" class="space-y-1">
          <p
            v-if="!sidebarCollapsed"
            class="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/80"
          >
            {{ group.title }}
          </p>
          <RouterLink
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            :title="sidebarCollapsed ? item.label : undefined"
            :class="
              cn(
                'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-150',
                sidebarCollapsed && 'justify-center px-0',
                isActive(item.to)
                  ? 'pebble-nav-active bg-card text-foreground shadow-[0_1px_2px_rgba(28,27,25,0.05)] border border-border/80'
                  : 'text-sidebar-foreground/80 hover:bg-accent/70 hover:text-foreground border border-transparent'
              )
            "
          >
            <component
              :is="item.icon"
              :class="
                cn(
                  'size-[18px] shrink-0 transition-colors',
                  isActive(item.to) ? 'text-primary' : 'text-muted-foreground'
                )
              "
            />
            <span v-if="!sidebarCollapsed" class="truncate">{{ item.label }}</span>
          </RouterLink>
        </div>
      </nav>

      <!-- Sidebar Footer -->
      <div class="p-3 border-t border-sidebar-border/80 space-y-2">
        <RouterLink
          to="/settings"
          :title="sidebarCollapsed ? 'Settings & Data' : undefined"
          :class="
            cn(
              'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
              sidebarCollapsed && 'justify-center px-0',
              isActive('/settings')
                ? 'pebble-nav-active bg-card text-foreground shadow-[0_1px_2px_rgba(28,27,25,0.05)] border border-border/80'
                : 'text-sidebar-foreground/80 hover:bg-accent/70 hover:text-foreground border border-transparent'
            )
          "
        >
          <Settings
            :class="
              cn(
                'size-[18px] shrink-0',
                isActive('/settings') ? 'text-primary' : 'text-muted-foreground'
              )
            "
          />
          <span v-if="!sidebarCollapsed" class="truncate">Settings & Data</span>
        </RouterLink>

        <div v-if="sidebarCollapsed" class="flex flex-col items-center gap-1 pt-1">
          <UiButton
            variant="ghost"
            size="icon"
            :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
            @click="toggleQuickTheme"
          >
            <Sun v-if="isDark" class="size-4" />
            <Moon v-else class="size-4" />
          </UiButton>
          <UiButton
            variant="ghost"
            size="icon"
            title="Sign out"
            aria-label="Sign out"
            @click="handleSignOut"
          >
            <LogOut class="size-4" />
          </UiButton>
          <UiButton
            variant="ghost"
            size="icon"
            aria-label="Expand sidebar"
            @click="sidebarCollapsed = false"
          >
            <PanelLeftOpen class="size-4" />
          </UiButton>
        </div>

        <div v-else class="space-y-1.5 pt-1">
          <!-- Cloud Sync Status -->
          <div
            class="flex items-center justify-between px-2 text-[11px] text-muted-foreground"
            :title="cloudSyncError || 'Cloud synced with Cloudflare D1'"
          >
            <span class="inline-flex items-center gap-1.5 min-w-0">
              <CloudOff
                v-if="cloudSyncState === 'error'"
                class="size-3.5 shrink-0 text-[var(--val-terracotta)]"
              />
              <Cloud v-else class="size-3.5 shrink-0 text-primary" />
              <span class="truncate">
                {{
                  cloudSyncState === 'saving'
                    ? 'Saving to cloud…'
                    : cloudSyncState === 'loading'
                      ? 'Syncing…'
                      : cloudSyncState === 'error'
                        ? 'Sync issue (local cache)'
                        : 'Cloud synced'
                }}
              </span>
            </span>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
              title="Sign out"
              @click="handleSignOut"
            >
              <LogOut class="size-3" />
              <span>Sign out</span>
            </button>
          </div>

          <div
            class="flex items-center justify-between px-2 text-xs text-muted-foreground"
          >
            <RouterLink
              to="/settings"
              class="inline-flex items-center gap-1.5 min-w-0 hover:text-foreground transition-colors"
              title="Switch Demo Date or Live Date in Settings"
            >
              <span class="size-2 rounded-full shrink-0 bg-primary" />
              <span class="text-[11px] truncate tabular-nums">
                {{ appStore.settings.dateMode === 'demo' ? 'Demo' : 'Live' }} ·
                {{ formatShortDate(appStore.currentToday) }}
              </span>
            </RouterLink>

            <UiButton
              variant="ghost"
              size="icon"
              :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
              @click="toggleQuickTheme"
            >
              <Sun v-if="isDark" class="size-3.5" />
              <Moon v-else class="size-3.5" />
            </UiButton>
          </div>
        </div>
      </div>
    </aside>

    <!-- Main Column -->
    <div class="flex-1 flex flex-col min-w-0">
      <!-- Compact Mobile-Only Top Header -->
      <header
        class="no-print lg:hidden sticky top-0 z-30 h-14 border-b border-border/75 bg-background/85 backdrop-blur-md px-4 flex items-center justify-between gap-3"
      >
        <RouterLink to="/today" class="flex items-center gap-2.5 min-w-0">
          <span
            class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground text-xs font-semibold tabular-nums"
          >
            27
          </span>
          <span class="font-editorial text-base font-semibold tracking-tight text-foreground truncate">
            Life Planner
          </span>
        </RouterLink>

        <UiButton
          variant="ghost"
          size="icon"
          :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
          @click="toggleQuickTheme"
        >
          <Sun v-if="isDark" class="size-4" />
          <Moon v-else class="size-4" />
        </UiButton>
      </header>

      <!-- Page Content -->
      <main
        class="print-full-width flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 pb-24 lg:pb-12"
      >
        <slot />
      </main>
    </div>

    <!-- Mobile Bottom Navigation Bar -->
    <nav
      aria-label="Mobile navigation"
      class="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur-md px-2 py-1.5"
    >
      <div class="grid grid-cols-5 gap-1 max-w-lg mx-auto">
        <RouterLink
          v-for="item in mobilePrimaryNav"
          :key="item.to"
          :to="item.to"
          :class="
            cn(
              'flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium transition-colors',
              isActive(item.to)
                ? 'text-primary bg-primary/10'
                : 'text-muted-foreground hover:text-foreground'
            )
          "
        >
          <component :is="item.icon" class="size-[18px]" />
          <span>{{ item.shortLabel }}</span>
        </RouterLink>

        <button
          type="button"
          :aria-expanded="mobileMenuOpen"
          aria-label="Open more modules"
          :class="
            cn(
              'flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium transition-colors cursor-pointer',
              mobileMenuOpen
                ? 'text-primary bg-primary/10'
                : 'text-muted-foreground hover:text-foreground'
            )
          "
          @click="mobileMenuOpen = !mobileMenuOpen"
        >
          <Menu class="size-[18px]" />
          <span>More</span>
        </button>
      </div>
    </nav>

    <!-- Mobile "More Modules" Slide-Up Sheet -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="mobileMenuOpen"
        class="no-print lg:hidden fixed inset-0 z-50 bg-foreground/25 backdrop-blur-[2px] flex items-end"
        @click.self="mobileMenuOpen = false"
      >
        <div
          class="w-full rounded-t-2xl border-t border-border bg-card p-5 pb-8 shadow-xl space-y-4"
        >
          <div class="flex items-center justify-between">
            <div>
              <p class="font-editorial text-lg font-semibold">More Modules</p>
              <p class="text-xs text-muted-foreground tabular-nums">
                {{ formatFriendlyDate(appStore.currentToday) }}
              </p>
            </div>
            <UiButton
              variant="ghost"
              size="icon"
              aria-label="Close navigation menu"
              @click="mobileMenuOpen = false"
            >
              <X class="size-4" />
            </UiButton>
          </div>

          <div class="h-px bg-border" />

          <div class="grid grid-cols-2 gap-2.5">
            <RouterLink
              v-for="item in mobileDrawerItems"
              :key="item.to"
              :to="item.to"
              :class="
                cn(
                  'flex items-center gap-3 rounded-xl border p-3 text-sm font-medium transition-colors',
                  isActive(item.to)
                    ? 'border-primary/40 bg-primary/10 text-foreground'
                    : 'border-border/80 bg-background/60 text-foreground/90 hover:bg-accent'
                )
              "
              @click="mobileMenuOpen = false"
            >
              <component :is="item.icon" class="size-4 text-primary shrink-0" />
              <span class="truncate">{{ item.label }}</span>
            </RouterLink>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>
