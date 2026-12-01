<template>
  <div class="category-child-row">
    <div class="child-main">
      <div class="child-lead">
        <div class="child-icon" :style="{ backgroundColor: category.color || 'var(--accent)' }">
          <span v-if="category.icon">{{ category.icon }}</span>
          <Tag v-else :size="18" />
        </div>
        <div class="child-info">
          <span class="child-name">{{ translate(category) }}</span>
          <span v-if="category.kind" class="kind-badge" :class="'kind-' + category.kind">{{ kindLabel }}</span>
        </div>
        <div class="child-meta" v-if="category.archived">
          <span class="meta-chip archived">{{ t('categories.labelArchived') }}</span>
        </div>
      </div>
      <CrudActions
        :record="category"
        :record-id="category.id"
        :edit-label="t('categories.edit')"
        :delete-label="t('categories.delete')"
        @edit="$emit('edit', $event)"
        @delete="$emit('delete', $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, withDefaults } from 'vue'
import { CrudActions } from '@/components/ui'
import { useI18n } from '@/locales'
import { useCategoryName } from '@/utils/categoryName'
import type { Category } from '@/types'

interface Props {
  category: Category & { _count?: number }
}

interface Emits {
  edit: [category: Category]
  delete: [id: string]
}

const props = withDefaults(defineProps<Props>(), {})

const emit = defineEmits<Emits>()

const { t } = useI18n()
const { translate } = useCategoryName()

const KIND_LABELS: Record<string, string> = {
  must: t('categories.kindMust'),
  have: t('categories.kindHave'),
  want: t('categories.kindWant'),
}

const kindLabel = computed(() => {
  if (!props.category.kind) return ''
  return KIND_LABELS[props.category.kind] ?? props.category.kind
})
</script>

<style scoped>
@reference "tailwindcss";

.category-child-row {
  @apply border border-transparent rounded-xl mb-1.5 hover:bg-[var(--bg-hover)] hover:border-[var(--border-secondary)];
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.child-main {
  @apply flex items-center gap-3 min-h-[44px] px-3 py-2;
}

.child-lead {
  @apply flex flex-1 items-center gap-2 min-w-0;
}

.child-icon {
  @apply flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm;
}

.child-info {
  @apply flex-1 min-w-0;
}

.child-name {
  @apply truncate text-sm font-semibold leading-snug text-[var(--text-primary)];
}

.child-meta {
  @apply flex flex-wrap items-center gap-1 mt-0.5;
}

.meta-chip {
  @apply inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.75rem] font-medium leading-none text-[var(--text-muted)];
}

.meta-chip.archived {
  @apply bg-[var(--warning-light)] text-[var(--warning)];
}

.kind-badge {
  @apply inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-semibold leading-none uppercase tracking-tighter text-[var(--text-primary)];
}

.kind-badge.kind-must {
  @apply bg-[var(--error-light)];
}

.kind-badge.kind-have {
  @apply bg-[var(--warning-light)];
}

.kind-badge.kind-want {
  @apply bg-[var(--info-light)];
}
</style>