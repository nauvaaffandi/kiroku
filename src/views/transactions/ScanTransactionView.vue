<template>
  <div class="scan-receipt-page">
    <PageHeader :title="t('nav.scanReceipt')" @back="goBack" />

    <div class="scan-container">
      <ReceiptUploadCard v-if="step === 'upload'" @file-selected="processFile" />

      <div v-if="step === 'processing'" class="card processing-card">
        <h3>{{ t('receipt.processingTitle') }}</h3>
        <p class="text-muted">{{ t('receipt.processingDesc') }}</p>
        <ReceiptProcessingCard :originalSize="originalSize" :compressedSize="compressedSize" :events="events" />
      </div>

      <TransactionForm
        v-if="step === 'review' && draft"
        v-model="reviewForm"
        :typeOptions="typeOptions"
        :currencyOptions="currencyOptions"
        :accountOptions="accountOptions"
        :toAccountOptions="toAccountOptions"
        :categoryOptions="categoryOptions"
        :statusOptions="statusOptions"
        :labelOptions="labels"
        :isSubmitting="submitting"
        :submit-label="t('receipt.confirmSave')"
        :cancel-label="t('receipt.discardScan')"
        @submit="handleScanSubmit"
        @cancel="resetScan"
        @add-label="handleAddLabel"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUIStore } from '@/stores/ui'
import {
  transactionRepository,
  accountRepository,
  categoryRepository,
  currencyRepository,
  labelRepository
} from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { PageHeader } from '@/components/ui'
import { autoAssignLabelNames, composeDateTime, splitDateTime } from '@/utils'
import type {
  ReceiptJobEvent,
  AINormalizationResult,
  Category,
  Account,
  Label
} from '@/types'
import { useI18n } from '@/locales'
import TransactionForm from './components/TransactionForm.vue'
import type { TransactionFormData } from './components/TransactionForm.vue'
import ReceiptUploadCard from './components/ReceiptUploadCard.vue'
import ReceiptProcessingCard from './components/ReceiptProcessingCard.vue'
import { Preferences } from '@capacitor/preferences'

const router = useRouter()
const route = useRoute()
const uiStore = useUIStore()
const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const catRepo = useRepositoryProxy(categoryRepository, 'category')
const currencyRepo = useRepositoryProxy(currencyRepository, 'currency')
const lblRepo = useRepositoryProxy(labelRepository, 'label')
const { t } = useI18n()

const KV_LAST_TXN_DATE = 'wallet_reminder:last_txn_date'

const step = ref<'upload' | 'processing' | 'review'>('upload')
const originalSize = ref(0)
const compressedSize = ref(0)
const jobId = ref<string | null>(null)
const events = ref<ReceiptJobEvent[]>([])
const draft = ref<AINormalizationResult | null>(null)
const submitting = ref(false)

const categories = ref<Category[]>([])
const accounts = ref<Account[]>([])
const currencies = ref<string[]>([])
const labels = ref<Label[]>([])

let pollTimer: ReturnType<typeof setInterval> | null = null

const reviewForm = computed<TransactionFormData>({
  get: () => {
    if (!draft.value) {
      return emptyForm()
    }
    const { date, time } = splitDateTime(draft.value.date_time)
    return {
      type: draft.value.type as TransactionFormData['type'],
      date: date,
      time: time,
      amount: String(draft.value.amount ?? 0),
      currency: draft.value.currency,
      from_account_id: draft.value.from_account_id ?? '',
      to_account_id: draft.value.to_account_id ?? '',
      category_id: draft.value.category_id ?? '',
      payment_type: draft.value.payment_type ?? '',
      payee_payer: draft.value.payee_payer ?? '',
      labels: draft.value.labels ?? '',
      note: draft.value.note ?? '',
      place_name: draft.value.place_name ?? '',
      warranty_until: draft.value.warranty_until ?? '',
      status: (draft.value.status ?? 'cleared') as TransactionFormData['status']
    }
  },
  set: (val) => {
    draft.value = {
      ...draft.value,
      type: val.type,
      date_time: composeDateTime(val.date, val.time),
      amount: Number(val.amount),
      currency: val.currency,
      from_account_id: val.from_account_id || null,
      to_account_id: val.to_account_id || null,
      category_id: val.category_id || null,
      payment_type: val.payment_type,
      payee_payer: val.payee_payer,
      labels: val.labels,
      note: val.note,
      place_name: val.place_name,
      warranty_until: val.warranty_until || null,
      status: val.status
    }
  }
})

const typeOptions = [
  { value: 'income', label: t('transactions.typeIncome') },
  { value: 'expense', label: t('transactions.typeExpense') },
  { value: 'transfer', label: t('transactions.typeTransfer') }
]

const statusOptions = [
  { value: 'cleared', label: t('transactions.statusCleared') },
  { value: 'pending', label: t('transactions.statusPending') }
]

const currencyOptions = computed(() =>
  currencies.value.map((c) => ({ value: c, label: c }))
)

const accountOptions = computed(() =>
  accounts.value.map((a) => ({ value: a.id, label: a.name }))
)

