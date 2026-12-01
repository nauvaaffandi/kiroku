<template>
  <BaseModal
    v-model="isOpen"
    :title="modalTitle"
    size="lg"
    @update:modelValue="$emit('update:modelValue', $event)"
  >
    <form @submit.prevent="handleSubmit" class="category-form">
      <div class="form-group">
        <label class="form-label">{{ t('categories.labelName') }}</label>
        <BaseInput
          v-model="formData.name"
          type="text"
          required
          :placeholder="t('categories.placeholderName')"
        />
      </div>
      <div class="form-group">
        <label class="form-label">{{ t('categories.labelParent') }}</label>
        <BaseSelect
          v-model="formData.parent_id"
          :options="parentOptions"
          placeholder="No parent (root category)"
        />
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">{{ t('categories.labelIcon') }}</label>
          <BaseInput
            v-model="formData.icon"
            type="text"
            :placeholder="t('categories.placeholderIcon')"
            maxlength="4"
          />
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('categories.labelColor') }}</label>
          <ColorPalette v-model="formData.color" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">{{ t('categories.labelSortOrder') }}</label>
        <BaseInput
          v-model="formData.sort_order"
          type="number"
          :min="0"
          :placeholder="t('categories.placeholderSortOrder')"
        />
      </div>
      <div class="form-group form-checkbox">
        <label class="form-label">{{ t('categories.labelArchived') }}</label>
        <input
          v-model="formData.archived"
          type="checkbox"
          class="form-checkbox-input"
        />
      </div>
      <div class="modal-actions">
        <BaseButton type="button" variant="secondary" @click="isOpen = false">
          {{ t('common.cancel') }}
        </BaseButton>
        <BaseButton type="submit">{{ submitLabel }}</BaseButton>
      </div>
    </form>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, withDefaults } from 'vue'
import { BaseModal, BaseInput, BaseSelect, BaseButton } from '@/components/ui'
import ColorPalette from '@/components/shared/ColorPalette.vue'
import { useI18n } from '@/locales'
import { useFormModal } from '@/composables'
import type { Category } from '@/types'

interface Props {
  modelValue: boolean
  category?: Category | null
  parent?: Category | null
  parents?: Category[]
}

const props = withDefaults(defineProps<Props>(), {
  parents: () => []
})
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [data: Partial<Category>]
}>()

const { t } = useI18n()

const isEditing = computed(() => !!props.category)
const isChild = computed(() => !!props.parent && !props.category)

const modalTitle = computed(() => {
  if (isEditing.value) return t('categories.formTitleEdit')
  if (isChild.value) return t('categories.formTitleChild')
  return t('categories.formTitleCreate')
})

const submitLabel = computed(() => {
  if (isEditing.value) return t('common.save')
  if (isChild.value) return t('categories.btnCreateSubcategory')
  return t('categories.btnCreateCategory')
})

interface FormData {
  name: string
  parent_id: string
  icon: string
  color: string
  sort_order: string
  archived: boolean
}

const { isOpen, formData } = useFormModal<FormData>(
  () => props.modelValue,
  () => {
    if (props.category) {
      return {
        name: props.category.name,
        parent_id: props.category.parent_id || '',
        icon: props.category.icon || '',
        color: props.category.color || '#2563eb',
        sort_order: String(props.category.sort_order || 0),
        archived: props.category.archived || false
      }
    }
    return {
      name: '',
      parent_id: props.parent?.id || '',
      icon: '',
      color: '#2563eb',
      sort_order: '0',
      archived: false
    }
  },
  emit
)

const parentOptions = computed(() => {
  const list = props.parents || []
  return list
    .filter((p) => !props.category || p.id !== props.category.id)
    .map((p) => ({ value: p.id, label: p.name }))
})

const handleSubmit = () => {
  emit('submit', {
    name: formData.value.name,
    parent_id: formData.value.parent_id || null,
    icon: formData.value.icon,
    color: formData.value.color,
    sort_order: Number(formData.value.sort_order),
    archived: formData.value.archived
  })
  isOpen.value = false
}
</script>
