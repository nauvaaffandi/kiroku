<template>
  <div class="helps-topic">
    <header class="page-header">
      <button
        class="back-btn"
        @click="goBack"
        :aria-label="t('common.back')"
      >
        <ChevronLeft class="back-icon" />
        <span>{{ t('common.back') }}</span>
      </button>
      <h1>{{ topicTitle }}</h1>
    </header>

    <div class="topic-content" v-if="topic">
      <p class="topic-intro">{{ topicIntro }}</p>

      <div v-if="topicSteps && topicSteps.length" class="steps-section">
        <h2 class="section-title">{{ t('helps.stepsLabel') }}</h2>
        <ol class="steps-list">
          <li v-for="(step, idx) in topicSteps" :key="idx" class="step-item">
            <span class="step-number">{{ idx + 1 }}</span>
            <span class="step-text">{{ step }}</span>
          </li>
        </ol>
      </div>

      <div v-if="topicShortcuts && topicShortcuts.length" class="shortcuts-section">
        <h2 class="section-title">{{ t('helps.shortcutsLabel') }}</h2>
        <table class="shortcuts-table">
          <thead>
            <tr>
              <th class="shortcut-key">{{ t('helps.keyLabel') }}</th>
              <th class="shortcut-action">{{ t('helps.actionLabel') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(sc, idx) in topicShortcuts" :key="idx" class="shortcut-row">
              <td class="shortcut-key-cell">{{ sc.key }}</td>
              <td class="shortcut-action-cell">{{ sc.action }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="topicTip" class="tip-box">
        <span class="tip-label">{{ t('helps.tipLabel') }}:</span>
        <span class="tip-text">{{ topicTip }}</span>
      </div>
    </div>

    <div v-else class="topic-empty">
      {{ t('helps.topicNotFound') }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/locales'
import { ChevronLeft } from '@lucide/vue'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

const topicKey = route.params.topic as string

type Topic = {
  title: string
  intro: string
  steps?: string[]
  tip?: string
  shortcuts?: Array<{ key: string; action: string }>
}

const allTopics: Record<string, Topic> = {
  gettingStarted: {
    title: t('helps.topics.gettingStarted.title'),
    intro: t('helps.topics.gettingStarted.intro'),
    steps: [
      'Tambahkan setidaknya satu akun di menu Akun.',
      'Tambahkan mata uang yang Anda gunakan di menu Mata Uang.',
      'Catat transaksi pertama Anda melalui tombol tambah (+) di layar utama.',
      'Atur anggaran di menu Anggaran dan pantau progresnya.',
    ],
    tip: t('helps.topics.gettingStarted.tip'),
  },
  addingTransactions: {
    title: t('helps.topics.addingTransactions.title'),
    intro: t('helps.topics.addingTransactions.intro'),
    steps: [
      'Buka layar Transaksi dan ketuk tombol tambah (+).',
      'Pilih jenis: Pemasukan, Pengeluaran, atau Transfer.',
      'Masukkan jumlah, pilih akun, dan tentukan kategori.',
      'Tambahkan catatan opsional lalu simpan.',
    ],
    tip: t('helps.topics.addingTransactions.tip'),
  },
  accountsCurrencies: {
    title: t('helps.topics.accountsCurrencies.title'),
    intro: t('helps.topics.accountsCurrencies.intro'),
    steps: [
      'Buka menu Akun dan ketuk "Tambah Akun".',
      'Berikan nama, pilih tipe (Tunai, Tabungan, Kartu Kredit, dll.), dan atur saldo awal.',
      'Buka menu Mata Uang untuk menambah dan mengaktifkan mata uang yang Anda gunakan.',
      'Pilih mata uang dasar di Pengaturan untuk digunakan dalam konversi saldo.',
    ],
    tip: t('helps.topics.accountsCurrencies.tip'),
  },
  categoriesLabels: {
    title: t('helps.topics.categoriesLabels.title'),
    intro: t('helps.topics.categoriesLabels.intro'),
    steps: [
      'Buka menu Kategori untuk membuat dan mengelola kategori.',
      'Gunakan kategori induk dan subkategori untuk hirarki yang lebih terstruktur.',
      'Buka menu Label untuk menambahkan tag pada transaksi.',
      'Satu transaksi dapat memiliki banyak label.',
    ],
    tip: t('helps.topics.categoriesLabels.tip'),
  },
  budgetsGoals: {
    title: t('helps.topics.budgetsGoals.title'),
    intro: t('helps.topics.budgetsGoals.intro'),
    steps: [
      'Buka menu Anggaran dan buat anggaran baru.',
      'Tetapkan nama, periode (Mingguan, Bulanan, Tahunan), dan jumlah.',
      'Pantau status anggaran: di bawah target atau melebihi target.',
      'Buka menu Tujuan untuk menetapkan target tabungan atau pembiayaan.',
    ],
    tip: t('helps.topics.budgetsGoals.tip'),
  },
  reportsStatistics: {
    title: t('helps.topics.reportsStatistics.title'),
    intro: t('helps.topics.reportsStatistics.intro'),
    steps: [
      'Buka menu Laporan untuk melihat pengeluaran menurut kategori.',
      'Gunakan Statistik untuk melihat tren saldo dan arus kas.',
      'Filter laporan berdasarkan periode, akun, dan kategori.',
      'Ekspor laporan ke CSV atau Excel untuk analisis lebih lanjut.',
    ],
    tip: t('helps.topics.reportsStatistics.tip'),
  },
  scheduledTransactions: {
    title: t('helps.topics.scheduledTransactions.title'),
    intro: t('helps.topics.scheduledTransactions.intro'),
    steps: [
      'Buka menu Transaksi Terjadwal dan ketuk tambah.',
      'Isi nama, jenis, jumlah, dan siklus (Harian, Mingguan, Bulanan, Tahunan).',
      'Tetapkan tanggal mulai dan tanggal akhir (opsional).',
      'Transaksi akan dibuat secara otomatis sesuai jadwal.',
    ],
    tip: t('helps.topics.scheduledTransactions.tip'),
  },
  backupRestore: {
    title: t('helps.topics.backupRestore.title'),
    intro: t('helps.topics.backupRestore.intro'),
    steps: [
      'Buka Pengaturan > Data & Cadangan.',
      'Ketuk "Unduh Cadangan" untuk menyimpan semua data sebagai file.',
      'Untuk memulihkan, unggah file cadangan yang sama.',
      'Menghapus semua data tidak dapat dibatalkan.',
    ],
    tip: t('helps.topics.backupRestore.tip'),
  },
  settings: {
    title: t('helps.topics.settings.title'),
    intro: t('helps.topics.settings.intro'),
    steps: [
      'Ubah tema (Terang, Gelap, atau Sistem) di Pengaturan.',
      'Pilih format tanggal dan format angka sesuai preferensi Anda.',
      'Atur hari awal minggu untuk kalender dan laporan.',
      'Aktifkan OCR pemindaian struk dan penyedia AI jika diperlukan.',
    ],
    tip: t('helps.topics.settings.tip'),
  },
  keyboardShortcuts: {
    title: t('helps.topics.keyboardShortcuts.title'),
    intro: t('helps.topics.keyboardShortcuts.intro'),
    shortcuts: [
      { key: 'Ctrl + N', action: 'Transaksi baru' },
      { key: 'Ctrl + F', action: 'Cari transaksi' },
      { key: 'Esc', action: 'Tutup modal atau batal' },
      { key: 'Enter', action: 'Simpan formulir' },
    ],
    tip: t('helps.topics.keyboardShortcuts.tip'),
  },
}

const topic = computed(() => allTopics[topicKey])

const topicTitle = computed(() => topic.value?.title ?? '')
const topicIntro = computed(() => topic.value?.intro ?? '')
const topicSteps = computed(() => topic.value?.steps)
const topicTip = computed(() => topic.value?.tip ?? '')
const topicShortcuts = computed(() => topic.value?.shortcuts)

const goBack = () => {
  router.push('/helps')
}
</script>

<style scoped>
@reference "tailwindcss";

.helps-topic {
  @apply flex flex-col w-full max-w-[480px] mx-auto bg-[var(--bg-primary)] dark:bg-[var(--bg-primary)] min-h-[100dvh];
}

.page-header {
  @apply px-6 py-4 flex items-center gap-2 bg-[var(--bg-card)] dark:bg-[var(--bg-card)] border-b border-[var(--border-primary)];
}

.back-btn {
  @apply flex items-center gap-2 px-3 py-2 rounded-md border-0 bg-transparent cursor-pointer text-[13px] text-[var(--text-secondary)] dark:text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:outline-none transition-colors shrink-0;
}

.back-icon {
  @apply w-4 h-4;
}

.page-header h1 {
  @apply text-[20px] font-semibold m-0 flex-1 text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.topic-content {
  @apply px-6 py-6 flex-1 overflow-y-auto;
}

.topic-intro {
  @apply text-[13px] leading-6 mb-6 text-[var(--text-secondary)] dark:text-[var(--text-secondary)];
}

.section-title {
  @apply text-[14px] font-semibold mb-3 text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.steps-list {
  @apply list-decimal list-inside p-0 m-0 mb-6 space-y-3;
}

.step-item {
  @apply flex gap-3 text-[13px] leading-5;
}

.step-number {
  @apply shrink-0 w-6 h-6 rounded-full flex items-center justify-center bg-[var(--bg-hover)] dark:bg-[var(--bg-hover)] border border-[var(--border-primary)] text-[12px] font-semibold text-[var(--text-secondary)] dark:text-[var(--text-secondary)];
}

.step-text {
  @apply text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.shortcuts-table {
  @apply w-full border-collapse mb-6 text-[13px];
}

.shortcuts-table th {
  @apply text-left pb-2 text-[var(--text-secondary)] dark:text-[var(--text-secondary)] font-semibold border-b border-[var(--border-primary)];
}

.shortcuts-table td {
  @apply py-3 border-b border-[var(--border-primary)] text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.shortcut-key-cell {
  @apply w-1/3 font-mono text-[var(--text-muted)] dark:text-[var(--text-muted)];
}

.shortcut-action-cell {
  @apply w-2/3;
}

.tip-box {
  @apply flex gap-3 px-4 py-3 rounded-md bg-[var(--bg-hover)] dark:bg-[var(--bg-hover)] border border-[var(--border-primary)] mb-6;
}

.tip-label {
  @apply shrink-0 text-[12px] font-semibold text-[var(--accent)] dark:text-[var(--accent)];
}

.tip-text {
  @apply text-[13px] leading-5 text-[var(--text-primary)] dark:text-[var(--text-primary)];
}

.topic-empty {
  @apply px-6 py-6 text-center text-[14px] text-[var(--text-secondary)] dark:text-[var(--text-secondary)];
}
</style>