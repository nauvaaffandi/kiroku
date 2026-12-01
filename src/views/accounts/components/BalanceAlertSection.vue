<template>
  <div class="balance-alert-section">
    <div class="section-label">{{ labelBalanceAlert }}</div>

    <div class="form-toggle-row">
      <input
        :checked="notifyMinimumBalance"
        type="checkbox"
        id="notifyMinimumBalance"
        class="toggle-checkbox"
        @change="emit('update:notifyMinimumBalance', ($event.target as HTMLInputElement).checked)"
      />
      <label class="toggle-label" for="notifyMinimumBalance">{{ labelNotifyMinimumBalance }}</label>
    </div>

    <div v-if="notifyMinimumBalance" class="form-group">
      <label class="form-label">{{ labelMinimumBalance }}</label>
      <div class="input-wrapper">
        <BaseInput
          :model-value="minimumBalance"
          type="number"
          :placeholder="placeholderMinimumBalance"
          id="minimumBalance"
          @update:model-value="emit('update:minimumBalance', $event)"
        />
      </div>
    </div>

    <div class="form-toggle-row">
      <input
        :checked="notifyMaximumBalance"
        type="checkbox"
        id="notifyMaximumBalance"
        class="toggle-checkbox"
        @change="emit('update:notifyMaximumBalance', ($event.target as HTMLInputElement).checked)"
      />
      <label class="toggle-label" for="notifyMaximumBalance">{{ labelNotifyMaximumBalance }}</label>
    </div>

    <div v-if="notifyMaximumBalance" class="form-group">
      <label class="form-label">{{ labelMaximumBalance }}</label>
      <div class="input-wrapper">
        <BaseInput
          :model-value="maximumBalance"
          type="number"
          :placeholder="placeholderMaximumBalance"
          id="maximumBalance"
          @update:model-value="emit('update:maximumBalance', $event)"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { BaseInput } from '@/components/ui'

interface Props {
  labelBalanceAlert: string
  labelNotifyMinimumBalance: string
  labelMinimumBalance: string
  placeholderMinimumBalance: string
  labelNotifyMaximumBalance: string
  labelMaximumBalance: string
  placeholderMaximumBalance: string
  notifyMinimumBalance: boolean
  notifyMaximumBalance: boolean
  minimumBalance: string
  maximumBalance: string
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:notifyMinimumBalance': [boolean]
  'update:notifyMaximumBalance': [boolean]
  'update:minimumBalance': [string]
  'update:maximumBalance': [string]
}>()
</script>

<style scoped>
@reference "tailwindcss";

.balance-alert-section {
  @apply flex flex-col gap-3 pt-4 border-t border-[var(--border-primary)] mt-4;
}

.section-label {
  @apply text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider;
}

.form-toggle-row {
  @apply flex items-center gap-3;
}

.form-group {
  @apply flex flex-col gap-1.5;
}

.form-label {
  @apply text-xs font-medium text-[var(--text-secondary)];
}

.toggle-checkbox {
  @apply shrink-0;
}

.toggle-label {
  @apply text-sm text-[var(--text-primary)];
}

.input-wrapper {
  @apply relative;
}
</style>
