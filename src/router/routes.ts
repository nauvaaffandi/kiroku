import { t } from '@/locales'

export const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('@/views/dashboard/DashboardView.vue'),
    meta: { title: t('dashboard.title'), navbarTitle: t('nav.dashboard') }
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
    meta: { title: t('transactions.title'), navbarTitle: t('nav.transactions') }
  },
  {
    path: '/transactions/scan',
    name: 'ScanReceipt',
    component: () => import('@/views/transactions/ScanTransactionView.vue'),
    meta: { title: t('nav.scanReceipt') }
  },
  {
    path: '/transactions/new',
    name: 'TransactionNew',
    component: () => import('@/views/transactions/NewTransactionView.vue'),
    meta: { title: t('transactions.createTransaction') }
  },
  {
    path: '/transactions/:id/edit',
    name: 'TransactionEdit',
    component: () => import('@/views/transactions/EditTransactionView.vue'),
    meta: { title: t('transactions.editTransaction') }
  },
  {
    path: '/budgets',
    name: 'Budgets',
    component: () => import('@/views/budgets/BudgetsView.vue'),
    meta: { title: t('budgets.title'), navbarTitle: t('nav.budgets') }
  },
  {
    path: '/accounts',
    name: 'Accounts',
    component: () => import('@/views/accounts/AccountsView.vue'),
    meta: { title: t('accounts.title'), navbarTitle: t('nav.accounts') }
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
    meta: { title: t('categories.title'), navbarTitle: t('nav.categories') }
  },
  {
    path: '/categories/sub/:parentName',
    name: 'SubCategories',
    component: () => import('@/views/categories/SubCategoriesView.vue'),
    meta: { title: t('nav.subCategories'), navbarTitle: t('nav.subCategories') }
  },
  {
    path: '/scheduled',
    name: 'Scheduled',
    component: () => import('@/views/scheduled/ScheduledView.vue'),
    meta: { title: t('scheduled.title'), navbarTitle: t('nav.scheduled') }
  },
  {
    path: '/scheduled/new',
    name: 'ScheduledNew',
    component: () => import('@/views/scheduled/NewScheduledView.vue'),
    meta: { title: t('scheduled.formTitleCreate') }
  },
  {
    path: '/scheduled/:id/edit',
    name: 'ScheduledEdit',
    component: () => import('@/views/scheduled/EditScheduledView.vue'),
    meta: { title: t('scheduled.formTitleEdit') }
  },
  {
    path: '/reports',
    name: 'Reports',
    component: () => import('@/views/reports/ReportsView.vue'),
    meta: { title: t('reports.title'), navbarTitle: t('nav.reports') }
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/views/settings/SettingsView.vue'),
    meta: { title: t('settings.title'), navbarTitle: t('nav.settings') }
  },
  {
    path: '/helps',
    name: 'HelpsIndex',
    component: () => import('@/views/helps/HelpIndexView.vue'),
    meta: { title: t('helps.indexTitle'), navbarTitle: t('nav.helps') }
  },
  {
    path: '/helps/:topic',
    name: 'HelpsTopic',
    component: () => import('@/views/helps/HelpTopicView.vue'),
    meta: { title: t('helps.title') }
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
    meta: { title: t('labels.title'), navbarTitle: t('nav.labels') }
  },
  {
    path: '/calendar',
    name: 'Calendar',
    component: () => import('@/views/calendar/CalendarView.vue'),
    meta: { title: t('nav.calendar'), navbarTitle: t('nav.calendar') }
  },
  {
    path: '/statistics',
    name: 'Statistics',
    component: () => import('@/views/statistics/layout.vue'),
    meta: { title: t('nav.statistics'), navbarTitle: t('nav.statistics') },
    children: [
      {
        path: 'balance',
        name: 'StatisticsBalance',
        component: () => import('@/views/statistics/balance/BalanceView.vue'),
        meta: { title: t('nav.statisticsBalance'), navbarTitle: t('nav.statisticsBalance') }
      },
      {
        path: 'outlook',
        name: 'StatisticsOutlook',
        component: () => import('@/views/statistics/outlook/OutlookView.vue'),
        meta: { title: t('nav.statisticsOutlook'), navbarTitle: t('nav.statisticsOutlook') }
      },
      {
        path: 'cashflow',
        name: 'StatisticsCashflow',
        component: () => import('@/views/statistics/cashflow/CashflowView.vue'),
        meta: { title: t('nav.statisticsCashflow'), navbarTitle: t('nav.statisticsCashflow') }
      },
      {
        path: 'spending',
        name: 'StatisticsSpending',
        component: () => import('@/views/statistics/spending/SpendingView.vue'),
        meta: { title: t('nav.statisticsSpending'), navbarTitle: t('nav.statisticsSpending') }
      }
    ]
  },
  {
    path: '/storage',
    name: 'Storage',
    component: () => import('@/views/storage/StorageView.vue'),
    meta: { title: t('nav.storage'), navbarTitle: t('nav.storage') }
  },
  {
    path: '/goals',
    name: 'Goals',
    component: () => import('@/views/goals/GoalsView.vue'),
    meta: { title: t('goals.title'), navbarTitle: t('nav.goals') }
  },
  {
    path: '/currencies',
    name: 'Currencies',
    component: () => import('@/views/currencies/CurrenciesView.vue'),
    meta: { title: t('nav.currencies'), navbarTitle: t('nav.currencies') }
  },
  {
    path: '/spending-decisions',
    name: 'SpendingDecisions',
    component: () => import('@/views/spending-decisions/SpendingDecisionView.vue'),
    meta: { title: t('spendingDecisions.title'), navbarTitle: t('nav.spendingDecisions') }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/404.vue'),
    meta: { title: t('notFound.title') }
  }
]
