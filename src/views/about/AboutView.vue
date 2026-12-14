<template>
  <div class="about-page">
    <header class="page-header">
      <h1>{{ t('about.title') }}</h1>
    </header>

    <div class="about-content">
      <section class="about-section">
        <div class="app-info">
          <div class="app-icon">
            <AppIcon class="app-icon--md" />
          </div>
          <div class="app-details">
            <h2>{{ t('about.appName') }}</h2>
            <p class="app-version">{{ t('about.appVersion', { version: appVersion }) }}</p>
            <p v-if="assetsVersion" class="assets-version">{{ t('about.assetsVersion', { version: assetsVersion }) }}</p>
            <p class="app-desc">{{ t('about.desc') }}</p>
          </div>
        </div>
      </section>

      <section class="about-section">
        <h3>{{ t('about.overview') }}</h3>
        <p class="overview-desc">{{ t('about.overviewDesc') }}</p>
      </section>

      <section class="about-section">
        <h3>{{ t('about.features') }}</h3>
        <div class="features-grid">
          <div class="feature-card">
            <Shield class="feature-icon" aria-hidden="true" />
            <div class="feature-text">
              <div class="feature-title">{{ t('about.featurePrivacy.title') }}</div>
              <div class="feature-desc">{{ t('about.featurePrivacy.desc') }}</div>
            </div>
          </div>
          <div class="feature-card">
            <Wallet class="feature-icon" aria-hidden="true" />
            <div class="feature-text">
              <div class="feature-title">{{ t('about.featureAccounts.title') }}</div>
              <div class="feature-desc">{{ t('about.featureAccounts.desc') }}</div>
            </div>
          </div>
          <div class="feature-card">
            <CreditCard class="feature-icon" aria-hidden="true" />
            <div class="feature-text">
              <div class="feature-title">{{ t('about.featureBudgets.title') }}</div>
              <div class="feature-desc">{{ t('about.featureBudgets.desc') }}</div>
            </div>
          </div>
          <div class="feature-card">
            <BarChart3 class="feature-icon" aria-hidden="true" />
            <div class="feature-text">
              <div class="feature-title">{{ t('about.featureOffline.title') }}</div>
              <div class="feature-desc">{{ t('about.featureOffline.desc') }}</div>
            </div>
          </div>
        </div>
      </section>

      <section class="about-section">
        <h3>{{ t('about.links') }}</h3>
        <div class="links-grid">
          <a
            href="https://github.com/nauvaaffandi/kiroku"
            target="_blank"
            rel="noopener"
            class="link-card group"
            :aria-label="t('about.githubRepo')"
          >
            <GitBranch :size="20" stroke-width="1.75" aria-hidden="true" />
            <span>{{ t('about.githubRepo') }}</span>
          </a>
          <a
            href="https://github.com/nauvaaffandi/kiroku/issues"
            target="_blank"
            rel="noopener"
            class="link-card group"
            :aria-label="t('about.reportIssues')"
          >
            <FileText :size="20" stroke-width="1.75" aria-hidden="true" />
            <span>{{ t('about.reportIssues') }}</span>
          </a>
          <a
            href="https://opensource.org/licenses/MIT"
            target="_blank"
            rel="noopener"
            class="link-card group"
            :aria-label="t('about.mitLicense')"
          >
            <Shield :size="20" stroke-width="1.75" aria-hidden="true" />
            <span>{{ t('about.mitLicense') }}</span>
          </a>
          <a
            href="#"
            target="_blank"
            rel="noopener"
            class="link-card group"
            :aria-label="t('about.privacyPolicy')"
          >
            <Lock :size="20" stroke-width="1.75" aria-hidden="true" />
            <span>{{ t('about.privacyPolicy') }}</span>
          </a>
        </div>
      </section>

      <section class="about-section">
        <h3>{{ t('about.acknowledgments') }}</h3>
        <p class="acknowledgment">{{ t('about.acknowledgmentsDesc') }}</p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '@/locales'
