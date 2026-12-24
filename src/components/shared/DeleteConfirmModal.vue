<template>
  <BaseModal
    v-model="isOpen"
    :title="title"
    size="sm"
    @update:modelValue="emit('update:modelValue', $event)"
  >
    <div class="confirm-body">
      <p class="confirm-message" v-if="message">{{ message }}</p>
    </div>
    <template #actions>
      <BaseButton
        type="button"
        variant="secondary"
        @click="emit('update:modelValue', false)"
      >
        {{ cancelText }}
      </BaseButton>
      <BaseButton
        type="button"
        :variant="confirmVariant || 'danger'"
        :loading="loading"
        @click="emit('confirm')"
      >
        {{ confirmText }}
      </BaseButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { BaseModal } from '@/components/ui'

interface Props {
  modelValue: boolean
  title?: string
  message?: string
  confirmText?: string
  cancelText?: string
  confirmVariant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'link'
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  title: 'Confirm Delete',
  message: '',
  confirmText: 'Delete',
  cancelText: 'Cancel',
  confirmVariant: 'danger',
  loading: false
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: []
}>()

const isOpen = props.modelValue
</script>

<style scoped>
@reference "tailwindcss";

.confirm-body {
  @apply flex flex-col gap-2;
}

.confirm-message {
  @apply text-sm text-[var(--text-primary)] m-0 leading-relaxed;
}
</style>
