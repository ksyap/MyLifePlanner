import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import { ensureCloudHydrated } from '@/services/storageCoordinator'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/modules/auth/LoginView.vue'),
      meta: { title: 'Sign In', public: true },
    },
    {
      path: '/',
      redirect: '/today',
    },
    {
      path: '/today',
      name: 'today',
      component: () => import('@/modules/today/TodayView.vue'),
      meta: { title: 'Today' },
    },
    {
      path: '/weekly',
      name: 'weekly',
      component: () => import('@/modules/weekly/WeeklyView.vue'),
      meta: { title: 'Weekly' },
    },
    {
      path: '/monthly',
      name: 'monthly',
      component: () => import('@/modules/monthly/MonthlyView.vue'),
      meta: { title: 'Monthly' },
    },
    {
      path: '/routines',
      name: 'routines',
      component: () => import('@/modules/routines/RoutinesView.vue'),
      meta: { title: 'Routines' },
    },
    {
      path: '/goals',
      name: 'goals',
      component: () => import('@/modules/goals/GoalsView.vue'),
      meta: { title: 'Goals & Milestones' },
    },
    {
      path: '/habits',
      name: 'habits',
      component: () => import('@/modules/habits/HabitsView.vue'),
      meta: { title: 'Habits' },
    },
    {
      path: '/actions',
      name: 'actions',
      component: () => import('@/modules/habits/ActionsView.vue'),
      meta: { title: 'Actions' },
    },
    {
      path: '/values',
      name: 'values',
      component: () => import('@/modules/values/ValuesView.vue'),
      meta: { title: 'Core Values' },
    },
    {
      path: '/journal',
      name: 'journal',
      component: () => import('@/modules/journal/JournalView.vue'),
      meta: { title: 'Journal & Reflection' },
    },
    {
      path: '/calendar',
      name: 'calendar',
      component: () => import('@/modules/calendar/CalendarView.vue'),
      meta: { title: 'Calendar' },
    },
    {
      path: '/finance',
      name: 'finance',
      component: () => import('@/modules/finance/FinanceView.vue'),
      meta: { title: 'Finance Tracker' },
    },
    {
      path: '/books',
      name: 'books',
      component: () => import('@/modules/books/BooksView.vue'),
      meta: { title: 'Books & Reading' },
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('@/modules/settings/SettingsView.vue'),
      meta: { title: 'Settings & Data' },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/today',
    },
  ],
})

router.beforeEach(async (to) => {
  const authStore = useAuthStore()
  if (!authStore.checked) {
    await authStore.checkStatus()
  }

  const isPublic = Boolean(to.meta.public)
  if (!isPublic && !authStore.authenticated) {
    return {
      path: '/login',
      query: to.fullPath && to.fullPath !== '/today' ? { redirect: to.fullPath } : undefined,
    }
  }

  if (to.path === '/login' && authStore.authenticated) {
    await ensureCloudHydrated()
    return { path: '/today' }
  }

  if (authStore.authenticated) {
    await ensureCloudHydrated()
  }
})

router.afterEach((to) => {
  const pageTitle = to.meta?.title as string | undefined
  document.title = pageTitle ? `${pageTitle} · My Life Planner` : 'My Life Planner'
})

export default router
