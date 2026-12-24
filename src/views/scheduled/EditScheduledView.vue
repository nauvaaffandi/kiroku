<template>
  <div class="scheduled-edit-page">
    <PageHeader :title="t('scheduled.formTitleEdit')" @back="goBack">
      <template #actions>
        <BaseButton
          variant="danger"
          size="sm"
          @click="confirmDelete"
          :loading="deleting"
        >
          <Trash2Icon :size="18" stroke-width="1.75" aria-hidden="true" />
          {{ t('common.delete') }}
        </BaseButton>
      </template>
    </PageHeader>

    <ScheduledForm
      :model-value="scheduled"
      :accounts="accountList"
      :categories="categoryList"
      :is-submitting="isSubmitting"
      :submit-label="t('common.save')"
      @submit="handleFormSubmit"
      @cancel="goBack"
    />

    <DeleteConfirmModal
      v-model="showDeleteConfirm"
      :scheduled-name="scheduled?.name ?? ''"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { scheduledRepository, accountRepository, categoryRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useI18n } from '@/locales'
import type { ScheduledPayment, Account, Category } from '@/types'
import { PageHeader, BaseButton } from '@/components/ui'
import Trash2Icon from '@/components/icons/Trash2Icon.vue'
import { useLogger } from '@/composables'
import { isDev } from '@/utils/env'
import ScheduledForm from './components/ScheduledForm.vue'
import DeleteConfirmModal from '@/components/shared/DeleteConfirmModal.vue'

const logger = useLogger()

const schedRepo = useRepositoryProxy(scheduledRepository, 'scheduled')
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const catRepo = useRepositoryProxy(categoryRepository, 'category')
const { t } = useI18n()
const router = useRouter()
const route = useRoute()

const scheduled = ref<ScheduledPayment | null>(null)
const accountList = ref<Account[]>([])
const categoryList = ref<Category[]>([])
const showDeleteConfirm = ref(false)
const deleting = ref(false)
const isSubmitting = ref(false)

const goBack = () => {
  router.push('/scheduled')
}

const loadScheduled = async () => {
  const id = route.params.id as string
  logger.info('[EditScheduledView] loading scheduled', { id })
  const s = await schedRepo.findById(id)
  if (!s) {
    goBack()
    return
  }
  scheduled.value = s as ScheduledPayment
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
  if (!scheduled.value) return
  isSubmitting.value = true
  try {
    if (isDev()) logger.info('[EditScheduledView] saving scheduled', { id: scheduled.value.id, data })
    await schedRepo.update(scheduled.value.id, { ...scheduled.value, ...data, updated_at: new Date().toISOString() } as ScheduledPayment)
    goBack()
  } finally {
    isSubmitting.value = false
  }
}

const confirmDelete = () => {
  showDeleteConfirm.value = true
}

const handleDelete = async () => {
  if (!scheduled.value) return
  deleting.value = true
  try {
    logger.info('[EditScheduledView] deleting scheduled', { id: scheduled.value.id })
    await schedRepo.delete(scheduled.value.id)
    goBack()
  } finally {
    deleting.value = false
  }
}

onMounted(() => {
  loadScheduled()
  loadOptions()
})
</script>

<style scoped>
@reference "tailwindcss";

.scheduled-edit-page {
  @apply m-auto flex max-w-md flex-col gap-4 px-4 py-6 bg-[var(--bg-card)];
}
</style>
