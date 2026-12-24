<template>
  <div class="scheduled-new-page">
    <PageHeader :title="t('scheduled.formTitleCreate')" @back="goBack" />

    <ScheduledForm
      :accounts="accountList"
      :categories="categoryList"
      :isSubmitting="isSubmitting"
      :submit-label="t('scheduled.btnCreate')"
      @submit="handleFormSubmit"
      @cancel="goBack"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { scheduledRepository, accountRepository, categoryRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useI18n } from '@/locales'
import type { ScheduledPayment, Account, Category } from '@/types'
import { PageHeader } from '@/components/ui'
import { useLogger } from '@/composables'
import ScheduledForm from './components/ScheduledForm.vue'

const logger = useLogger()

const schedRepo = useRepositoryProxy(scheduledRepository, 'scheduled')
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const catRepo = useRepositoryProxy(categoryRepository, 'category')
const { t } = useI18n()
const router = useRouter()

const accountList = ref<Account[]>([])
const categoryList = ref<Category[]>([])
const isSubmitting = ref(false)

const goBack = () => {
  router.push('/scheduled')
}

const loadOptions = async () => {
  const [accounts, categories] = await Promise.all([
    acctRepo.findAll(),
    catRepo.findAll()
  ])
  accountList.value = accounts as Account[]
  categoryList.value = categories as Category[]
}

const handleFormSubmit = async (data: Partial<ScheduledPayment>) => {
  isSubmitting.value = true
  try {
    logger.info('[NewScheduledView] creating scheduled', { data })
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const row: ScheduledPayment = {
      id,
      name: data.name ?? '',
      type: (data.type ?? 'expense') as ScheduledPayment['type'],
      frequency: (data.frequency ?? 'one_time') as ScheduledPayment['frequency'],
      start_date: data.start_date ?? now,
      end_date: data.end_date ?? null,
      amount: data.amount ?? 0,
      currency: data.currency ?? '',
      from_account_id: data.from_account_id ?? null,
      to_account_id: data.to_account_id ?? null,
      category_id: data.category_id ?? null,
      labels: data.labels ?? '',
      label_ids: data.label_ids ?? [],
      note: data.note ?? '',
      payee_payer: data.payee_payer ?? '',
      payment_type: data.payment_type ?? '',
      warranty_until: data.warranty_until ?? null,
      status: (data.status ?? 'cleared') as ScheduledPayment['status'],
      place_name: data.place_name ?? '',
      place_lat: data.place_lat ?? null,
      place_lng: data.place_lng ?? null,
      attachments: data.attachments ?? '',
      template_id: data.template_id ?? null,
      recurrency: data.recurrency,
      notification: (data.notification ?? 'none') as ScheduledPayment['notification'],
      next_run: null,
      occurrences_done: 0,
      active: data.active ?? true,
      created_at: now,
      updated_at: now
    }
    await schedRepo.create(row)
    goBack()
  } catch (e) {
    logger.error('[NewScheduledView] create failed', e)
  } finally {
    isSubmitting.value = false
  }
}

onMounted(() => {
  loadOptions()
})
</script>

<style scoped>
@reference "tailwindcss";

.scheduled-new-page {
  @apply m-auto flex max-w-md flex-col gap-4 px-4 py-6 bg-[var(--bg-card)];
}
</style>
