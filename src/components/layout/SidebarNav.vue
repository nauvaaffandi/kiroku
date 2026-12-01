<template>
  <nav class="sidebar-nav" :class="{ 'sidebar-nav--collapsed': collapsed }">
    <ul class="nav-list">
      <li v-for="item in mainNavItems" :key="item.path">
        <router-link
          :to="item.path"
          :class="['nav-link', { active: isActive(item.path) }]"
          :title="collapsed ? item.label : undefined"
          :aria-label="collapsed ? item.label : undefined"
          @click="closeMobileSidebar"
        >
          <component :is="item.icon" class="nav-icon" :style="{ color: item.color }" />
          <span v-if="!collapsed">{{ item.label }}</span>
        </router-link>
      </li>

      <li class="nav-group">
        <button
          @click="toggleAnalytics"
          :class="['nav-link nav-group-toggle', { active: isAnalyticsActive && !isAnalyticsOpen }]"
          :title="collapsed ? t('nav.analytics') : undefined"
          :aria-label="collapsed ? t('nav.analytics') : undefined"
          :aria-expanded="isAnalyticsOpen"
        >
          <AnalyticsIcon class="nav-icon nav-icon-analytics" />
          <span class="nav-label" v-if="!collapsed">{{ t('nav.analytics') }}</span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            :class="['nav-expand-icon', { 'rotate-180': isAnalyticsOpen }]"
          >
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </button>

        <div class="expandable-wrapper" :style="{ height: isAnalyticsOpen ? analyticsHeight + 'px' : '0px' }">
          <ul class="sub-nav-list" ref="subNavRef">
            <li v-for="sub in analyticsItems" :key="sub.path">
                <router-link
                  :to="sub.path"
                  :class="['sub-nav-link', { active: route.path === sub.path }]"
                  :title="collapsed ? sub.label : undefined"
                  :aria-label="collapsed ? sub.label : undefined"
                  @click="closeMobileSidebar"
                >
                  <component :is="(sub as any).icon" class="sub-nav-icon" v-if="(sub as any).icon" :style="{ color: sub.color }" />
                  <span v-if="!collapsed">{{ sub.label }}</span>
              </router-link>
            </li>
          </ul>
        </div>
      </li>
      <li class="nav-divider" aria-hidden="true" />

      <li v-for="item in goalsItems" :key="item.path">
        <router-link
          :to="item.path"
          :class="['nav-link', { active: isActive(item.path) }]"
          :title="collapsed ? item.label : undefined"
          :aria-label="collapsed ? item.label : undefined"
          @click="closeMobileSidebar"
        >
          <component :is="item.icon" class="nav-icon" :style="{ color: item.color }" />
          <span v-if="!collapsed">{{ item.label }}</span>
        </router-link>
      </li>
      <li class="nav-divider" aria-hidden="true" />

      <li v-for="item in section3NavItems" :key="item.path">
        <router-link
          :to="item.path"
          :class="['nav-link', { active: isActive(item.path) }]"
          :title="collapsed ? item.label : undefined"
          :aria-label="collapsed ? item.label : undefined"
          @click="closeMobileSidebar"
        >
          <component :is="item.icon" class="nav-icon" :style="{ color: item.color }" />
          <span v-if="!collapsed">{{ item.label }}</span>
        </router-link>
      </li>
      <li class="nav-divider" aria-hidden="true" />

      <li v-for="item in section4NavItems" :key="item.path">
        <router-link
          :to="item.path"
          :class="['nav-link', { active: isActive(item.path) }]"
          :title="collapsed ? item.label : undefined"
          :aria-label="collapsed ? item.label : undefined"
          @click="closeMobileSidebar"
        >
          <component :is="item.icon" class="nav-icon" :style="{ color: item.color }" />
          <span v-if="!collapsed">{{ item.label }}</span>
        </router-link>
      </li>

      <li v-if="isDev" class="nav-item" :key="'storage'">
        <router-link
          to="/storage"
          :class="['nav-link', { active: isActive('/storage') }]"
          :title="collapsed ? t('nav.storage') : undefined"
          :aria-label="collapsed ? t('nav.storage') : undefined"
          @click="closeMobileSidebar"
        >
          <Archive class="nav-icon" color="#84cc16" />
          <span v-if="!collapsed">{{ t('nav.storage') }}</span>
        </router-link>
      </li>
      <li class="nav-divider" aria-hidden="true" />

      <li class="nav-group">
        <router-link
          to="/settings"
          :class="['nav-link', { active: isActive('/settings') }]"
          :title="collapsed ? t('nav.settings') : undefined"
          :aria-label="collapsed ? t('nav.settings') : undefined"
          @click="closeMobileSidebar"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="nav-icon nav-icon-settings">
            <circle cx="12" cy="12" r="3"></circle>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06-.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
          </svg>
          <span v-if="!collapsed">{{ t('nav.settings') }}</span>
        </router-link>
        <ThemeToggle />
      </li>
    </ul>

    <div class="nav-divider" />

  </nav>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useUIStore } from '@/stores/ui'
import { useI18n } from '@/locales'
import AnalyticsIcon from '@/components/icons/AnalyticsIcon.vue'
import DashboardIcon from '@/components/icons/DashboardIcon.vue'
import TransactionsIcon from '@/components/icons/TransactionsIcon.vue'
import CalendarIcon from '@/components/icons/CalendarIcon.vue'
import AccountsIcon from '@/components/icons/AccountsIcon.vue'
import CategoriesIcon from '@/components/icons/CategoriesIcon.vue'
import LabelsIcon from '@/components/icons/LabelsIcon.vue'
import ScheduledIcon from '@/components/icons/ScheduledIcon.vue'
import ReportsIcon from '@/components/icons/ReportsIcon.vue'
import BudgetIcon from '@/components/icons/BudgetIcon.vue'
import GoalsIcon from '@/components/icons/GoalsIcon.vue'
import { Wallet, Binoculars, TrendingUpDown, TrendingDown, Archive } from '@lucide/vue'
import ThemeToggle from '@/components/shared/ThemeToggle.vue'

