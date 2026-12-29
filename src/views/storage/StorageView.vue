<template>
  <section class="storage-page">
    <header class="page-header">
      <button type="button" class="back-btn" @click="goBack" :aria-label="t('common.back')">
        <ChevronLeft class="back-icon" aria-hidden="true" />
      </button>
      <h1 class="page-title">{{ t('nav.storage') }}</h1>
    </header>

    <div class="storage-toolbar">
      <BaseButton
        type="button"
        class="refresh-btn"
        :disabled="isLoading"
        @click="loadAll"
      >
        <RefreshCw class="refresh-icon" aria-hidden="true" />
        <span>{{ t('storage.refresh') }}</span>
      </BaseButton>
      <span class="status-chip" :class="{ 'status-chip--empty': totalFiles === 0 }">
        {{ totalFiles }} file{{ totalFiles !== 1 ? 's' : '' }}
      </span>
    </div>

    <div v-if="isLoading" class="storage-loading">
      <StorageSpinnerIcon />
      <span>{{ t('storage.loading') }}</span>
    </div>

    <div v-else-if="loadError" class="storage-error">
      <p class="storage-error-msg">{{ loadError }}</p>
      <BaseButton type="button" class="retry-btn" @click="loadAll">
        {{ t('storage.retry') }}
      </BaseButton>
    </div>

    <div v-else-if="totalFiles === 0" class="storage-empty">
      <Archive class="empty-icon" aria-hidden="true" />
      <p class="storage-empty-msg">{{ t('storage.empty') }}</p>
    </div>

    <div v-else class="storage-grid">
      <div
        v-for="entry in orderedNatures"
        :key="entry.nature"
        class="storage-card"
      >
        <div class="storage-card-header">
          <h2 class="storage-nature">{{ entry.nature }}</h2>
          <span class="storage-nature-count">{{ entry.files.length }}</span>
        </div>
        <ul class="storage-file-list">
          <li v-for="file in entry.files" :key="file.path" class="storage-file-item">
            <div class="storage-file-path">{{ file.path }}</div>
            <pre v-if="file.error" class="storage-file-content storage-content--error">
              {{ file.error }}
            </pre>
            <pre v-else class="storage-file-content">{{ formatContent(file.content) }}</pre>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { ChevronLeft, RefreshCw, Archive } from '@lucide/vue'
import { filesystem } from '@/repository'
import { useI18n } from '@/locales'
import { BaseButton } from '@/components/ui'
import StorageSpinnerIcon from '@/components/icons/StorageSpinnerIcon.vue'

type EntityNature =
  | 'account'
  | 'category'
  | 'currency'
  | 'label'
  | 'notification'
  | 'transaction'
  | 'template'
  | 'scheduled'
  | 'budget'
  | 'goal'
  | 'setting'

interface StoredFile {
  path: string
  content: unknown
  error?: string
}

const ENTITY_NATURES: EntityNature[] = [
  'account',
  'category',
  'currency',
  'label',
  'notification',
  'transaction',
  'template',
  'scheduled',
  'budget',
  'goal',
  'setting'
]

const { t } = useI18n()

const isLoading = ref(false)
const loadError = ref<string | null>(null)
const storageData = ref<Record<string, StoredFile[]>>({})
const orderedNatures = computed(() =>
  ENTITY_NATURES
    .filter((k) => (storageData.value[k]?.length ?? 0) > 0)
    .map((k) => ({ nature: k, files: storageData.value[k]! }))
)
const totalFiles = computed(() => Object.values(storageData.value).reduce((sum, files) => sum + files.length, 0))

const goBack = () => {
  window.history.back()
}

const formatContent = (content: unknown): string => {
  if (content === null || content === undefined) return String(content)
  if (typeof content === 'string') return content
  try {
    return JSON.stringify(content, null, 2)
  } catch {
    return String(content)
  }
}

const readRegularNature = async (nature: string): Promise<StoredFile[]> => {
  const dir = `data/${nature}`
  let entries: { name: string; path: string; type: string }[]
  try {
    entries = await filesystem.readDir(dir)
  } catch {
    return []
  }

  const files: StoredFile[] = []
  for (const entry of entries) {
    if (entry.type !== 'file' || !entry.name.endsWith('.json')) continue
    try {
      const raw = await filesystem.readFile(entry.path)
      files.push({ path: entry.path, content: JSON.parse(raw) })
    } catch (err: any) {
      files.push({ path: entry.path, content: null, error: err?.message ?? 'Failed to read file' })
    }
  }
  return files
}

