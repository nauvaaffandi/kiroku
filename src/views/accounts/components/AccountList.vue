<template>
  <div class="accounts-list">
    <EmptyState
      v-if="accounts.length === 0"
      :message="t('dashboard.noAccounts')"
      :action="t('accounts.addAccount')"
      @action="$emit('create')"
    >
      <template #icon>
        <WalletIcon />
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
import WalletIcon from '@/components/icons/WalletIcon.vue'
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
  @apply grid gap-4 grid-cols-[repeat(auto-fill,minmax(300px,1fr))];
}
</style>