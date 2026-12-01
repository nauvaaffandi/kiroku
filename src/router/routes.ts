import { t } from '@/locales'

export const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('@/views/dashboard/DashboardView.vue'),
    meta: { title: t('dashboard.title') }
  },
  {
    path: '/notifications',
    name: 'Notifications',
    component: () => import('@/views/notifications/NotificationsView.vue'),
    meta: { title: t('notifications.title') }
  },
  {
    path: '/transactions',
    name: 'Transactions',
    component: () => import('@/views/transactions/TransactionsView.vue'),
    meta: { title: t('transactions.title') }
  },
  {
    path: '/transactions/scan',
    name: 'ScanReceipt',
    component: () => import('@/views/transactions/ScanReceiptView.vue'),
    meta: { title: t('nav.scanReceipt') }
  },
  {
    path: '/transactions/:id/edit',
    name: 'TransactionEdit',
    component: () => import('@/views/transactions/TransactionEditView.vue'),
    meta: { title: t('transactions.editTransaction') }
  },
  {
    path: '/budgets',
    name: 'Budgets',
    component: () => import('@/views/budgets/BudgetsView.vue'),
    meta: { title: t('budgets.title') }
  },
  {
    path: '/accounts',
    name: 'Accounts',
    component: () => import('@/views/accounts/AccountsView.vue'),
    meta: { title: t('accounts.title') }
  },
  {
    path: '/accounts/new',
    name: 'AccountNew',
    component: () => import('@/views/accounts/AccountNewView.vue'),
    meta: { title: t('accounts.formTitleCreate') }
  },
  {
    path: '/accounts/details/:id',
    name: 'AccountShow',
    component: () => import('@/views/accounts/AccountShowView.vue'),
    meta: { title: t('accounts.accountDetails') }
  },
  {
    path: '/categories',
    name: 'Categories',
    component: () => import('@/views/categories/CategoriesView.vue'),
    meta: { title: t('categories.title') }
  },
  {
    path: '/categories/sub/:parentName',
    name: 'SubCategories',
    component: () => import('@/views/categories/SubCategoriesView.vue'),
    meta: { title: t('nav.subCategories') }
  },
  {
    path: '/scheduled',
    name: 'Scheduled',
    component: () => import('@/views/scheduled/ScheduledView.vue'),
    meta: { title: t('scheduled.title') }
  },
  {
    path: '/reports',
    name: 'Reports',
    component: () => import('@/views/reports/ReportsView.vue'),
    meta: { title: t('reports.title') }
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/views/settings/SettingsView.vue'),
    meta: { title: t('settings.title') }
  },
  {
    path: '/about',
    name: 'About',
    component: () => import('@/views/about/AboutView.vue'),
    meta: { title: t('about.title') }
  },
  {
    path: '/labels',
    name: 'Labels',
    component: () => import('@/views/labels/LabelsView.vue'),
    meta: { title: t('labels.title') }
  },
  {
    path: '/calendar',
    name: 'Calendar',
    component: () => import('@/views/calendar/CalendarView.vue'),
    meta: { title: t('nav.calendar') }
  },
  {
    path: '/storage',
    name: 'Storage',
    component: () => import('@/views/storage/StorageView.vue'),
    meta: { title: t('nav.storage') }
  },
  {
    path: '/analytics/balance',
    name: 'AnalyticsBalance',
    component: () => import('@/views/analytics/AnalyticsBalance.vue'),
    meta: { title: t('balanceAnalytics.title') }
  },
  {
    path: '/analytics/outlook',
    name: 'AnalyticsOutlook',
    component: () => import('@/views/analytics/AnalyticsOutlook.vue'),
    meta: { title: t('outlook.title') }
  },
  {
    path: '/analytics/cashflow',
    name: 'AnalyticsCashflow',
    component: () => import('@/views/analytics/AnalyticsCashflow.vue'),
    meta: { title: t('analytics.cashflow.title') }
  },
  {
    path: '/analytics/spending',
    name: 'AnalyticsSpending',
    component: () => import('@/views/analytics/AnalyticsSpending.vue'),
    meta: { title: t('analytics.spending.title') }
  },
  {
    path: '/goals',
    name: 'Goals',
    component: () => import('@/views/goals/GoalsView.vue'),
    meta: { title: t('goals.title') }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/404.vue'),
    meta: { title: t('notFound.title') }
  }
]
