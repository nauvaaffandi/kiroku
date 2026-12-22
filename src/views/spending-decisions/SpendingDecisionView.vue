<template>
  <section class="spending-decision-page">
    <header class="page-header">
      <h1 class="page-title">{{ t('spendingDecisions.title') }}</h1>
      <p class="page-desc">{{ t('spendingDecisions.subtitle') }}</p>
      <BaseButton
        variant="primary"
        size="sm"
        :loading="loading"
        @click="openCreateForm"
      >
        {{ t('spendingDecisions.btn.addDecision') }}
      </BaseButton>
    </header>

    <SpendingDecisionForm
      v-model="showForm"
      :loading="loading"
      @submit="handleCreate"
    />

    <div class="empty-wrap" v-if="!loading && filtered.length === 0 && !showForm">
      <EmptyState
        :message="t('spendingDecisions.empty.message')"
        :action="t('spendingDecisions.btn.addDecision')"
        @action="openCreateForm"
      />
    </div>

    <SpendingDecisionList
      v-else
      :decisions="filtered"
      :loading="loading"
      @edit="openEditForm"
      @delete="handleDelete"
      @validate="goValidate"
      @extend3d="handleExtend3d"
    />

    <BaseModal
      v-model="showValidation"
      :title="t('spendingDecisions.validation.title')"
      size="lg"
    >
      <SpendingDecisionValidation
        :decision="validationDecision"
        @answers-change="saveReflectionAnswersLocal"
        @approve="handleApprove"
        @reject="handleReject"
        @extend="handleExtendFromValidation"
        @close="closeValidation"
      />
    </BaseModal>
  </section>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from '@/locales'
import { useSpendingDecision } from '@/composables/useSpendingDecision'
import type { SpendingDecision } from '@/types/spending-decision'
import { BaseButton, BaseModal, EmptyState } from '@/components/ui'
import { SpendingDecisionForm, SpendingDecisionList } from './components'
import { SpendingDecisionValidation } from './components'

const { t } = useI18n()

const {
  decisions,
  loading,
  createDecision,
  deleteDecision,
  approveDecision,
  rejectDecision,
  extendDecision,
  saveReflectionAnswers,
  getDecision,
} = useSpendingDecision()

const showForm = ref(false)
const showValidation = ref(false)
const validationDecision = ref<SpendingDecision | null>(null)

const openCreateForm = () => {
  showForm.value = true
}

const filtered = computed(() => decisions.value)

const handleCreate = async (payload: any) => {
  await createDecision(payload)
  showForm.value = false
}

const openEditForm = () => {
  showForm.value = true
}

const handleDelete = async (id: string) => {
  if (!window.confirm(t('spendingDecisions.confirmDelete'))) return
  await deleteDecision(id)
}

const goValidate = (id: string) => {
  const d = decisions.value.find((x) => x.id === id)
  if (d) {
    validationDecision.value = d
    showValidation.value = true
  }
}

const saveReflectionAnswersLocal = (answers: Record<string, 'yes' | 'no' | 'unsure'>) => {
  if (!validationDecision.value) return
  void saveReflectionAnswers(validationDecision.value.id, answers)
}

const handleApprove = async () => {
  if (!validationDecision.value) return
  await approveDecision(validationDecision.value.id, validationDecision.value.reflectionAnswers || {})
  closeValidation()
}

const handleReject = async () => {
  if (!validationDecision.value) return
  await rejectDecision(validationDecision.value.id, validationDecision.value.reflectionAnswers || {})
  closeValidation()
}

const handleExtend3d = async (id: string) => {
  await extendDecision(id, 72)
}

const handleExtendFromValidation = async (hours: number) => {
  if (!validationDecision.value) return
  await extendDecision(validationDecision.value.id, hours)
  closeValidation()
}

const closeValidation = () => {
  showValidation.value = false
  validationDecision.value = null
}

getDecision('')
</script>

<style scoped>
@reference "tailwindcss";

.spending-decision-page {
  @apply m-auto flex max-w-md flex-col gap-4 px-4 py-6 bg-[var(--bg-primary)] dark:bg-[var(--bg-primary)];
}

.page-header {
  @apply flex items-center justify-between gap-3;
}

.page-title {
  @apply text-xl font-semibold text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.page-desc {
  @apply text-[var(--text-secondary)] text-sm dark:text-[var(--text-secondary)];
}

.empty-wrap {
  @apply flex flex-col items-center justify-center gap-3 py-10;
}
</style>