import AppIcon from '@/components/icons/AppIcon.vue'
import { App } from '@capacitor/app'
import { computed, onMounted, ref } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useLogger } from '@/composables/useLogger'
import {
  GitBranch,
  FileText,
  Shield,
  Lock,
  Wallet,
  CreditCard,
  BarChart3
} from '@lucide/vue'

const { t } = useI18n()
const logger = useLogger()
const settingsStore = useSettingsStore()

const appVersion = ref('')
const assetsVersion = computed(() => settingsStore.assetsVersion)

onMounted(async () => {
  try {
    const info = await App.getInfo()
    const version = info.version
    appVersion.value = version
    await settingsStore.setAppVersion(version)
  } catch (e) {
    logger.warn('[About] failed to fetch app version', e)
  }
})
</script>

<style scoped>
@reference "tailwindcss";

.about-page {
  @apply min-h-screen flex flex-col w-full max-w-[480px] mx-auto bg-[var(--bg-primary)] dark:bg-[var(--bg-primary)];
}

.page-header {
  @apply px-6 py-6 flex items-center bg-[var(--bg-card)] dark:bg-[var(--bg-card)] border-b border-[var(--border-primary)];
}

.page-header h1 {
  @apply text-[20px] font-semibold m-0 text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.about-content {
  @apply flex-1 p-6 flex flex-col gap-6 w-full;
}

.about-section {
  @apply rounded-[14px] border p-6 flex flex-col gap-4 bg-[var(--bg-card)] dark:bg-[var(--bg-card)] border-[var(--border-primary)];
}

.about-section h3 {
  @apply text-[16px] font-semibold mb-3 pb-3 border-b m-0 border-[var(--border-primary)] text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.app-info {
  @apply flex items-center gap-4;
}

.app-icon {
  @apply shrink-0;
}

.app-details h2 {
  @apply text-[20px] font-semibold m-[0_0_0.5rem_0] text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.app-version {
  @apply text-[14px] m-[0_0_0.25rem_0] text-[var(--text-secondary)] dark:text-[var(--text-secondary)];
}

.assets-version {
  @apply text-[12px] m-0 text-[var(--text-muted)] dark:text-[var(--text-muted)];
}

.app-desc {
  @apply text-[14px] m-0 text-[var(--text-muted)] dark:text-[var(--text-muted)];
}

.overview-desc {
  @apply text-[14px] m-0 leading-6 text-[var(--text-muted)] dark:text-[var(--text-muted)];
}

.features-grid {
  @apply grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3;
}

.feature-card {
  @apply flex flex-col items-center gap-2 px-4 py-3 rounded-[10px] border bg-[var(--bg-hover)] dark:bg-[var(--bg-hover)] border-[var(--border-primary)] transition-colors duration-120 ease-out;
}

.feature-icon {
  @apply w-5 h-5 text-[var(--text-muted)] dark:text-[var(--text-muted)];
}

.feature-title {
  @apply text-[14px] font-semibold text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.feature-desc {
  @apply text-[12px] text-center text-[var(--text-muted)] dark:text-[var(--text-muted)] leading-5;
}

.links-grid {
  @apply grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3;
}

.link-card {
  @apply flex flex-col items-center gap-2 px-4 py-3 rounded-[10px] border bg-transparent no-underline text-[14px] font-medium transition-colors duration-120 ease-out border-[var(--border-primary)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] hover:border-[var(--border-primary)] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:rounded-[10px] focus-visible:ring-offset-[var(--bg-card)] focus-visible:ring-[var(--accent)];
}

.link-card svg {
  @apply text-[var(--text-muted)] group-hover:text-[var(--text-primary)];
}

.acknowledgment {
  @apply text-sm leading-6 text-[var(--text-muted)] dark:text-[var(--text-muted)];
}
</style>
