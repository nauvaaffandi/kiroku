<template>
  <BaseModal
    v-model="isOpen"
    :title="t('currencies.addTitle')"
    size="full"
    closable
    @update:modelValue="emit('update:modelValue', $event)"
  >
    <div class="add-sheet">
      <div class="search-wrap">
        <BaseInput
          v-model="search"
          type="search"
          :placeholder="t('currencies.searchPlaceholder')"
          id="currency-search"
        />
      </div>

      <div v-if="filtered.length === 0" class="empty">
        <p>{{ t('currencies.noResults') }}</p>
      </div>

      <div v-else class="currency-list">
        <button
          v-for="c in filtered"
          :key="c.code"
          class="currency-list-item"
          :class="{ 'currency-list-item--picked': isPicked(c.code) }"
          @click="pickCurrency(c.code)"
        >
          <div class="symbol-avatar">{{ c.symbol }}</div>
          <div class="item-info">
            <div class="item-code">{{ c.code }}</div>
            <div class="item-name">{{ c.name }}</div>
          </div>
          <span v-if="isPicked(c.code)" class="picked-badge">
            {{ t('currencies.picked') }}
          </span>
        </button>
      </div>
    </div>

    <template #actions>
      <BaseButton type="button" variant="secondary" @click="emit('update:modelValue', false)">
        {{ t('common.cancel') }}
      </BaseButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ALL_CURRENCIES, type MasterCurrency } from '@/definitions/data/currencies'
import { BaseInput, BaseButton, BaseModal } from '@/components/ui'
import { useI18n } from '@/locales'

interface Props {
  modelValue: boolean
  pickedCodes: string[]
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  pick: [code: string]
}>()

const { t } = useI18n()

const isOpen = computed({
  get: () => props.modelValue,
  set: (val: boolean) => emit('update:modelValue', val),
})

const search = ref('')

const filtered = computed<MasterCurrency[]>(() => {
  const q = search.value.toUpperCase().trim()
  return ALL_CURRENCIES.filter((c) => {
    if (q && !c.code.includes(q) && !c.name.toUpperCase().includes(q)) return false
    return true
  })
})

const isPicked = (code: string) => props.pickedCodes.includes(code)

const pickCurrency = (code: string) => {
  emit('pick', code)
  emit('update:modelValue', false)
}
</script>

<style scoped>
@reference "tailwindcss";

.add-sheet {
  @apply flex flex-col gap-4;
}

.search-wrap {
  @apply flex-shrink-0;
}

.empty {
  @apply flex flex-col items-center justify-center py-16 text-center text-[var(--text-muted)];
}

.currency-list {
  @apply flex flex-col gap-1.5 overflow-y-auto max-h-[60vh];
}

.currency-list-item {
  @apply flex items-center justify-between gap-3 px-4 py-3.5 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-card)] cursor-pointer transition-colors hover:bg-[var(--bg-hover)] disabled:opacity-50 disabled:cursor-not-allowed;
}

.currency-list-item--picked {
  @apply bg-[var(--accent-light)] border-[var(--accent)];
}

.symbol-avatar {
  @apply flex items-center justify-center w-9 h-9 rounded-full text-[var(--text-inverse)] bg-[var(--accent)] font-semibold text-sm shrink-0;
}

.item-info {
  @apply flex-1 min-w-0;
}

.item-code {
  @apply text-sm font-semibold text-[var(--text-primary)] leading-tight;
}

.item-name {
  @apply text-xs text-[var(--text-muted)] leading-tight;
}

.picked-badge {
  @apply flex-shrink-0 px-2.5 py-1 rounded text-[10px] font-semibold bg-[var(--accent-light)] text-[var(--accent)] uppercase tracking-tighter;
}
</style>