const toAccountOptions = computed(() => {
  const fromId = reviewForm.value.from_account_id
  return accounts.value
    .filter((a) => a.id !== fromId)
    .map((a) => ({ value: a.id, label: a.name }))
})

const categoryOptions = computed(() =>
  categories.value
    .filter((c) => !c.children || c.children.length === 0)
    .map((c) => ({ value: c.id, label: c.path || c.name }))
)

function emptyForm(): TransactionFormData {
  return {
    type: 'expense',
    date: '',
    time: '',
    amount: '0',
    currency: '',
    from_account_id: '',
    to_account_id: '',
    category_id: '',
    payment_type: '',
    payee_payer: '',
    labels: '',
    note: '',
    place_name: '',
    warranty_until: '',
    status: 'cleared'
  }
}

const compressImageIfNeeded = async (file: File): Promise<{ base64: string; originalSize: number; compressedSize: number }> => {
  originalSize.value = file.size
  const threshold = 2 * 1024 * 1024 // 2MB

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Canvas context failed'))
          return
        }
        ctx.drawImage(img, 0, 0)

        let quality = 0.9
        let base64 = canvas.toDataURL('image/jpeg', quality)

        if (file.size > threshold) {
          while (base64.length * 0.75 > threshold && quality > 0.3) {
            quality -= 0.1
            base64 = canvas.toDataURL('image/jpeg', quality)
          }
        }

        const base64Data = base64.split(',')[1]
        const compressedBytes = Math.round(base64Data.length * 0.75)
        compressedSize.value = compressedBytes

        resolve({
          base64: base64Data,
          originalSize: file.size,
          compressedSize: compressedBytes
        })
      }
      img.onerror = reject
      img.src = event.target?.result as string
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

const processFile = async (file: File) => {
  try {
    uiStore.info(t('receipt.compressing'))
    const { originalSize: orig, compressedSize: comp } = await compressImageIfNeeded(file)
    originalSize.value = orig
    compressedSize.value = comp

    step.value = 'processing'
    uiStore.success(t('receipt.prepared'))

    const res: any = { job_id: 'offline', transaction_draft: null }
    jobId.value = res.job_id
    startPolling(res.job_id)
  } catch (e: any) {
    uiStore.error(e.message || t('receipt.processFailed'))
    step.value = 'upload'
  }
}

const startPolling = (_id: string) => {
  pollTimer = setInterval(async () => {
    try {
      if (pollTimer) clearInterval(pollTimer)
      step.value = 'review'
      uiStore.info(t('settings.ocrNotAvailableOffline'))
    } catch (e) {
      // ignore
    }
  }, 2000)
}

const handleScanSubmit = async (formData: TransactionFormData) => {
  if (!jobId.value) return
  submitting.value = true
  try {
    await txRepo.create({
      type: formData.type,
      date_time: composeDateTime(formData.date, formData.time),
      amount: Number(formData.amount),
      currency: formData.currency,
      from_account_id: formData.from_account_id || null,
      to_account_id: formData.to_account_id || null,
      category_id: formData.category_id || null,
      payment_type: formData.payment_type,
      payee_payer: formData.payee_payer,
      labels: formData.labels,
      note: formData.note,
      place_name: formData.place_name,
      warranty_until: formData.warranty_until || null,
      status: formData.status,
      place_lat: null,
      place_lng: null,
      attachments: '',
      template_id: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    uiStore.success(t('receipt.saveSuccess'))
    await Preferences.set({ key: KV_LAST_TXN_DATE, value: new Date().toISOString().slice(0, 10) })
    router.push('/transactions')
  } catch (e: any) {
    uiStore.error(e.response?.data?.error || t('receipt.saveFailed'))
  } finally {
    submitting.value = false
  }
}

const resetScan = () => {
  if (pollTimer) clearInterval(pollTimer)
  jobId.value = null
  events.value = []
  draft.value = null
  step.value = 'upload'
}

const handleAddLabel = () => {
  uiStore.setPendingReturn(route.fullPath)
  router.push('/labels')
}

const goBack = () => {
  router.back()
}

onMounted(async () => {
  try {
    const [cats, accts, picked, lbls] = await Promise.all([
      catRepo.findAll(),
      acctRepo.findAll(),
      currencyRepo.findPicked(),
      lblRepo.findAll()
    ])
    categories.value = cats
    accounts.value = accts
    currencies.value = picked.map((c) => c.code)
    labels.value = lbls
    if (!draft.value) {
      const names = autoAssignLabelNames(labels.value)
      draft.value = {
        type: 'expense',
        date_time: '',
        amount: 0,
        currency: '',
        labels: names.join(', ')
      } as AINormalizationResult
    }
  } catch (e) {
    // ignore
  }
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
})
</script>

<style scoped>
@reference "tailwindcss";
.scan-receipt-page {
  @apply min-h-screen flex flex-col dark:bg-[var(--bg-primary)];
}

.scan-container {
  @apply max-w-[800px] mx-auto my-[2rem] px-4 w-full;
}

.card {
  @apply bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-[var(--radius)] p-8 shadow-[var(--shadow-lg)] dark:bg-[var(--bg-card)] dark:border-[var(--border-primary)] dark:shadow-[var(--shadow-lg)];
}
</style>
