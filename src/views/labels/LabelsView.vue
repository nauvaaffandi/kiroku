<template>
  <div class="labels-page">
    <header class="page-header">
      <div>
        <h1>{{ t('labels.title') }}</h1>
        <p class="page-subtitle">{{ t('labels.empty') }}</p>
      </div>
      <BaseButton @click="openCreateModal">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"></line>
          <line x1="5" y1="12" x2="19" y2="12"></line>
        </svg>
        {{ t('labels.addLabel') }}
      </BaseButton>
    </header>

    <div v-if="loading" class="loading-state">
      {{ t('common.loading') }}
    </div>

    <div v-else-if="labels.length === 0" class="empty-state">
      <p>{{ t('labels.empty') }}</p>
    </div>

    <div v-else class="labels-list">
      <LabelCard
        v-for="label in labels"
        :key="label.id"
        :label="label"
        @edit="handleEdit"
        @delete="handleDelete"
      />
    </div>

    <LabelFormModal
      v-model="showFormModal"
      :label="editingLabel"
      @submit="handleFormSubmit"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { labelRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useI18n } from '@/locales'
import type { Label, CreateLabelRequest } from '@/types'
import { LabelCard, LabelFormModal } from '@/views/labels/components'
import { BaseButton } from '@/components/ui'
import { useLogger } from '@/composables'

const logger = useLogger()

const lblRepo = useRepositoryProxy(labelRepository, 'label')
const { t } = useI18n()

const labels = ref<Label[]>([])
const loading = ref(false)
const showFormModal = ref(false)
const editingLabel = ref<Label | null>(null)

const fetchLabels = async () => {
  logger.info('[LabelsView] fetching labels')
  loading.value = true
  try {
    labels.value = await lblRepo.findAll()
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchLabels()
})

const openCreateModal = () => {
  editingLabel.value = null
  showFormModal.value = true
}

const handleEdit = (label: Label) => {
  editingLabel.value = label
  showFormModal.value = true
}

const handleDelete = async (id: string) => {
  const label = labels.value.find(l => l.id === id)
  if (confirm(t('labels.deleteConfirm', { name: label?.name ?? '' }))) {
    if (import.meta.env.DEV) logger.warn('[LabelsView] deleting label', { id })
    await lblRepo.delete(id)
    labels.value = labels.value.filter((l) => l.id !== id)
  }
}

const handleFormSubmit = async (data: CreateLabelRequest) => {
  logger.info('[LabelsView] saving label', { id: editingLabel.value?.id, data })
  if (editingLabel.value) {
    const current = await lblRepo.findById(editingLabel.value.id)
    if (current) {
      const updated: Label = { ...current, ...data } as Label
      await lblRepo.update(editingLabel.value.id, updated)
      const idx = labels.value.findIndex((l: Label) => l.id === editingLabel.value?.id)
      if (idx >= 0) labels.value[idx] = updated
    }
  } else {
    const id = crypto.randomUUID()
    const label: Label = { id, ...data } as Label
    await lblRepo.create(label)
    labels.value.push(label)
  }
  showFormModal.value = false
  editingLabel.value = null
  await fetchLabels()
}
</script>

<style scoped>
@reference "tailwindcss";

.labels-page {
  @apply mx-auto p-4 py-6 w-full max-w-[480px];
}

.page-header {
  @apply flex justify-between items-start mb-6 gap-4;
}

.page-header svg {
  @apply mr-2;
}

.page-header h1 {
  @apply text-[20px] font-semibold m-0 text-[var(--text-primary)];
}

.page-subtitle {
  @apply text-sm mt-1 mb-0 text-[var(--text-muted)];
}

.loading-state,
.empty-state {
  @apply text-center py-12 text-[var(--text-muted)];
}
</style>
