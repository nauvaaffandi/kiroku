<template>
  <div class="dashboard-page">
    <main class="dashboard-main">
      <CurrencyAmountWidget />
      <SummaryWidget />
      <AccountsListWidget
        @view-accounts="router.push('/accounts')"
        @add-account="router.push('/accounts/new')"
      />
      <SpendingTrendChartsWidget />
      <RecentTransactionsWidget />
    </main>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import RecentTransactionsWidget from '@/widgets/transaction/RecentTransactionsWidget.vue'
import SummaryWidget from '@/widgets/summary/SummaryWidget.vue'
import CurrencyAmountWidget from '@/widgets/summary/CurrencyAmountWidget.vue'
import AccountsListWidget from '@/widgets/account/AccountsListWidget.vue'
import SpendingTrendChartsWidget from '@/widgets/statistics/SpendingTrendChartsWidget.vue'

const router = useRouter()
</script>

<style scoped>
@reference "tailwindcss";
.dashboard-page { @apply min-h-screen flex flex-col; }
.dashboard-main { @apply flex-1 px-4 py-4 w-full; }
</style>
