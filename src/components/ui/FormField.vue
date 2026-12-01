<template>
  <div class="form-field">
    <label v-if="label" class="form-field__label" :for="id" :class="{ error }">
      {{ label }}
      <span v-if="required" class="form-field__required">*</span>
    </label>
    <div class="form-field__control">
      <slot />
    </div>
    <div v-if="error" class="form-field__error">{{ error }}</div>
  </div>
</template>

<script setup lang="ts">
import { withDefaults } from 'vue'

interface Props {
  label?: string
  error?: string
  required?: boolean
  id?: string
}

const props = withDefaults(defineProps<Props>(), {
  required: false,
})
</script>

<style scoped>
@reference "tailwindcss";

.form-field {
  @apply flex flex-col gap-1.5;
}

.form-field__label {
  @apply text-xs font-medium text-[var(--text-secondary)];
}

.form-field__label.error {
  @apply text-[var(--error)];
}

.form-field__required {
  @apply text-[var(--error)];
}

.form-field__error {
  @apply m-0 text-[0.75rem] text-[var(--error)];
}
</style>
