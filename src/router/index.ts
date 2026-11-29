import { createRouter, createWebHistory } from 'vue-router'
import { titleMiddleware } from './middleware/title'
import DashboardView from '@/views/misc/DashboardView.vue'
import NotFoundView from '@/views/404.vue'
import NotificationsView from '@/views/notifications/NotificationsView.vue'
import TransactionsView from '@/views/transactions/TransactionsView.vue'
import ScanReceiptView from '@/views/transactions/ScanReceiptView.vue'
import TransactionEditView from '@/views/transactions/TransactionEditView.vue'
import BudgetsView from '@/views/budgets/BudgetsView.vue'
import AccountsView from '@/views/accounts/AccountsView.vue'
import AccountNewView from '@/views/accounts/AccountNewView.vue'
import AccountShowView from '@/views/accounts/AccountShowView.vue'
import CategoriesView from '@/views/categories/CategoriesView.vue'
import SubCategoriesView from '@/views/categories/SubCategoriesView.vue'
import ScheduledView from '@/views/scheduled/ScheduledView.vue'
import ReportsView from '@/views/reports/ReportsView.vue'
import SettingsView from '@/views/settings/SettingsView.vue'
import AboutView from '@/views/misc/AboutView.vue'
import LabelsView from '@/views/labels/LabelsView.vue'
import CalendarView from '@/views/misc/CalendarView.vue'
import StorageView from '@/views/misc/StorageView.vue'
import AnalyticsBalance from '@/views/analytics/AnalyticsBalance.vue'
import AnalyticsOutlook from '@/views/analytics/AnalyticsOutlook.vue'
import AnalyticsCashflow from '@/views/analytics/AnalyticsCashflow.vue'
import AnalyticsSpending from '@/views/analytics/AnalyticsSpending.vue'
import GoalsView from '@/views/goals/GoalsView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'Dashboard',
      component: DashboardView,
      meta: { title: 'dashboard.title' }
    },
    {
      path: '/dashboard',
      redirect: '/'
    },
    {
      path: '/notifications',
      name: 'Notifications',
      component: NotificationsView,
      meta: { title: 'notifications.title' }
    },
    {
      path: '/transactions',
      name: 'Transactions',
      component: TransactionsView,
      meta: { title: 'transactions.title' }
    },
    {
      path: '/transactions/scan',
      name: 'ScanReceipt',
      component: ScanReceiptView,
      meta: { title: 'nav.scanReceipt' }
    },
    {
      path: '/transactions/:id/edit',
      name: 'TransactionEdit',
      component: TransactionEditView,
      meta: { title: 'transactions.editTransaction' }
    },
    {
      path: '/budgets',
      name: 'Budgets',
      component: BudgetsView,
      meta: { title: 'budgets.title' }
    },
    {
      path: '/accounts',
      name: 'Accounts',
      component: AccountsView,
      meta: { title: 'accounts.title' }
    },
    {
      path: '/accounts/new',
      name: 'AccountNew',
      component: AccountNewView,
      meta: { title: 'accounts.formTitleCreate' }
    },
    {
      path: '/accounts/details/:id',
      name: 'AccountShow',
      component: AccountShowView,
      meta: { title: 'accounts.accountDetails' }
    },
    {
      path: '/categories',
      name: 'Categories',
      component: CategoriesView,
      meta: { title: 'categories.title' }
    },
    {
      path: '/categories/sub/:parentName',
      name: 'SubCategories',
      component: SubCategoriesView,
      meta: { title: 'nav.subCategories' }
    },
    {
      path: '/scheduled',
      name: 'Scheduled',
      component: ScheduledView,
      meta: { title: 'scheduled.title' }
    },
    {
      path: '/reports',
      name: 'Reports',
      component: ReportsView,
      meta: { title: 'reports.title' }
    },
    {
      path: '/settings',
      name: 'Settings',
      component: SettingsView,
      meta: { title: 'settings.title' }
    },
    {
      path: '/about',
      name: 'About',
      component: AboutView,
      meta: { title: 'about.title' }
    },
    {
      path: '/labels',
      name: 'Labels',
      component: LabelsView,
      meta: { title: 'labels.title' }
    },
    {
      path: '/calendar',
      name: 'Calendar',
      component: CalendarView,
      meta: { title: 'nav.calendar' }
    },
    {
      path: '/storage',
      name: 'Storage',
      component: StorageView,
      meta: { title: 'nav.storage' }
    },
    {
      path: '/analytics/balance',
      name: 'AnalyticsBalance',
      component: AnalyticsBalance,
      meta: { title: 'balanceAnalytics.title' }
    },
    {
      path: '/analytics/outlook',
      name: 'AnalyticsOutlook',
      component: AnalyticsOutlook,
      meta: { title: 'outlook.title' }
    },
    {
      path: '/analytics/cashflow',
      name: 'AnalyticsCashflow',
      component: AnalyticsCashflow,
      meta: { title: 'analytics.cashflow.title' }
    },
    {
      path: '/analytics/spending',
      name: 'AnalyticsSpending',
      component: AnalyticsSpending,
      meta: { title: 'analytics.spending.title' }
    },
    {
      path: '/goals',
      name: 'Goals',
      component: GoalsView,
      meta: { title: 'goals.title' }
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'NotFound',
      component: NotFoundView,
      meta: { title: 'notFound.title' }
    }
  ]
})

router.beforeEach((to) => {
  titleMiddleware(to)
})

export default router