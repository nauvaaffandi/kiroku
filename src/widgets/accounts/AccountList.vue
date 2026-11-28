<template>
  <div class="accounts-list">
    <EmptyState
      v-if="accounts.length === 0"
      :message="t('dashboard.noAccounts')"
      :action="t('accounts.addAccount')"
      @action="$emit('create')"
    >
      <template #icon>
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="2" y="4" width="20" height="16" rx="2"></rect>
          <line x1="2" y1="10" x2="22" y2="10"></line>
        </svg>
      </template>
    </EmptyState>

    <div v-else class="accounts-grid">
      <AccountCard
        v-for="account in accounts"
        :key="account.id"
        :account="account"
        @edit="$emit('edit', $event)"
        @delete="$emit('delete', $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '@/locales'
import { EmptyState } from '@/components/ui'
import AccountCard from './AccountCard.vue'
import type { Account } from '@/types'

defineProps<{
  accounts: Account[]
}>()

defineEmits<{
  edit: [account: Account]
  delete: [id: string]
  create: []
}>()

const { t } = useI18n()
</script>

<style scoped>
@reference "tailwindcss";

.accounts-grid {
  @apply grid gap-4;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
}
</style>