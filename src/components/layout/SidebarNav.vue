<template>
  <nav class="sidebar-nav" :class="{ 'sidebar-nav--collapsed': collapsed }">
    <!-- ===== SECTION ICON-ONLY (collapsed) ===== -->
    <section class="nav-section nav-section--icons" v-if="collapsed">
      <ul class="nav-list">
        <template v-for="(section, sIdx) in navSections" :key="sIdx">
          <template v-for="(item, iIdx) in section" :key="`s${sIdx}i${iIdx}`">
            <li v-if="!item.sub" :key="`s${sIdx}i${iIdx}item`">
              <router-link
                :to="item.path"
                :class="['nav-link', { active: isActive(item.path) }]"
                :title="item.label"
                :aria-label="item.label"
                @click="closeMobileSidebar"
              >
                <component :is="item.icon" class="nav-icon" :style="{ color: item.color }" />
              </router-link>
            </li>
            <li v-else :key="`s${sIdx}i${iIdx}group`">
              <button
                @click="toggleGroup"
                :class="['nav-link nav-group-toggle', { active: isGroupOpen }]"
                :title="item.label"
                :aria-label="item.label"
                :aria-expanded="isGroupOpen"
              >
                <component :is="item.icon" class="nav-icon nav-icon-analytics" :style="{ color: item.color }" />
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  :class="['nav-expand-icon', { 'rotate-180': isGroupOpen }]"
                >
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>

              <div
                class="expandable-wrapper"
                :class="{ 'expandable-wrapper--open': isGroupOpen }"
              >
                <ul class="sub-nav-list sub-nav-list--icons">
                  <li v-for="sub in item.sub" :key="sub.path">
                    <router-link
                      :to="sub.path"
                      :class="['sub-nav-link', { active: route.path === sub.path }]"
                      :title="sub.label"
                      :aria-label="sub.label"
                      @click="closeMobileSidebar"
                    >
                      <component :is="sub.icon" class="sub-nav-icon" :style="{ color: sub.color }" />
                    </router-link>
                  </li>
                </ul>
              </div>
            </li>
          </template>
          <li v-if="sIdx < navSections.length - 1" class="nav-divider" aria-hidden="true" :key="`s${sIdx}div`" />
        </template>
      </ul>
    </section>

    <!-- ===== SECTION WIDE / LEBAR (!collapsed) ===== -->
    <section class="nav-section nav-section--wide" v-if="!collapsed">
      <ul class="nav-list">
        <template v-for="(section, sIdx) in navSections" :key="sIdx">
          <template v-for="(item, iIdx) in section" :key="`s${sIdx}i${iIdx}`">
            <li v-if="!item.sub" :key="`s${sIdx}i${iIdx}item`">
              <router-link
                :to="item.path"
                :class="['nav-link', { active: isActive(item.path) }]"
                @click="closeMobileSidebar"
              >
                <component :is="item.icon" class="nav-icon" :style="{ color: item.color }" />
                <span>{{ item.label }}</span>
              </router-link>
            </li>
            <li v-else :key="`s${sIdx}i${iIdx}group`">
              <button
                @click="toggleGroup"
                :class="['nav-link nav-group-toggle', { active: isGroupOpen }]"
                :aria-expanded="isGroupOpen"
              >
                <component :is="item.icon" class="nav-icon nav-icon-analytics" :style="{ color: item.color }" />
                <span class="nav-label">{{ item.label }}</span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  :class="['nav-expand-icon', { 'rotate-180': isGroupOpen }]"
                >
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>

              <div
                class="expandable-wrapper"
                :class="{ 'expandable-wrapper--open': isGroupOpen }"
              >
                <ul class="sub-nav-list">
                  <li v-for="sub in item.sub" :key="sub.path">
                    <router-link
                      :to="sub.path"
                      :class="['sub-nav-link', { active: route.path === sub.path }]"
                      @click="closeMobileSidebar"
                    >
                      <component :is="sub.icon" class="sub-nav-icon" :style="{ color: sub.color }" />
                      <span>{{ sub.label }}</span>
                    </router-link>
                  </li>
                </ul>
              </div>
            </li>
          </template>
          <li v-if="sIdx < navSections.length - 1" class="nav-divider" aria-hidden="true" :key="`s${sIdx}div`" />
        </template>
      </ul>
    </section>

    <div class="nav-divider" />
  </nav>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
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
import { Settings, Wallet, Binoculars, TrendingUpDown, TrendingDown, Archive } from '@lucide/vue'

