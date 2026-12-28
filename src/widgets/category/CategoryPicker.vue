<template>
<Teleport to="body">
  <div class="picker" role="dialog" aria-modal="true" :aria-label="t('categories.allCategories')">
    <nav class="navbar">
      <button
        type="button"
        class="nav-btn"
        @click="onBack"
        :aria-label="t('common.back')"
      >
        <ChevronLeft :size="20" stroke-width="1.75" aria-hidden="true" />
      </button>
      <div class="flex-1 flex items-center justify-center">
        <div v-if="isSearching" class="search-wrap flex-1 max-w-[220px] items-center">
          <input
            ref="searchInputRef"
            v-model="searchQuery"
            type="text"
            class="search-input flex-1"
            :placeholder="t('common.search')"
            :aria-label="t('common.search')"
          />
        </div>
        <div v-else class="nav-title">{{ t('common.selectCategory') }}</div>
      </div>
      <div v-if="!isSearching" class="nav-actions flex items-center gap-2">
        <button
          type="button"
          class="nav-btn"
          @click="startSearch"
          :aria-label="t('common.search')"
        >
          <Search :size="20" stroke-width="1.75" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="nav-btn"
          @click="onEdit"
          :aria-label="t('common.edit')"
        >
          <Pencil :size="20" stroke-width="1.75" aria-hidden="true" />
        </button>
      </div>
    </nav>

    <div class="content">
      <!-- Most frequent categories strip (horizontal swipe, 4 per slide) -->
      <section
        v-if="!hasQuery && mostFrequent.length > 0"
        class="section-mf"
      >
        <header class="section-head">
          <h2 class="section-title p-2">{{ t('categories.mostFrequent') }}</h2>
          <div v-if="mfSlides.length > 1" class="mf-dots">
            <button
              v-for="(_, slideIndex) in mfSlides.length"
              :key="slideIndex"
              class="mf-dot"
              :class="{ 'mf-dot-active': mfCurrent === slideIndex }"
              @click="mfCurrent = slideIndex"
              :aria-label="`${t('categories.slide')} ${slideIndex + 1}`"
            ></button>
          </div>
        </header>
        <div ref="mfTrackRef" class="mf-track" :style="mfTrackStyle">
          <div
            v-for="(slide, i) in mfSlides"
            :key="i"
            class="mf-slide"
            :style="{ width: mfSlideWidth }"
          >
            <button
              v-for="cat in slide"
              :key="cat.id"
              class="row"
              type="button"
              @click="selectCategory(cat)"
              :aria-label="translate(cat)"
            >
              <div
                class="row-icon"
                :style="{ backgroundColor: cat.color || 'var(--accent)' }"
              >
                <component
                  v-if="cat.icon"
                  :is="resolveIcon(cat.icon)"
                  :size="18"
                  stroke-width="1.75"
                  stroke="white"
                  class="text-white"
                  aria-hidden="true"
                />
                <Tag v-else :size="18" stroke-width="1.75" stroke="white" class="text-white" aria-hidden="true" />
              </div>
              <div class="row-body flex-1 min-w-0">
                <span class="row-name truncate">{{ translate(cat) }}</span>
              </div>
            </button>
          </div>
        </div>
      </section>

      <div class="slide-container">
        <section class="section section-search" v-if="hasQuery && filtered.length > 0">
        <header class="section-head">
          <h2 class="section-title p-2">{{ t('common.search') }}</h2>
        </header>
        <div class="list">
          <button
            v-for="cat in filtered"
            :key="cat.id"
            class="row"
            type="button"
            @click="selectCategory(cat)"
            :aria-label="translate(cat)"
          >
            <div
              class="row-icon"
              :style="{ backgroundColor: cat.color || 'var(--accent)' }"
            >
              <component
                v-if="cat.icon"
                :is="resolveIcon(cat.icon)"
                :size="18"
                stroke-width="1.75"
                stroke="white"
                class="text-white"
                aria-hidden="true"
              />
              <Tag v-else :size="18" stroke-width="1.75" stroke="white" class="text-white" aria-hidden="true" />
            </div>
            <div class="row-body flex-1 min-w-0">
              <span class="row-name">{{ translate(cat) }}</span>
            </div>
          </button>
        </div>
      </section>

      <section class="section section-search" v-if="hasQuery && filtered.length === 0">
        <header class="section-head">
          <h2 class="section-title p-2">{{ t('common.search') }}</h2>
        </header>
        <div class="list">
          <div class="empty">
            <p>{{ t('categories.noCategories') }}</p>
          </div>
        </div>
      </section>

      <section
        v-if="!hasQuery"
        class="section section-parents"
        :class="{ '-translate-x-full': slideDir === 'left' }"
      >
        <header class="section-head">
          <h2 class="section-title p-2">{{ t('categories.allCategories') }}</h2>
        </header>
        <div class="list">
          <button
            v-for="parent in parents"
            :key="parent.id"
            class="row parent-row"
            :class="{ 'row-selected': isSelected(parent.id) }"
            type="button"
            @click="() => handleParentClick(parent)"
            :aria-label="translate(parent)"
          >
            <div
              class="row-icon"
              :style="{ backgroundColor: parent.color || 'var(--accent)' }"
            >
              <component
                v-if="parent.icon"
                :is="resolveIcon(parent.icon)"
                :size="18"
                stroke-width="1.75"
                stroke="white"
                class="text-white"
                aria-hidden="true"
              />
              <Tag v-else :size="18" stroke-width="1.75" stroke="white" class="text-white" aria-hidden="true" />
            </div>
            <div class="row-body flex-1 min-w-0">
              <span class="row-name">{{ translate(parent) }}</span>
            </div>
          </button>
          <div v-if="parents.length === 0" class="empty">
            <p>{{ t('categories.noCategories') }}</p>
          </div>
        </div>
      </section>

      <section
        v-if="!hasQuery"
        class="section section-subs"
        :class="{ 'translate-x-0': slideDir === 'left', 'translate-x-full': slideDir === 'right' }"
      >
        <!-- Section: general (parent itu sendiri, selectable) -->
        <header v-if="selectedParent" class="section-head">
          <h2 class="section-title p-2">{{ t('categories.general') }}</h2>
        </header>
        <div v-if="selectedParent" class="list">
          <button
            class="row"
            type="button"
            @click="selectCategory(selectedParent)"
            :aria-label="translate(selectedParent)"
          >
            <div
              class="row-icon"
              :style="{ backgroundColor: selectedParent.color || 'var(--accent)' }"
            >
              <component
                v-if="selectedParent.icon"
                :is="resolveIcon(selectedParent.icon)"
                :size="18"
                stroke-width="1.75"
                stroke="white"
                class="text-white"
                aria-hidden="true"
              />
              <Tag v-else :size="18" stroke-width="1.75" stroke="white" class="text-white" aria-hidden="true" />
            </div>
            <div class="row-body flex-1 min-w-0">
              <span class="row-name">{{ translate(selectedParent) }}</span>
            </div>
          </button>
        </div>

        <!-- Section: Sub Categories -->
        <header v-if="selectedParent" class="section-head">
          <h2 class="section-title p-2">{{ t('categories.subCategories') }}</h2>
        </header>
        <div v-if="selectedParent" class="list">
          <button
            v-for="sub in subs"
            :key="sub.id"
            class="row sub-row"
            :class="{ 'row-selected': isSelected(sub.id) }"
            type="button"
            @click="selectCategory(sub)"
            :aria-label="translate(sub)"
          >
            <div
              class="row-icon"
              :style="{ backgroundColor: sub.color || 'var(--accent)' }"
            >
              <component
                v-if="sub.icon"
                :is="resolveIcon(sub.icon)"
                :size="18"
                stroke-width="1.75"
                stroke="white"
                class="text-white"
                aria-hidden="true"
              />
              <Tag v-else :size="18" stroke-width="1.75" stroke="white" class="text-white" aria-hidden="true" />
            </div>
            <div class="row-body flex-1 min-w-0">
              <span class="row-name">{{ translate(sub) }}</span>
            </div>
          </button>
          <div v-if="subs.length === 0" class="empty">
            <p>{{ t('categories.noCategories') }}</p>
          </div>
        </div>
      </section>
      </div>
    </div>
  </div>
</Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, withDefaults, onMounted, ref } from 'vue'
import { categoryRepository, transactionRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useI18n } from '@/locales'
import { useLogger } from '@/composables/useLogger'
import { useCategoryName } from '@/utils/categoryName'
import type { Category } from '@/types'
import type { Transaction } from '@/types/transaction'
import { ChevronLeft, Pencil, Search, Tag } from '@lucide/vue'
import { useSwipe } from '@vueuse/core'
import { CATEGORY_ICONS } from './category-icons'

interface Props {
  modelValue: string
  categories?: Category[]
}

const props = withDefaults(defineProps<Props>(), {
  categories: undefined
})

const emit = defineEmits<{
  'update:modelValue': [id: string]
  close: []
  edit: []
}>()

const logger = useLogger()
const catRepo = useRepositoryProxy(categoryRepository, 'category')
const txRepo = useRepositoryProxy(transactionRepository, 'transaction')
const { t } = useI18n()
const { translate } = useCategoryName()

const categories = ref<Category[]>([])
const transactions = ref<Transaction[]>([])
const selectedParent = ref<Category | null>(null)
const slideDir = ref<'left' | 'right'>('right')
const searchQuery = ref('')
const searchInputRef = ref<HTMLInputElement | null>(null)
const isSearching = ref(false)
const mfCurrent = ref(0)
const mfTrackRef = ref<HTMLElement | null>(null)