const readTransactionNature = async (): Promise<StoredFile[]> => {
  const base = 'data/transaction'
  const files: StoredFile[] = []
  let years: { name: string; path: string; type: string }[]
  try {
    years = await filesystem.readDir(base)
  } catch {
    return files
  }

  for (const y of years) {
    if (y.type !== 'directory') continue
    let months: { name: string; path: string; type: string }[]
    try {
      months = await filesystem.readDir(y.path)
    } catch {
      continue
    }
    for (const m of months) {
      if (m.type !== 'directory') continue
      let days: { name: string; path: string; type: string }[]
      try {
        days = await filesystem.readDir(m.path)
      } catch {
        continue
      }
      for (const d of days) {
        if (d.type !== 'file' || !d.name.endsWith('.json')) continue
        try {
          const raw = await filesystem.readFile(d.path)
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed)) {
            for (const txn of parsed) {
              files.push({ path: `${d.path}#${(txn as { id?: string })?.id ?? '?'}`, content: txn })
            }
          } else {
            files.push({ path: d.path, content: parsed })
          }
        } catch (err: any) {
          files.push({ path: d.path, content: null, error: err?.message ?? 'Failed to read file' })
        }
      }
    }
  }
  return files
}

const loadAll = async () => {
  isLoading.value = true
  loadError.value = null
  storageData.value = {}

  try {
    for (const nature of ENTITY_NATURES) {
      if (nature === 'transaction') {
        storageData.value[nature] = await readTransactionNature()
      } else {
        storageData.value[nature] = await readRegularNature(nature)
      }
    }
  } catch (err: any) {
    loadError.value = err?.message ?? 'Failed to load storage'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  loadAll()
})
</script>

<style scoped>
@reference "tailwindcss";

.storage-page {
  @apply min-h-screen flex flex-col bg-[var(--bg-primary)];
}

.page-header {
  @apply flex items-center gap-3 px-4 py-4 bg-[var(--bg-card)] border-b border-[var(--border-primary)];
}

.back-btn {
  @apply flex items-center justify-center rounded-lg bg-[var(--bg-hover)] text-[var(--text-primary)] shrink-0;
}

.back-icon {
  @apply w-5 h-5;
}

.page-title {
  @apply text-base font-semibold m-0 text-[var(--text-primary)] flex-1;
}

.storage-toolbar {
  @apply flex items-center gap-3 px-4 py-3 bg-[var(--bg-card)] border-b border-[var(--border-primary)];
}

.refresh-btn {
  @apply flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md bg-[var(--bg-hover)] text-[var(--text-primary)] hover:bg-[var(--bg-hover-active)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors;
}

.refresh-icon {
  @apply w-4 h-4;
}

.status-chip {
  @apply ml-auto px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--bg-hover)] text-[var(--text-secondary)];
}

.status-chip--empty {
  @apply bg-[var(--bg-muted)] text-[var(--text-muted)];
}

.storage-loading {
  @apply flex flex-col items-center justify-center h-full gap-3 text-[var(--text-muted)];
}

.storage-spinner {
  @apply w-6 h-6;
}

.storage-error {
  @apply flex flex-col items-center justify-center h-full gap-3 px-4 text-center;
}

.storage-error-msg {
  @apply text-sm text-[var(--error)];
}

.retry-btn {
  @apply px-3 py-1.5 text-sm font-medium rounded-md bg-[var(--accent)] text-white hover:opacity-90 transition-colors;
}

.storage-empty {
  @apply flex flex-col items-center justify-center h-full gap-3 px-4 text-center;
}

.empty-icon {
  @apply w-12 h-12 text-[var(--text-muted)];
}

.storage-empty-msg {
  @apply text-sm text-[var(--text-muted)];
}

.storage-grid {
  @apply flex-1 overflow-y-auto px-4 py-6;
}

.storage-card {
  @apply mb-6 bg-[var(--bg-card)] border border-[var(--border-primary)] rounded-xl;
}

.storage-card-header {
  @apply flex items-center justify-between px-4 py-3 border-b border-[var(--border-primary)];
}

.storage-nature {
  @apply text-sm font-semibold text-[var(--text-primary)];
}

.storage-nature-count {
  @apply px-2 py-0.5 rounded text-[0.75rem] font-medium bg-[var(--bg-hover)] text-[var(--text-secondary)];
}

.storage-file-list {
  @apply divide-y divide-[var(--border-primary)] max-h-[30rem] overflow-y-auto;
}

.storage-file-item {
  @apply px-4 py-3;
}

.storage-file-path {
  @apply text-[0.7rem] font-mono text-[var(--text-muted)] truncate mb-1;
}

.storage-file-content {
  @apply m-0 text-[0.75rem] font-mono text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap;
}

.storage-content--error {
  @apply text-[var(--error)];
}
</style>