const props = defineProps<{ collapsed?: boolean }>()

const uiStore = useUIStore()
const { t } = useI18n()
const route = useRoute()
const isMobile = computed(() => window.innerWidth < 768)
const isDev = import.meta.env.VITE_DEV === 'true'

const navSections: any[][] = [
  [
    { path: '/', label: t('nav.dashboard'), icon: DashboardIcon, color: '#3b82f6' },
    { path: '/accounts', label: t('nav.accounts'), icon: AccountsIcon, color: '#06b6d4' },
    { path: '/transactions', label: t('nav.transactions'), icon: TransactionsIcon, color: '#10b981' },
    {
      path: '/analytics/balance',
      label: t('nav.analytics'),
      icon: AnalyticsIcon,
      color: '#6366f1',
      sub: [
        { path: '/analytics/balance', label: t('nav.analyticsBalance'), icon: Wallet, color: '#6366f1' },
        { path: '/analytics/outlook', label: t('nav.analyticsOutlook'), icon: Binoculars, color: '#8b5cf6' },
        { path: '/analytics/cashflow', label: t('nav.analyticsCashflow'), icon: TrendingUpDown, color: '#ec4899' },
        { path: '/analytics/spending', label: t('nav.analyticsSpending'), icon: TrendingDown, color: '#f43f5e' }
      ]
    }
  ],
  [
    { path: '/calendar', label: t('nav.calendar'), icon: CalendarIcon, color: '#f59e0b' },
    { path: '/budgets', label: t('nav.budgets'), icon: BudgetIcon, color: '#14b8a6' },
    { path: '/goals', label: t('nav.goals'), icon: GoalsIcon, color: '#eab308' }
  ],
  [
    { path: '/scheduled', label: t('nav.scheduled'), icon: ScheduledIcon, color: '#0ea5e9' },
    { path: '/reports', label: t('nav.reports'), icon: ReportsIcon, color: '#a855f7' }
  ],
  [
    { path: '/categories', label: t('nav.categories'), icon: CategoriesIcon, color: '#84cc16' },
    { path: '/labels', label: t('nav.labels'), icon: LabelsIcon, color: '#6366f1' }
  ],
  ...(isDev ? [[{ path: '/storage', label: t('nav.storage'), icon: Archive, color: '#84cc16' }]] : []),
  [
    { path: '/settings', label: t('nav.settings'), icon: Settings, color: '#6366f1' }
  ]
]

const isActive = (path: string) => route.path.startsWith(path)

const closeMobileSidebar = () => {
  if (isMobile.value) uiStore.sidebarOpen = false
}

const isGroupOpen = ref(false)

const toggleGroup = () => {
  isGroupOpen.value = !isGroupOpen.value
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
  transition: max-height 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  max-height: 0;
  @apply mx-[0.5rem];
}

.expandable-wrapper--open {
  max-height: 500px;
}

.sub-nav-list {
  list-style: none;
  padding: 0.25rem 0 0.25rem 2rem;
  margin: 0;
  @apply flex flex-col gap-0.5;
}

.sub-nav-list--icons {
  @apply pl-0;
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

.sidebar-nav--collapsed .nav-group-toggle {
  @apply justify-center;
}

.nav-section {
  @apply w-full;
}

.nav-section--icons {
  @apply w-full;
}

.nav-section--wide {
  @apply w-full;
}
</style>