const MF_PER_SLIDE = 4

useSwipe(mfTrackRef, {
  onSwipeEnd: (_e, direction) => {
    const n = mfSlides.value.length
    if (n <= 1) return
    if (direction === 'left' && mfCurrent.value < n - 1) mfCurrent.value += 1
    else if (direction === 'right' && mfCurrent.value > 0) mfCurrent.value -= 1
  },
})

const hasQuery = computed(() => searchQuery.value.trim().length > 0)

const filtered = computed(() => {
  if (!hasQuery.value) return []
  const q = searchQuery.value.trim().toLowerCase()
  return categories.value.filter(
    (c) => !c.archived && c.name.toLowerCase().includes(q)
  )
})

onMounted(async () => {
  const provided = props.categories ?? []
  logger.info('[CategoryPicker] mounting', { providedCount: provided.length })
  if (provided.length > 0) {
    categories.value = provided.filter((c) => !c.archived)
    logger.debug('[CategoryPicker] using provided categories', { count: categories.value.length })
  } else {
    const rows = await catRepo.findAll()
    logger.debug('[CategoryPicker] categories fetched', { count: rows.length })
    categories.value = rows.filter((c) => !c.archived)
    logger.info('[CategoryPicker] categories loaded', { count: categories.value.length })
  }

  try {
    const rows = await txRepo.findAll()
    logger.debug('[CategoryPicker] transactions fetched', { count: rows.length })
    transactions.value = rows.filter((t) => !(t as unknown as { deleted?: boolean }).deleted && !!t.category_id)
    logger.info('[CategoryPicker] transactions loaded', { count: transactions.value.length })
  } catch (error) {
    logger.error('[CategoryPicker] failed to fetch transactions', error)
  }
})

const parents = computed(() => categories.value.filter((c) => c.parent_id === null))

const subs = computed(() => {
  if (!selectedParent.value) return []
  return categories.value.filter((c) => c.parent_id === selectedParent.value!.id)
})

const mostFrequent = computed(() => {
  const counts = new Map<string, number>()
  for (const t of transactions.value) {
    if (!t.category_id) continue
    counts.set(t.category_id, (counts.get(t.category_id) ?? 0) + 1)
  }
  const ordered = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id)
  return categories.value.filter((c) => ordered.includes(c.id)).sort((a, b) => ordered.indexOf(a.id) - ordered.indexOf(b.id))
})

const mfSlides = computed(() => chunk(mostFrequent.value, MF_PER_SLIDE))

const mfTrackStyle = computed(() => {
  const n = mfSlides.value.length
  if (n === 0) return {}
  return {
    width: `${n * 100}%`,
    transform: `translateX(-${(mfCurrent.value * 100) / n}%)`,
  }
})

const mfSlideWidth = computed(() => {
  const n = mfSlides.value.length
  if (n === 0) return '100%'
  return `${100 / n}%`
})

const parentChildCount = (id: string) => categories.value.filter((c) => c.parent_id === id).length

const resolveIcon = (name: string) => {
  return CATEGORY_ICONS[name] ?? Tag
}

const chunk = <T,>(array: T[], size: number): T[][] => {
  const out: T[][] = []
  for (let i = 0; i < array.length; i += size) out.push(array.slice(i, i + size))
  return out
}

const hasChildren = (id: string) => parentChildCount(id) > 0

const isSelected = (id: string) => id === props.modelValue

const handleParentClick = (parent: Category) => {
  if (hasChildren(parent.id)) {
    selectedParent.value = parent
    slideDir.value = 'left'
  } else {
    selectCategory(parent)
  }
}

const clearSelection = () => {
  slideDir.value = 'right'
  selectedParent.value = null
}

const selectCategory = (category: Category) => {
  logger.info('[CategoryPicker] category selected', { id: category.id })
  emit('update:modelValue', category.id)
}

const startSearch = () => {
  isSearching.value = true
  searchQuery.value = ''
  nextTick(() => {
    searchInputRef.value?.focus()
  })
}

const onBack = () => {
  if (isSearching.value) {
    isSearching.value = false
    searchQuery.value = ''
    return
  }
  if (selectedParent.value) {
    clearSelection()
  } else {
    emit('close')
  }
}

const onEdit = () => {
  emit('edit')
}
</script>

