<template>
  <div class="categories-page">
    <header class="page-header">
      <div>
        <h1>{{ t('categories.title') }}</h1>
        <p class="page-subtitle">{{ t('categories.subtitle') }}</p>
      </div>
      <BaseButton @click="openCreateModal">
        <Plus :size="20" stroke-width="1.75" aria-hidden="true" />
        {{ t('categories.addCategory') }}
      </BaseButton>
    </header>

    <CategoryFilters
      v-model="localFilters"
      :searchQuery="searchQuery"
      @change="handleFilterChange"
      @search="handleSearch"
    />

    <section class="parent-section">
      <header class="section-header">
        <h2>{{ t('categories.parentCategory') }}</h2>
      </header>

      <button
        v-for="parent in parents"
        :key="parent.id"
        class="category-parent-button"
        @click="() => goToSub(parent.name)"
        :aria-label="t('categories.parentCategory')"
        type="button"
      >
        <CategoryRow :category="parent" size="lg" />
      </button>

      <div v-if="parents.length === 0" class="empty-state">
        <p>{{ t('categories.noCategories') }}</p>
        <p class="empty-desc">{{ t('categories.noCategoriesDescription') }}</p>
      </div>
    </section>

    <CategoryFormModal
      v-model="showFormModal"
      :category="editingCategory"
      :parent="creatingChildParent"
      :parents="parents"
      @submit="handleFormSubmit"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { categoryRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useI18n } from '@/locales'
import type { Category, CategoryFilters as CategoryFiltersType } from '@/types'
import { CategoryRow, CategoryFormModal, CategoryFilters } from '@/views/categories/components'
import { BaseButton } from '@/components/ui'
import { Plus } from '@lucide/vue'
import { useLogger } from '@/composables'

const logger = useLogger()

const catRepo = useRepositoryProxy(categoryRepository, 'category')
const { t } = useI18n()
const router = useRouter()

const categories = ref<any[]>([])

const parents = computed(() => categories.value.filter(c => c.parent_id === null))

const showFormModal = ref(false)
const editingCategory = ref<Category | null>(null)
const creatingChildParent = ref<Category | null>(null)

const localFilters = ref<CategoryFiltersType>({
  q: '',
  archived: '',
  sort: 'sort_order',
  order: 'ASC'
})

const searchQuery = ref('')

let searchTimeout: ReturnType<typeof setTimeout>
watch(searchQuery, (value) => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    localFilters.value.q = value
    fetchCategories(1)
  }, 300)
})

const fetchCategories = async (page = 1) => {
  logger.info('[CategoriesView] fetching categories', { page })
  const rows = await catRepo.findAll()
  let list = rows.filter((c) => !c.archived)
  if (localFilters.value.q) {
    const q = localFilters.value.q.toLowerCase()
    list = list.filter((c) => c.name.toLowerCase().includes(q))
  }
  list.sort((a, b) => {
    const d = localFilters.value.order === 'DESC' ? -1 : 1
    return a.sort_order - b.sort_order === 0 ? 0 : (a.sort_order < b.sort_order ? -1 : 1) * d
  })
  categories.value = list
}

onMounted(() => {
  fetchCategories(1)
})

const handleFilterChange = () => {
  fetchCategories(1)
}

const handleSearch = (value: string) => {
  searchQuery.value = value
}

function goToSub(parentName: string) {
  router.push(`/categories/sub/${encodeURIComponent(parentName)}`)
}

const openCreateModal = () => {
  editingCategory.value = null
  creatingChildParent.value = null
  showFormModal.value = true
}

const handleFormSubmit = async (data: Partial<Category>) => {
  logger.debug('[CategoriesView] saving category', { data })
  const id = crypto.randomUUID()
  const node: Category = {
    id, parent_id: data.parent_id ?? null, parent_name: null, name: data.name ?? '',
    icon: data.icon ?? '', color: data.color ?? '', sort_order: data.sort_order ?? 0,
    depth: 0, path: '', children: [], archived: false, isDefault: false, userEdited: true,
    ...data
  } as Category
  await catRepo.create(node)

  showFormModal.value = false
  editingCategory.value = null
  creatingChildParent.value = null
  await fetchCategories(1)
}
</script>

<style scoped>
@reference "tailwindcss";

.categories-page {
  @apply px-4 py-6 w-full max-w-[480px] mx-auto;
}

.page-header {
  @apply flex justify-between items-start mb-6 gap-4;
}

.page-header h1 {
  @apply text-[20px] font-semibold m-0 text-[var(--text-primary)];
}

.page-subtitle {
  @apply text-sm mt-1 mb-0 text-[var(--text-muted)];
}

.parent-section {
  @apply mb-6;
}

.section-header {
  @apply mb-4 pb-3 border-b border-[var(--border-primary)];
}

.section-header h2 {
  @apply text-[16px] font-semibold m-0 text-[var(--text-primary)];
}

.category-parent-button {
  @apply block w-full bg-transparent border-0 cursor-pointer outline-none p-0 m-0 text-left focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-primary)] focus-visible:ring-[var(--accent)];
}

.empty-state {
  @apply text-center py-8 px-6 rounded-[14px] bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-primary)] border-dashed;
}

.empty-state p {
  @apply mb-2;
}

.empty-desc {
  @apply text-sm text-[var(--text-secondary)];
}
</style>
