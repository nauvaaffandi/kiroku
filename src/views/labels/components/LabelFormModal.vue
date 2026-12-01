<template>
  <BaseModal
    v-model="isOpen"
    :title="isEditing ? t('common.edit') : t('labels.addLabel')"
    size="md"
    @update:modelValue="$emit('update:modelValue', $event)"
  >
    <form @submit.prevent="handleSubmit" class="label-form">
      <div class="form-group">
        <label class="form-label">{{ t('labels.name') }} *</label>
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
            <ColorPalette v-model="formData.color" />
            <BaseInput
              v-model="formData.color"
              type="text"
              placeholder="#6366f1"
            />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('labels.icon') }}</label>
          <BaseInput
            v-model="formData.icon"
            type="text"
            placeholder="🏷️"
            maxlength="4"
          />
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
import ColorPalette from '@/components/shared/ColorPalette.vue'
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
    icon: props.label?.icon ?? '',
    description: props.label?.description ?? ''
  }),
  emit
)

const handleSubmit = () => {
  if (!formData.value.name.trim()) return
  emit('submit', { ...formData.value })
  isOpen.value = false
}
</script>