const props = defineProps<{ collapsed?: boolean }>()

const uiStore = useUIStore()
const { t } = useI18n()
const route = useRoute()
const isMobile = computed(() => window.innerWidth < 768)

const mainNavItems = [
  { path: '/', label: t('nav.dashboard'), icon: DashboardIcon, color: '#3b82f6' },
  { path: '/accounts', label: t('nav.accounts'), icon: AccountsIcon, color: '#06b6d4' },
  { path: '/transactions', label: t('nav.transactions'), icon: TransactionsIcon, color: '#10b981' }
]

const analyticsItems = [
  { path: '/analytics/balance', label: t('nav.analyticsBalance'), icon: Wallet, color: '#6366f1' },
  { path: '/analytics/outlook', label: t('nav.analyticsOutlook'), icon: Binoculars, color: '#8b5cf6' },
  { path: '/analytics/cashflow', label: t('nav.analyticsCashflow'), icon: TrendingUpDown, color: '#ec4899' },
  { path: '/analytics/spending', label: t('nav.analyticsSpending'), icon: TrendingDown, color: '#f43f5e' }
]

const goalsItems = [
  { path: '/calendar', label: t('nav.calendar'), icon: CalendarIcon, color: '#f59e0b' },
  { path: '/budgets', label: t('nav.budgets'), icon: BudgetIcon, color: '#14b8a6' },
  { path: '/goals', label: t('nav.goals'), icon: GoalsIcon, color: '#eab308' }
]

const section3NavItems = [
  { path: '/scheduled', label: t('nav.scheduled'), icon: ScheduledIcon, color: '#0ea5e9' },
  { path: '/reports', label: t('nav.reports'), icon: ReportsIcon, color: '#a855f7' }
]

const section4NavItems = [
  { path: '/categories', label: t('nav.categories'), icon: CategoriesIcon, color: '#84cc16' },
  { path: '/labels', label: t('nav.labels'), icon: LabelsIcon, color: '#6366f1' }
]

const isActive = (path: string) => route.path.startsWith(path)

const isDev = import.meta.env.VITE_DEV === 'true'

const closeMobileSidebar = () => {
  if (isMobile.value) uiStore.sidebarOpen = false
}

const subNavRef = ref<HTMLElement | null>(null)
const isAnalyticsOpen = ref(false)
const analyticsHeight = ref(0)
const isAnalyticsActive = computed(() => route.path.startsWith('/analytics'))

isAnalyticsOpen.value = isAnalyticsActive.value

const updateHeight = () => {
  if (subNavRef.value) {
    analyticsHeight.value = subNavRef.value.scrollHeight
  }
}

watch(isAnalyticsActive, (val) => {
  if (val) {
    isAnalyticsOpen.value = true
  }
})

watch(isAnalyticsOpen, () => {
  nextTick(() => {
    updateHeight()
  })
})

onMounted(() => {
  if (isAnalyticsActive.value) {
    isAnalyticsOpen.value = true
  }
  nextTick(() => {
    updateHeight()
  })
})

const toggleAnalytics = () => {
  isAnalyticsOpen.value = !isAnalyticsOpen.value
}
</script>

<style scoped>
@reference "tailwindcss";

.sidebar-nav {
  @apply flex-1 overflow-y-auto px-2 py-2;
}

.nav-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.nav-link {
  @apply flex items-center gap-3 px-4 py-3 rounded-sm no-underline mx-[0.125rem] my-[0.125rem] w-auto bg-transparent border-0 cursor-pointer text-left transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)];
  @apply text-zinc-700 dark:text-white font-medium font-semibold;
}

.nav-link.active {
  @apply bg-[var(--accent-light)] text-[var(--accent)];
  font-weight: 500;
}

.nav-group-toggle {
  @apply mx-[0.125rem] my-[0.125rem] w-full text-zinc-700 dark:text-white font-medium font-semibold;
}

.expandable-wrapper {
  overflow: hidden;
  transition: height 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  @apply mx-[0.5rem];
}

.sub-nav-list {
  list-style: none;
  padding: 0.25rem 0 0.25rem 2rem;
  margin: 0;
  @apply flex flex-col gap-0.5;
}

.sub-nav-link {
  @apply flex items-center gap-2 px-3 py-2 rounded-sm text-sm transition-colors no-underline hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] text-[var(--text-secondary)];
  @apply text-zinc-600 dark:text-zinc-300 font-medium;
}

.sub-nav-link.active {
  @apply bg-[var(--accent-light)] text-[var(--accent)];
  font-weight: 600;
}

.nav-icon {
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  color: currentColor;
}

.nav-icon-analytics {
  @apply text-[var(--accent)];
}

.nav-icon-settings {
  @apply text-[var(--text-secondary)];
}

.sub-nav-icon {
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  color: currentColor;
}

.nav-divider {
  height: 1px;
  @apply my-[1rem] mx-[0.5rem] bg-[var(--border-primary)];
}

.nav-label {
  @apply flex-1 text-left;
}

.nav-expand-icon {
  @apply transition-transform duration-200;
}

.sidebar-nav--collapsed .nav-link {
  @apply justify-center;
}
</style>