<style scoped>
@reference "tailwindcss";

.picker {
  @apply fixed top-0 left-0 w-screen h-[100dvh] z-[500] outline-none box-border flex flex-col bg-[var(--bg-card)] dark:bg-[var(--bg-card)] text-[var(--text-primary)] dark:text-[var(--text-primary)] opacity-0 overflow-hidden animate-[pickerScaleIn_240ms_cubic-bezier(0.2,0,0,1)_forwards];
  padding: max(1rem, env(safe-area-inset-top)) 0 max(1rem, env(safe-area-inset-bottom)) 0;
}

@keyframes pickerScaleIn {
  from {
    opacity: 0;
    transform: scale(0.01);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .picker {
    @apply animate-none opacity-100 scale-100;
  }
}

.content {
  @apply flex-1 relative overflow-hidden flex flex-col;
}

.slide-container {
  @apply flex-1 relative overflow-hidden;
}

.section-mf {
  @apply flex-shrink-0 bg-[var(--bg-card)] dark:bg-[var(--bg-card)] border-b border-[var(--border-primary)] dark:border-[var(--border-primary)];
}

.mf-dots {
  @apply flex items-center gap-1.5;
}

.mf-dot {
  @apply w-2 h-2 rounded-full bg-[var(--text-secondary)] dark:bg-[var(--text-secondary)] opacity-50 dark:opacity-50 transition-colors;
}

.mf-dot.mf-dot-active {
  @apply bg-[var(--accent)] dark:bg-[var(--accent)] opacity-100 dark:opacity-100;
}

.mf-track {
  @apply flex transition-transform duration-300 ease-out;
}

.mf-slide {
  @apply flex flex-col gap-2 p-3;
}

.navbar {
  @apply flex justify-between items-center py-3 border-b border-[var(--border-primary)] dark:border-[var(--border-primary)];
}

.nav-btn {
  @apply w-[44px] h-[44px] rounded-[10px] flex items-center justify-center flex-shrink-0 border-0 cursor-pointer p-0 bg-transparent text-[var(--text-primary)] dark:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] dark:hover:bg-[var(--bg-hover)] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:rounded-[10px] focus-visible:ring-offset-[var(--bg-primary)] focus-visible:ring-[var(--accent)];
}

.nav-title {
  @apply text-[16px] font-semibold leading-snug text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.nav-actions {
  @apply flex items-center gap-2;
}

.search-wrap {
  @apply flex items-center gap-2;
}

.search-icon {
  @apply flex-shrink-0 text-white dark:text-white;
}

.search-input {
  @apply flex-1 bg-transparent border-0 outline-none text-base text-[var(--text-primary)] dark:text-[var(--text-primary)] placeholder-[var(--text-secondary)] dark:placeholder-[var(--text-secondary)];
}

.section {
  @apply absolute top-0 left-0 w-full h-full overflow-y-auto transition-transform duration-300 ease-out;
}

.section-head {
  @apply flex justify-between items-center;
}

.section-title {
  @apply text-[16px] text-white/65 dark:text-white/65 font-extrabold m-0 leading-snug;
}

.back-link {
  @apply inline-flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] dark:text-[var(--text-secondary)] hover:text-[var(--text-primary)] dark:hover:text-[var(--text-primary)] border-0 cursor-pointer bg-transparent p-0;
}

.list {
  @apply space-y-1;
}

.row {
  @apply flex items-center justify-between gap-6 min-h-[44px] w-full text-left bg-transparent border border-[var(--border-primary)] cursor-pointer outline-none px-3 py-2 text-[var(--text-primary)] dark:text-[var(--text-primary)] dark:bg-zinc-800 hover:bg-[var(--bg-hover)] dark:hover:bg-[var(--bg-hover)] dark:border-[var(--border-primary)] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:rounded-[10px] focus-visible:ring-offset-[var(--bg-primary)] focus-visible:ring-[var(--accent)];
}

.row-selected {
  @apply bg-[var(--bg-hover)] dark:bg-[var(--bg-hover)];
}

.row-icon {
  @apply flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-base text-[var(--text-inverse)] dark:text-[var(--text-inverse)];
}

.row-body {
  @apply flex-1 min-w-0;
}

.row-name {
  @apply truncate text-base font-semibold leading-snug text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.empty {
  @apply text-center py-8 px-6 rounded-[14px] bg-[var(--bg-card)] dark:bg-[var(--bg-card)] border border-[var(--border-primary)] dark:border-[var(--border-primary)] border-dashed text-[var(--text-secondary)] dark:text-[var(--text-secondary)];
}

.empty p {
  @apply mb-0;
}
</style>
