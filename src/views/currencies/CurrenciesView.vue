<template>
  <div class="currencies-page">
    <header class="page-header">
      <div>
        <h1>{{ t('currencies.title') }}</h1>
        <p class="page-subtitle">{{ t('currencies.subtitle') }}</p>
      </div>
      <BaseButton @click="openAddSheet">
        <PlusIcon />
        {{ t('currencies.add') }}
      </BaseButton>
    </header>

    <div v-if="loading" class="loading-state">
      {{ t('common.loading') }}
    </div>

    <div v-else-if="picked.length === 0 && available.length === 0" class="empty-state">
      <div class="empty-icon">💱</div>
      <p class="empty-title">{{ t('currencies.emptyTitle') }}</p>
      <p class="empty-desc">{{ t('currencies.emptyDesc') }}</p>
      <BaseButton @click="openAddSheet" class="empty-btn">
        {{ t('currencies.addFirst') }}
      </BaseButton>
    </div>

    <div v-else>
      <section v-if="picked.length > 0" class="section">
        <h2 class="section-title">{{ t('currencies.active') }}</h2>
        <div class="currency-list">
          <CurrencyRow
            v-for="c in picked"
            :key="c.code"
            :code="c.code"
            :name="c.name"
            :symbol="c.symbol"
            :picked="true"
            @toggle="handleUnpick"
          />
        </div>
      </section>

      <section v-if="available.length > 0" class="section">
        <h2 class="section-title">{{ t('currencies.available') }}</h2>
        <div class="currency-list">
          <CurrencyRow
            v-for="c in available"
            :key="c.code"
            :code="c.code"
            :name="c.name"
            :symbol="c.symbol"
            :picked="false"
            @toggle="handlePick"
          />
        </div>
      </section>
    </div>

    <CurrencyAddSheet
      v-model="showAddSheet"
      :picked-codes="pickedCodes"
      @pick="handlePickFromSheet"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { currencyRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { ALL_CURRENCIES, type MasterCurrency } from '@/definitions/data/currencies'
import { useI18n } from '@/locales'
import { BaseButton } from '@/components/ui'
import PlusIcon from '@/components/icons/PlusIcon.vue'
import CurrencyRow from '@/views/currencies/components/CurrencyRow.vue'
import CurrencyAddSheet from '@/views/currencies/components/CurrencyAddSheet.vue'
import { useLogger } from '@/composables'
import { useUIStore } from '@/stores/ui'

const logger = useLogger()
const uiStore = useUIStore()

const curRepo = useRepositoryProxy(currencyRepository, 'currency')
const { t } = useI18n()

const picked = ref<MasterCurrency[]>([])
const available = ref<MasterCurrency[]>([])
const loading = ref(false)
const showAddSheet = ref(false)

const pickedCodes = computed(() => picked.value.map((c) => c.code))

const fetchCurrencies = async () => {
  logger.info('[CurrenciesView] fetching currencies')
  loading.value = true
  try {
    const pickedRecords = await curRepo.findPicked()
    const pickedSet = new Set(pickedRecords.map((r) => r.code))

    picked.value = ALL_CURRENCIES.filter((c) => pickedSet.has(c.code))
    available.value = ALL_CURRENCIES.filter((c) => !pickedSet.has(c.code))
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchCurrencies()
})

const openAddSheet = () => {
  showAddSheet.value = true
}

const handlePick = async (code: string) => {
  logger.info('[CurrenciesView] pick currency', { code })
  await curRepo.pick(code)
  await fetchCurrencies()
}

const handleUnpick = async (code: string) => {
  logger.info('[CurrenciesView] unpick currency', { code })
  await curRepo.unpick(code)
  await fetchCurrencies()
}

const handlePickFromSheet = async (code: string) => {
  await curRepo.pick(code)
  await fetchCurrencies()
  await uiStore.goBackOrStay() // balik ke /settings kalau ada janji, diam di /currencies kalau tidak ada
}
</script>

<style scoped>
@reference "tailwindcss";

.currencies-page {
  @apply mx-auto p-4 py-6 w-full max-w-[480px];
}

.page-header {
  @apply flex justify-between items-start mb-6 gap-4;
}

.page-header > div {
  @apply flex-1;
}

.page-header h1 {
  @apply text-[20px] font-semibold m-0 text-[var(--text-primary)] leading-tight;
}

.page-subtitle {
  @apply text-sm mt-1 mb-0 text-[var(--text-muted)] leading-tight;
}

.page-header BaseButton {
  @apply flex-shrink-0;
}

.loading-state {
  @apply text-center py-16 text-[var(--text-muted)];
}

.empty-state {
  @apply flex flex-col items-center justify-center py-20 text-center;
}

.empty-icon {
  @apply text-4xl mb-4;
}

.empty-title {
  @apply text-base font-semibold text-[var(--text-primary)] mb-2;
}

.empty-desc {
  @apply text-sm text-[var(--text-muted)] mb-6 max-w-[240px] leading-relaxed;
}

.empty-btn {
  @apply w-[200px];
}

.section {
  @apply mb-5;
}

.section-title {
  @apply text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-3 px-1;
}

.currency-list {
  @apply flex flex-col gap-1.5 overflow-y-auto max-h-[64vh];
}
</style>
