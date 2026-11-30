export const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('@/views/dashboard/DashboardView.vue'),
    meta: { title: 'dashboard.title' }
  },
  {
    path: '/notifications',
    name: 'Notifications',
    component: () => import('@/views/notifications/NotificationsView.vue'),
    meta: { title: 'notifications.title' }
  },
  {
    path: '/transactions',
    name: 'Transactions',
    component: () => import('@/views/transactions/TransactionsView.vue'),
    meta: { title: 'transactions.title' }
  },
  {
    path: '/transactions/scan',
    name: 'ScanReceipt',
    component: () => import('@/views/transactions/ScanReceiptView.vue'),
    meta: { title: 'nav.scanReceipt' }
  },
  {
    path: '/transactions/:id/edit',
    name: 'TransactionEdit',
    component: () => import('@/views/transactions/TransactionEditView.vue'),
    meta: { title: 'transactions.editTransaction' }
  },
  {
    path: '/budgets',
    name: 'Budgets',
    component: () => import('@/views/budgets/BudgetsView.vue'),
    meta: { title: 'budgets.title' }
  },
  {
    path: '/accounts',
    name: 'Accounts',
    component: () => import('@/views/accounts/AccountsView.vue'),
    meta: { title: 'accounts.title' }
  },
  {
    path: '/accounts/new',
    name: 'AccountNew',
    component: () => import('@/views/accounts/AccountNewView.vue'),
    meta: { title: 'accounts.formTitleCreate' }
  },
  {
    path: '/accounts/details/:id',
    name: 'AccountShow',
    component: () => import('@/views/accounts/AccountShowView.vue'),
    meta: { title: 'accounts.accountDetails' }
  },
  {
    path: '/categories',
    name: 'Categories',
    component: () => import('@/views/categories/CategoriesView.vue'),
    meta: { title: 'categories.title' }
  },
  {
    path: '/categories/sub/:parentName',
    name: 'SubCategories',
    component: () => import('@/views/categories/SubCategoriesView.vue'),
    meta: { title: 'nav.subCategories' }
  },
  {
    path: '/scheduled',
    name: 'Scheduled',
    component: () => import('@/views/scheduled/ScheduledView.vue'),
    meta: { title: 'scheduled.title' }
  },
  {
    path: '/reports',
    name: 'Reports',
    component: () => import('@/views/reports/ReportsView.vue'),
    meta: { title: 'reports.title' }
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/views/settings/SettingsView.vue'),
    meta: { title: 'settings.title' }
  },
  {
    path: '/about',
    name: 'About',
    component: () => import('@/views/about/AboutView.vue'),
    meta: { title: 'about.title' }
  },
  {
    path: '/labels',
    name: 'Labels',
    component: () => import('@/views/labels/LabelsView.vue'),
    meta: { title: 'labels.title' }
  },
  {
    path: '/calendar',
    name: 'Calendar',
    component: () => import('@/views/calendar/CalendarView.vue'),
    meta: { title: 'nav.calendar' }
  },
  {
    path: '/storage',
    name: 'Storage',
    component: () => import('@/views/storage/StorageView.vue'),
    meta: { title: 'nav.storage' }
  },
  {
    path: '/analytics/balance',
    name: 'AnalyticsBalance',
    component: () => import('@/views/analytics/AnalyticsBalance.vue'),
    meta: { title: 'balanceAnalytics.title' }
  },
  {
    path: '/analytics/outlook',
    name: 'AnalyticsOutlook',
    component: () => import('@/views/analytics/AnalyticsOutlook.vue'),
    meta: { title: 'outlook.title' }
  },
  {
    path: '/analytics/cashflow',
    name: 'AnalyticsCashflow',
    component: () => import('@/views/analytics/AnalyticsCashflow.vue'),
    meta: { title: 'analytics.cashflow.title' }
  },
  {
    path: '/analytics/spending',
    name: 'AnalyticsSpending',
    component: () => import('@/views/analytics/AnalyticsSpending.vue'),
    meta: { title: 'analytics.spending.title' }
  },
  {
    path: '/goals',
    name: 'Goals',
    component: () => import('@/views/goals/GoalsView.vue'),
    meta: { title: 'goals.title' }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/404.vue'),
    meta: { title: 'notFound.title' }
  }
]
