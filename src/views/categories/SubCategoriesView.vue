<template>
  <div class="sub-categories-page">
    <header class="page-header">
      <button class="back-button" @click="goBack" :aria-label="t('common.back')">
        <ChevronLeft :size="20" stroke-width="1.75" aria-hidden="true" />
      </button>
    </header>

    <section class="parent-action-bar">
      <h1 class="parent-title">{{ t('categories.subcategoriesTitle', { name: parentName }) }}</h1>
      <div class="parent-actions">
        <BaseButton size="sm" @click="openCreateModal">
          <Plus :size="16" stroke-width="1.75" aria-hidden="true" />
          {{ t('categories.addChild') }}
        </BaseButton>
        <button type="button" class="action-btn" @click="handleEdit(parentCategory!)" :aria-label="t('categories.edit')">
          <Pencil :size="16" stroke-width="1.75" aria-hidden="true" />
        </button>
        <button type="button" class="action-btn danger" @click="handleDelete(parentCategory!.id)" :aria-label="t('categories.delete')">
          <Trash2 :size="16" stroke-width="1.75" aria-hidden="true" />
        </button>
      </div>
    </section>

    <div class="sub-categories-list">
      <CategoryRow
        v-for="sub in subs"
        :key="sub.id"
        :category="sub"
        size="sm"
      >
        <template #actions>
          <CrudActions
            :record="sub"
            :record-id="sub.id"
            :edit-label="t('categories.edit')"
            :delete-label="t('categories.delete')"
            @edit="handleEdit"
            @delete="handleDelete"
          />
        </template>
      </CategoryRow>

      <div v-if="subs.length === 0" class="empty-state">
        <p>{{ t('categories.noCategories') }}</p>
        <p class="empty-desc">{{ t('categories.noCategoriesDescription') }}</p>
        <BaseButton size="sm" @click="openCreateModal">
          {{ t('categories.addChild') }}
        </BaseButton>
      </div>
    </div>

    <CategoryFormModal
      v-model="showFormModal"
      :category="editingCategory"
      :parent="parentCategory"
      :parents="parents"
      @submit="handleFormSubmit"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { categoryRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import { useI18n } from '@/locales'
import type { Category } from '@/types'
import { CategoryRow, CategoryFormModal } from '@/views/categories/components'
import { BaseButton, CrudActions } from '@/components/ui'
import { ChevronLeft, Plus, Pencil, Trash2 } from '@lucide/vue'
import { useLogger } from '@/composables'

const logger = useLogger()

const catRepo = useRepositoryProxy(categoryRepository, 'category')
const { t } = useI18n()
const router = useRouter()
const route = useRoute()

const parentName = ref(decodeURIComponent(route.params.parentName as string))

const categories = ref<any[]>([])

const parents = computed(() => categories.value.filter(c => c.parent_id === null))

const parentCategory = computed(() => {
  return categories.value.find(c => c.name === parentName.value && c.parent_id === null) || null
})

const subs = computed(() => {
  if (!parentCategory.value) return []
  return categories.value.filter(c => c.parent_id === parentCategory.value!.id)
})

const showFormModal = ref(false)
const editingCategory = ref<Category | null>(null)

watch(() => route.params.parentName, (newName) => {
  parentName.value = decodeURIComponent(newName as string)
})

onMounted(async () => {
  parentName.value = decodeURIComponent(route.params.parentName as string)
  categories.value = await catRepo.findAll()
})

const goBack = () => {
  router.push('/categories')
}

const openCreateModal = () => {
  editingCategory.value = null
  showFormModal.value = true
}

const handleEdit = (category: Category) => {
  editingCategory.value = category
  showFormModal.value = true
}

const handleDelete = async (id: string) => {
  if (!confirm(t('common.confirm') + '?')) return
  await catRepo.delete(id)
  categories.value = categories.value.filter((c: Category) => c.id !== id)
}

const handleFormSubmit = async (data: Partial<Category>) => {
  logger.info('[SubCategoriesView] saving category', { id: editingCategory.value?.id, data })
  if (editingCategory.value) {
    const current = await catRepo.findById(editingCategory.value.id)
    if (current) await catRepo.update(editingCategory.value.id, { ...current, ...data, userEdited: true, isDefault: false } as Category)
  } else if (parentCategory.value) {
    const id = crypto.randomUUID()
    const node: Category = {
      id, parent_id: parentCategory.value.id, parent_name: null, name: data.name ?? '',
      icon: data.icon ?? '', color: data.color ?? '', sort_order: data.sort_order ?? 0,
      depth: 0, path: '', children: [], archived: false, isDefault: false, userEdited: true,
      ...data
    } as Category
    await catRepo.create(node)
  }

  showFormModal.value = false
  editingCategory.value = null
  categories.value = await catRepo.findAll()
}
</script>

<style scoped>
@reference "tailwindcss";

.sub-categories-page {
  @apply px-4 py-6 w-full max-w-[480px] mx-auto;
}

.page-header {
  @apply flex items-center justify-between mb-6 pb-3 border-b border-[var(--border-primary)];
}

.back-button {
  @apply w-[44px] h-[44px] rounded-[10px] flex items-center justify-center flex-shrink-0 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:rounded-[10px] focus-visible:ring-offset-[var(--bg-primary)] focus-visible:ring-[var(--accent)] bg-transparent border-0 cursor-pointer;
}

.parent-action-bar {
  @apply mb-4 p-4 bg-[var(--bg-card)] border-b border-[var(--border-primary)];
}

.parent-title {
  @apply text-base font-semibold m-0 leading-snug text-left max-w-md text-[var(--text-primary)] mb-3;
}

.parent-actions {
  @apply flex items-center gap-2 flex-wrap justify-end;
}

.action-btn {
  @apply p-2 rounded-[10px] transition-colors duration-120 ease-out flex items-center justify-center bg-transparent border text-[var(--text-muted)] bg-[var(--bg-hover)] border-[var(--border-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:rounded-[10px] focus-visible:ring-offset-[var(--bg-primary)] focus-visible:ring-[var(--accent)] cursor-pointer min-w-[44px] min-h-[44px];
}

.action-btn.danger {
  @apply hover:bg-[var(--error-light)] hover:text-[var(--error)] hover:border-[var(--error-light)];
}

.sub-categories-list {
  @apply space-y-1;
}

.empty-state {
  @apply text-center py-12 px-6 rounded-[14px] mt-6 bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-primary)] border-dashed;
}

.empty-state p {
  @apply mb-4;
}

.empty-desc {
  @apply text-sm text-[var(--text-secondary)];
}
</style>
