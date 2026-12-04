<template>
  <div class="header-container">
    <div class="header-left">
      <h1 class="page-title">{{ pageTitle }}</h1>
    </div>
    
    <div class="header-right">
      <div class="currency-selector">
        <select :value="settingsStore.settings.base_currency || 'USD'" @change="changeCurrency" aria-label="Base currency">
          <option v-for="c of currencies" :key="c" :value="c">{{ c }}</option>
        </select>
      </div>
      <button class="icon-btn notification-btn" :aria-label="t('nav.notifications')" @click="router.push('/notifications')">
        <Bell :size="20" aria-hidden="true" />
        <span v-if="unreadCount > 0" class="notification-badge">
          {{ unreadCount > 9 ? '9+' : unreadCount }}
        </span>
      </button>
      

      
      <div class="more-menu-container">
        <button @click="toggleMoreMenu" class="icon-btn" aria-label="More options">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="1"></circle>
            <circle cx="19" cy="12" r="1"></circle>
            <circle cx="5" cy="12" r="1"></circle>
          </svg>
        </button>
        
        <div v-if="showMoreMenu" class="more-dropdown">
          <div class="dropdown-section">
            <button @click="navigateTo('Settings')" class="dropdown-item">
              <span>{{ t('nav.settings') }}</span>
            </button>
            <button @click="navigateTo('About')" class="dropdown-item">
              <span>{{ t('nav.about') }}</span>
            </button>
          </div>
          <div class="dropdown-section theme-toggle-section">
            <ThemeToggle />
          </div>
          <div class="dropdown-divider" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import { useI18n } from '@/locales'
import { notificationRepository, currencyRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { Bell } from '@lucide/vue'
import ThemeToggle from '@/components/shared/ThemeToggle.vue'

const route = useRoute()
const router = useRouter()
const settingsStore = useSettingsStore()
const { t } = useI18n()

const showMoreMenu = ref(false)
const notifRepo = useRepositoryProxy(notificationRepository, 'notification')
const currencyRepo = useRepositoryProxy(currencyRepository, 'currency')
const currencies = ref<string[]>([])
const unreadCount = ref(0)

const fetchCurrencies = async () => {
  currencies.value = (await currencyRepo.findPicked()).map((c) => c.code)
}

onMounted(async () => {
  await fetchCurrencies()
  const rows = await notifRepo.findAll()
  unreadCount.value = rows.filter((n) => !n.deleted_at && !n.read_at).length
})

const PAGE_TITLES: Record<string, string> = {
  Dashboard: 'nav.dashboard',
  Transactions: 'nav.transactions',
  ScanReceipt: 'nav.scanReceipt',
  TransactionEdit: 'transactions.editTransaction',
  Budgets: 'nav.budgets',
  Accounts: 'nav.accounts',
  AccountNew: 'accounts.formTitleCreate',
  AccountShow: 'accounts.accountDetails',
  Categories: 'nav.categories',
  SubCategories: 'nav.subCategories',
  Scheduled: 'nav.scheduled',
  Reports: 'nav.reports',
  Settings: 'nav.settings',
  About: 'nav.about',
  Labels: 'nav.labels',
  Calendar: 'nav.calendar',
  Storage: 'nav.storage',
  AnalyticsBalance: 'balanceAnalytics.title',
  AnalyticsOutlook: 'outlook.title',
  AnalyticsCashflow: 'analytics.cashflow.title',
  AnalyticsSpending: 'analytics.spending.title',
  Goals: 'nav.goals',
  NotFound: 'notFound.title',
}

const pageTitle = computed(() => {
  const name = route.name as string
  if (!name) return t('nav.dashboard')
  return t(PAGE_TITLES[name] ?? '') || name
})

const changeCurrency = async (e: Event) => {
  const val = (e.target as HTMLSelectElement).value
  await settingsStore.updateSettings({ base_currency: val })
}

const toggleMoreMenu = () => {
  showMoreMenu.value = !showMoreMenu.value
}

const navigateTo = (name: string) => {
  router.push({ name })
  showMoreMenu.value = false
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as HTMLElement
  if (!target.closest('.more-menu-container')) {
    showMoreMenu.value = false
  }
}

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
})

defineEmits(['toggle-sidebar'])
</script>

<style scoped>
@reference "tailwindcss";
.header-container {
  @apply flex items-center justify-between px-4 h-[64px];
}
.header-left {
  @apply flex items-center gap-3;
}
.menu-btn {
  @apply flex items-center justify-center p-2 rounded border-0 bg-transparent cursor-pointer transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] text-[var(--text-secondary)];
}

.page-title {
  @apply text-xl font-bold m-0 text-[var(--text-primary)];
}
.header-right {
  @apply flex items-center gap-3;
}
.currency-selector select {
  @apply px-3 py-1.5 rounded text-sm font-medium cursor-pointer border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)];
}
.notification-btn {
  position: relative;
}
.icon-btn {
  @apply flex items-center justify-center w-10 h-10 rounded-full border-0 bg-transparent cursor-pointer transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] text-[var(--text-secondary)];
}

.notification-badge {
  @apply absolute top-[2px] right-[2px] min-h-[14px] min-w-[14px] rounded-full border-0 px-[4px] text-[10px] font-medium leading-[14px] bg-[var(--error)] text-[var(--text-inverse)];
}
.more-menu-container {
  position: relative;
}
.more-dropdown {
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  width: 14rem;
  z-index: 300;
  @apply rounded-lg py-2 bg-[var(--bg-card)] border border-[var(--border-primary)] shadow-[var(--shadow-lg)];
}
.dropdown-section {
  @apply px-0 py-1;
}
.dropdown-item {
  @apply flex items-center gap-3 w-full px-4 py-2.5 text-left bg-transparent border-0 text-sm font-medium cursor-pointer transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] text-[var(--text-secondary)];
}

.dropdown-item.danger {
  @apply text-[var(--error)];
}
.dropdown-divider {
  height: 1px;
  @apply my-1 bg-[var(--border-primary)];
}

.theme-toggle-section {
  @apply mx-3 mb-2 mt-1;
}
</style>