<template>
  <BaseModal
    v-model="isOpen"
    :title="isEditing ? t('common.edit') : t('labels.addLabel')"
    size="md"
    @update:modelValue="$emit('update:modelValue', $event)"
  >
    <form @submit.prevent="handleSubmit" class="label-form">
      <div class="form-group">
        <label class="form-label">{{ t('labels.name') }}</label>
        <BaseInput
          v-model="formData.name"
          type="text"
          required
          :placeholder="t('labels.name')"
        />
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">{{ t('labels.color') }}</label>
          <div class="color-picker-wrap">
            <ColorPicker v-model="formData.color" />
          </div>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">{{ t('labels.description') }}</label>
        <BaseInput
          v-model="formData.description"
          type="text"
          :placeholder="t('labels.description')"
        />
      </div>
      <div class="form-group">
        <label class="form-label">{{ t('labels.autoAssign') }}</label>
        <button
          type="button"
          role="switch"
          :aria-checked="formData.autoAssign"
          @click="toggleAutoAssign"
          class="auto-assign-switch"
        >
          <span class="auto-assign-thumb" :class="{ 'auto-assign-thumb-on': formData.autoAssign }" aria-hidden="true" />
        </button>
      </div>
      <div class="modal-actions">
        <BaseButton type="button" variant="secondary" @click="isOpen = false">
          {{ t('common.cancel') }}
        </BaseButton>
        <BaseButton type="submit">
          {{ t('labels.save') }}
        </BaseButton>
      </div>
    </form>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { BaseModal, BaseInput, BaseButton } from '@/components/ui'
import ColorPicker from '@/components/shared/ColorPicker.vue'
import { useI18n } from '@/locales'
import { useFormModal } from '@/composables'
import type { Label, CreateLabelRequest } from '@/types'

interface Props {
  modelValue: boolean
  label?: Label | null
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [data: CreateLabelRequest]
}>()

const { t } = useI18n()
const isEditing = computed(() => !!props.label)

const { isOpen, formData } = useFormModal(
  () => props.modelValue,
  () => ({
    name: props.label?.name ?? '',
    color: props.label?.color ?? '#6366f1',
    description: props.label?.description ?? '',
    autoAssign: props.label?.autoAssign ?? false
  }),
  emit
)

const toggleAutoAssign = () => {
  formData.value.autoAssign = !formData.value.autoAssign
}

const handleSubmit = () => {
  if (!formData.value.name.trim()) return
  emit('submit', { ...formData.value })
  isOpen.value = false
}
</script>

<style scoped>
@reference "tailwindcss";

.auto-assign-switch {
  @apply relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border border-[var(--border-primary)] bg-[var(--bg-card)] transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 dark:border-[var(--border-primary)] dark:bg-[var(--bg-card)] dark:focus-visible:ring-[var(--accent)];
}

.auto-assign-switch[aria-checked="true"] {
  @apply bg-[var(--accent)] border-[var(--accent)];
}

.auto-assign-thumb {
  @apply block h-4 w-4 rounded-full bg-[var(--text-muted)] shadow-sm transform transition-transform duration-200 ease-in-out dark:bg-[var(--text-muted)];
}

.auto-assign-thumb-on {
  @apply translate-x-5 bg-white dark:bg-white;
}

.form-group {
  @apply flex flex-col gap-1.5;
}

.form-label {
  @apply text-xs font-medium text-[var(--text-secondary)] dark:text-[var(--text-secondary)];
}
</style>
