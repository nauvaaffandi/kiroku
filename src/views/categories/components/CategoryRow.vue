<template>
  <div class="category-row">
    <button
      v-if="mode === 'parent'"
      class="parent-main"
      @click="emit('select', category)"
      :aria-label="t('categories.parentCategory')"
      type="button"
    >
      <div class="parent-icon" :style="{ backgroundColor: category.color || 'var(--accent)' }">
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
      <div class="parent-body">
        <span class="parent-name">{{ translate(category) }}</span>
        <span
          v-if="category.nature"
          class="nature-badge self-start"
          :class="'nature-' + category.nature"
          >{{ nature }}</span
        >
      </div>
    </button>

    <div v-else class="child-main">
      <div class="child-lead">
        <div class="child-icon" :style="{ backgroundColor: category.color || 'var(--accent)' }">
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
        <div class="child-info">
          <span class="child-name">{{ translate(category) }}</span>
          <span
            v-if="category.nature"
            class="nature-badge"
            :class="'nature-' + category.nature"
            >{{ nature }}</span
          >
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
        @edit="emit('edit', category)"
        @delete="emit('delete', category.id)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, withDefaults } from 'vue'
import { CrudActions } from '@/components/ui'
import { Tag } from '@lucide/vue'
import { useI18n } from '@/locales'
import { useCategoryName } from '@/utils/categoryName'
import { CATEGORY_ICONS } from '@/widgets/category/category-icons'
import type { Category } from '@/types'

interface Props {
  category: Category & { _count?: number }
  mode: 'parent' | 'child'
}

interface Emits {
  select: [category: Category]
  edit: [category: Category]
  delete: [id: string]
}

const props = withDefaults(defineProps<Props>(), { mode: 'child' })

const emit = defineEmits<Emits>()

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
  @apply mb-1 border border-transparent rounded-lg hover:border-[var(--border-secondary)] transition-colors duration-150 ease-out;
}

.parent-main,
.child-main {
  @apply flex items-center justify-between gap-6 min-h-[44px] w-full text-left bg-transparent border border-[var(--border-primary)] rounded-lg cursor-pointer outline-none px-3 py-2 text-[var(--text-primary)] dark:text-[var(--text-primary)] dark:bg-zinc-800 hover:bg-[var(--bg-hover)] dark:hover:bg-[var(--bg-hover)] dark:border-[var(--border-primary)] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-primary)] focus-visible:ring-[var(--accent)];
}

.parent-icon {
  @apply flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-base text-[var(--text-inverse)] dark:text-[var(--text-inverse)];
}

.parent-body {
  @apply flex flex-col gap-1 flex-1 min-w-0;
}

.parent-name {
  @apply truncate text-base font-semibold leading-snug text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.child-lead {
  @apply flex flex-1 items-center gap-2 min-w-0;
}

.child-icon {
  @apply flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm;
}

.child-info {
  @apply flex flex-col gap-1 flex-1 min-w-0;
}

.child-name {
  @apply truncate text-sm font-semibold leading-snug text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.child-meta {
  @apply flex flex-wrap items-center gap-1 mt-0.5;
}

.meta-chip {
  @apply inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.75rem] font-medium leading-none text-[var(--text-muted)] dark:text-[var(--text-muted)];
}

.meta-chip.archived {
  @apply bg-[var(--warning-light)] text-[var(--warning)] dark:bg-[var(--warning-light)] dark:text-[var(--warning)];
}

.nature-badge {
  @apply inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-extrabold leading-none uppercase tracking-tighter self-start text-white/90 dark:text-white/90;
}

.nature-badge.nature-need {
  @apply bg-emerald-400 text-white/90 dark:bg-emerald-400 dark:text-white/90;
}

.nature-badge.nature-must {
  @apply bg-orange-400 text-white/90 dark:bg-orange-400 dark:text-white/90;
}

.nature-badge.nature-want {
  @apply bg-fuchsia-400 text-white/90 dark:bg-fuchsia-400 dark:text-white/90;
}
</style>
