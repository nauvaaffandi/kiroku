<template>
  <div class="filter-section">
    <label class="filter-section-title">{{ t('statistics.filter.account') }}</label>

    <div class="account-choice">
      <label class="account-all">
        <input
          type="checkbox"
          :checked="isAllAccounts"
          @change="toggleAllAccounts"
        />
        <span>{{ t('statistics.filter.allAccounts') }}</span>
      </label>
    </div>

    <div class="account-list" v-if="!isAllAccounts">
      <label
        v-for="account in accounts"
        :key="account.id"
        class="account-item"
      >
        <input
          type="checkbox"
          :checked="isSelected(account.id)"
          @change="toggleAccount(account.id)"
        />
        <span class="account-name">{{ account.name }}</span>
        <span class="account-currency" v-if="account.currency">
          {{ account.currency }}
        </span>
      </label>
    </div>

    <p v-if="accounts.length === 0" class="empty-accounts">
      {{ t('statistics.filter.noAccounts') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStatisticsStore } from '@/stores/statistics'
import { useI18n } from '@/locales'
import type { Account } from '@/types'

const store = useStatisticsStore()
const { t } = useI18n()

const accounts = computed<Account[]>(() => store.accounts)
const isAllAccounts = computed(() => store.isAllAccounts)

function toggleAllAccounts() {
  store.setSelectedAccounts(isAllAccounts.value ? [] : accounts.value.map((a) => a.id))
}

function isSelected(accountId: string) {
  return store.filter.selectedAccounts.includes(accountId)
}

function toggleAccount(accountId: string) {
  store.toggleAccount(accountId)
}
</script>

<style scoped>
@reference "tailwindcss";

.filter-section {
  @apply flex flex-col gap-2 p-3 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-[var(--radius)] dark:bg-[var(--bg-card)] dark:border-[var(--border-primary)] dark:rounded-[var(--radius)];
}

.filter-section-title {
  @apply text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider dark:text-[var(--text-secondary)];
}

.account-choice {
  @apply flex items-center gap-2;
}

.account-all {
  @apply flex items-center gap-2 cursor-pointer text-sm text-[var(--text-primary)] select-none dark:text-[var(--text-primary)];
}

.account-list {
  @apply flex flex-col gap-1 max-h-[260px] overflow-y-auto;
}

.account-item {
  @apply flex items-center justify-between gap-2 px-3 py-2 rounded-[var(--radius-sm)] border border-transparent bg-[var(--bg-secondary)] text-[var(--text-primary)] cursor-pointer hover:bg-[var(--bg-hover)] dark:bg-[var(--bg-secondary)] dark:text-[var(--text-primary)] dark:hover:bg-[var(--bg-hover)] transition-colors duration-120;
}

.account-item input {
  @apply shrink-0;
}

.account-name {
  @apply flex-1 truncate;
}

.account-currency {
  @apply shrink-0 text-xs text-[var(--text-secondary)] dark:text-[var(--text-secondary)];
}

.empty-accounts {
  @apply text-xs text-[var(--text-muted)] text-center dark:text-[var(--text-muted)];
}
</style>
