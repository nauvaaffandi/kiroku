<template>
  <div class="dashboard-page">
    <main class="dashboard-main">
      <SummaryWidget />
      <AccountsListWidget
        @view-accounts="router.push('/accounts')"
        @add-account="router.push('/accounts/new')"
      />
      <SpendingTrendChartsWidget />
      <RecentTransactionsWidget
        :recentTransactions="recentTransactions"
        :categories="categoryList"
        :accounts="accountList"
      />
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { transactionRepository, accountRepository, categoryRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import RecentTransactionsWidget from '@/widgets/transaction/RecentTransactionsWidget.vue'
import SummaryWidget from '@/widgets/summary/SummaryWidget.vue'
import AccountsListWidget from '@/widgets/accounts/AccountsListWidget.vue'
import SpendingTrendChartsWidget from '@/widgets/analytics/SpendingTrendChartsWidget.vue'

const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const catRepo = useRepositoryProxy(categoryRepository, 'category')
const router = useRouter()

const transactions = ref<any[]>([])
const accountList = ref<any[]>([])
const categoryList = ref<any[]>([])

onMounted(async () => {
  [transactions.value, accountList.value, categoryList.value] = await Promise.all([
    txRepo.findAll(),
    acctRepo.findAll(),
    catRepo.findAll()
  ])
  console.log('[DashboardView] reading store data', {
    transactionCount: transactions.value.length,
    accountCount: accountList.value.length,
    categoryCount: categoryList.value.length
  })
})

const recentTransactions = computed(() => (transactions.value || []).slice(0, 5))
</script>

<style scoped>
@reference "tailwindcss";
.dashboard-page { @apply min-h-screen flex flex-col; }
.dashboard-main { @apply flex-1 px-4 py-4 w-full; }
</style>
