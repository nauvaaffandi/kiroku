<template>
  <div class="category-row">
    <div class="category-row__lead">
      <div
        class="category-row__icon"
        :class="`category-row__icon--${size}`"
        :style="{ backgroundColor: category.color || 'var(--accent)' }"
      >
        <component
          v-if="category.isDefault && category.icon"
          :is="resolveIcon(category.icon)"
          :size="18"
          stroke-width="1.75"
          stroke="white"
          class="text-white"
          aria-hidden="true"
        />
        <Tag v-else :size="18" stroke-width="1.75" stroke="white" class="text-white" aria-hidden="true" />
      </div>
      <div class="category-row__info">
        <span class="category-row__name">{{ translate(category) }}</span>
        <span
          v-if="category.nature"
          class="category-row__nature"
          :class="`category-row__nature--${category.nature}`"
          >{{ nature }}</span
        >
      </div>
      <div v-if="category.archived" class="category-row__meta">
        <span class="category-row__chip">{{ t('categories.labelArchived') }}</span>
      </div>
    </div>
    <div v-if="$slots.actions" class="category-row__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, withDefaults } from 'vue'
import { Tag } from '@lucide/vue'
import { useI18n } from '@/locales'
import { useCategoryName } from '@/utils/categoryName'
import { CATEGORY_ICONS } from '@/widgets/category/category-icons'
import type { Category } from '@/types'

interface Props {
  category: Category & { _count?: number }
  size: 'sm' | 'lg'
}

const props = withDefaults(defineProps<Props>(), { size: 'sm' })

const { t } = useI18n()
const { translate } = useCategoryName()

const NATURE: Record<string, string> = {
  need: t('categories.natureNeed'),
  must: t('categories.natureMust'),
  want: t('categories.natureWant'),
}

const nature = computed(() => {
  if (!props.category.nature) return ''
  return NATURE[props.category.nature] ?? props.category.nature
})

const resolveIcon = (name: string) => {
  return CATEGORY_ICONS[name] ?? Tag
}
</script>

<style scoped>
@reference "tailwindcss";

.category-row {
  @apply flex items-center justify-between gap-6 min-h-[44px] w-full text-left bg-transparent border border-[var(--border-primary)] rounded-lg px-3 py-2 text-[var(--text-primary)] dark:text-[var(--text-primary)] dark:bg-zinc-800 hover:bg-[var(--bg-hover)] dark:hover:bg-[var(--bg-hover)] dark:border-[var(--border-primary)];
}

.category-row__lead {
  @apply flex flex-1 items-center gap-2 min-w-0;
}

.category-row__icon--sm {
  @apply flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm;
}

.category-row__icon--lg {
  @apply flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-base text-[var(--text-inverse)] dark:text-[var(--text-inverse)];
}

.category-row__info {
  @apply flex flex-col gap-1 flex-1 min-w-0;
}

.category-row__name {
  @apply truncate text-sm font-semibold leading-snug text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.category-row__meta {
  @apply flex flex-wrap items-center gap-1 mt-0.5;
}

.category-row__chip {
  @apply inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.75rem] font-medium leading-none text-[var(--text-muted)] dark:text-[var(--text-muted)];
}

.category-row__chip.archived {
  @apply bg-[var(--warning-light)] text-[var(--warning)] dark:bg-[var(--warning-light)] dark:text-[var(--warning)];
}

.category-row__actions {
  @apply flex-shrink-0;
}

.category-row__nature {
  @apply inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-extrabold leading-none uppercase tracking-tighter self-start text-white/90 dark:text-white/90;
}

.category-row__nature--need {
  @apply bg-emerald-400 text-white/90 dark:bg-emerald-400 dark:text-white/90;
}

.category-row__nature--must {
  @apply bg-orange-400 text-white/90 dark:bg-orange-400 dark:text-white/90;
}

.category-row__nature--want {
  @apply bg-fuchsia-400 text-white/90 dark:bg-fuchsia-400 dark:text-white/90;
}
</style>
