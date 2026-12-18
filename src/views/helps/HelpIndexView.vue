<template>
  <div class="helps-index">
    <header class="page-header">
      <h1>{{ t('helps.indexTitle') }}</h1>
      <p class="page-sub">{{ t('helps.indexSubtitle') }}</p>
    </header>

    <div class="search-wrap">
      <input
        type="text"
        class="search-input"
        :placeholder="t('helps.searchPlaceholder')"
        v-model="query"
        @input="filterTopics"
      />
    </div>

    <ul class="topic-list">
      <li v-for="topic in filteredTopics" :key="topic.key" class="topic-item">
        <router-link
          :to="`/helps/${topic.key}`"
          class="topic-link"
        >
          <div class="topic-icon">
            <HelpCircle class="topic-icon-svg" />
          </div>
          <div class="topic-info">
            <h3 class="topic-title">{{ topic.title }}</h3>
            <p class="topic-desc">{{ topic.intro }}</p>
          </div>
          <ChevronRight class="topic-arrow" />
        </router-link>
      </li>
      <li v-if="filteredTopics.length === 0" class="topic-empty">
        {{ t('helps.topicNotFound') }}
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from '@/locales'
import { HelpCircle, ChevronRight } from '@lucide/vue'

const { t } = useI18n()

const query = ref('')

const allTopics = [
  {
    key: 'gettingStarted',
    title: t('helps.topics.gettingStarted.title'),
    intro: t('helps.topics.gettingStarted.intro'),
  },
  {
    key: 'addingTransactions',
    title: t('helps.topics.addingTransactions.title'),
    intro: t('helps.topics.addingTransactions.intro'),
  },
  {
    key: 'accountsCurrencies',
    title: t('helps.topics.accountsCurrencies.title'),
    intro: t('helps.topics.accountsCurrencies.intro'),
  },
  {
    key: 'categoriesLabels',
    title: t('helps.topics.categoriesLabels.title'),
    intro: t('helps.topics.categoriesLabels.intro'),
  },
  {
    key: 'budgetsGoals',
    title: t('helps.topics.budgetsGoals.title'),
    intro: t('helps.topics.budgetsGoals.intro'),
  },
  {
    key: 'reportsStatistics',
    title: t('helps.topics.reportsStatistics.title'),
    intro: t('helps.topics.reportsStatistics.intro'),
  },
  {
    key: 'scheduledTransactions',
    title: t('helps.topics.scheduledTransactions.title'),
    intro: t('helps.topics.scheduledTransactions.intro'),
  },
  {
    key: 'backupRestore',
    title: t('helps.topics.backupRestore.title'),
    intro: t('helps.topics.backupRestore.intro'),
  },
  {
    key: 'settings',
    title: t('helps.topics.settings.title'),
    intro: t('helps.topics.settings.intro'),
  },
  {
    key: 'keyboardShortcuts',
    title: t('helps.topics.keyboardShortcuts.title'),
    intro: t('helps.topics.keyboardShortcuts.intro'),
  },
]

const filteredTopics = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return allTopics
  return allTopics.filter(
    (topic) =>
      topic.title.toLowerCase().includes(q) ||
      topic.intro.toLowerCase().includes(q)
  )
})

const filterTopics = () => {
  query.value = query.value
}
</script>

<style scoped>
@reference "tailwindcss";

.helps-index {
  @apply flex flex-col w-full max-w-[480px] mx-auto bg-[var(--bg-primary)] min-h-[100dvh];
}

.page-header {
  @apply px-6 py-6 flex flex-col gap-1 bg-[var(--bg-card)] dark:bg-[var(--bg-card)] border-b border-[var(--border-primary)];
}

.page-header h1 {
  @apply text-[20px] font-semibold m-0 text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.page-sub {
  @apply text-[13px] m-0 text-[var(--text-secondary)] dark:text-[var(--text-secondary)];
}

.search-wrap {
  @apply px-6 py-4;
}

.search-input {
  @apply w-full h-[44px] px-4 rounded-md border border-[var(--border-primary)] bg-[var(--bg-card)] dark:bg-[var(--bg-card)] text-[var(--text-primary)] dark:text-[var(--text-primary)] placeholder-[var(--text-muted)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:outline-none transition-colors;
}

.topic-list {
  @apply list-none p-0 m-0 px-6;
}

.topic-item {
  @apply mb-3;
}

.topic-link {
  @apply flex items-center gap-3 px-5 py-4 rounded-md border border-[var(--border-primary)] bg-[var(--bg-card)] dark:bg-[var(--bg-card)] no-underline transition-colors hover:bg-[var(--bg-hover)] hover:border-[var(--border-primary)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:outline-none block;
}

.topic-icon {
  @apply flex shrink-0 items-center justify-center w-8 h-8 rounded-md bg-[var(--bg-hover)] dark:bg-[var(--bg-hover)] text-[var(--text-muted)];
}

.topic-icon-svg {
  @apply w-5 h-5;
}

.topic-info {
  @apply flex-1 min-w-0;
}

.topic-title {
  @apply text-[14px] font-semibold leading-tight text-[var(--text-primary)] dark:text-[var(--text-primary)] m-0;
}

.topic-desc {
  @apply text-[12px] leading-5 text-[var(--text-secondary)] dark:text-[var(--text-secondary)] m-0 mt-[2px];
}

.topic-arrow {
  @apply w-4 h-4 shrink-0 text-[var(--text-muted)] transition-transform;
}

.topic-empty {
  @apply px-6 py-6 text-center text-[14px] text-[var(--text-secondary)] dark:text-[var(--text-secondary)];
}
</style>