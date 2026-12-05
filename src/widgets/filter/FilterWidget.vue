<template>
  <!-- Tombol toggle: komponen biasa, tanpa posisi apapun — parent yang menempatkannya. -->
  <button
    type="button"
    class="filter-toggle"
    :aria-label="label ?? t('filters.toggle')"
    :aria-expanded="isOpen"
    @click="toggle"
  >
    <FilterIcon />
  </button>

  <!-- Panel filter: teleport ke body, geser dari kanan via GSAP. -->
  <teleport to="body">
    <div v-if="isOpen" class="filter-backdrop" @click="close" />

    <div
      ref="panelEl"
      class="filter-panel"
      :style="{ width: panelWidth }"
      @click.self="close"
    >
      <button
        type="button"
        class="filter-close"
        :aria-label="t('common.close')"
        @click="close"
      >
        <XIcon />
      </button>
      <div class="filter-body">
        <FilterContent />
      </div>
    </div>
  </teleport>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { gsap } from 'gsap'
import { useSwipe } from '@vueuse/core'
import { useUIStore } from '@/stores/ui'
import { useI18n } from '@/locales'
import FilterIcon from '@/components/icons/FilterIcon.vue'
import XIcon from '@/components/icons/XIcon.vue'
import FilterContent from './FilterContent.vue'

const props = defineProps<{
  label?: string
}>()

const { t } = useI18n()

const uiStore = useUIStore()
const isOpen = ref(false)

const panelEl = ref<HTMLElement | null>(null)
let panelAnim: gsap.core.Tween | null = null

const railPx = computed(() => (uiStore.sidebarOpen ? 280 : 64))
const panelWidth = computed(() => `calc(100% - ${railPx.value}px)`)

onMounted(() => {
  if (panelEl.value) gsap.set(panelEl.value, { x: '100%' })
})

watch(
  isOpen,
  (open) => {
    if (!open || !panelEl.value) return

    const swipe = useSwipe(panelEl, {
      threshold: 50,
      onSwipeEnd: (_e, direction) => {
        if (direction === 'right') close()
        else if (isOpen.value) gsap.to(panelEl.value, { x: 0, duration: 0.2, ease: 'power2.out' })
      },
    })

    watch(
      isOpen,
      (o) => {
        if (!o) swipe.stop()
      },
      { once: true }
    )
  }
)

function toggle() {
  if (isOpen.value) close()
  else open()
}

function open() {
  isOpen.value = true
  if (panelAnim) panelAnim.kill()
  panelAnim = gsap.to(panelEl.value, { x: 0, duration: 0.45, ease: 'power2.out' })
}

function close() {
  if (panelAnim) panelAnim.kill()
  panelAnim = gsap.to(panelEl.value, {
    x: '100%',
    duration: 0.45,
    ease: 'power2.in',
    onComplete: () => {
      isOpen.value = false
    },
  })
}
</script>

<style scoped>
@reference "tailwindcss";

.filter-toggle {
  @apply inline-flex items-center justify-center w-9 h-9 rounded-[var(--radius-md)]
    border border-[var(--border-primary)] bg-[var(--bg-card)] text-[var(--text-primary)]
    shadow-[var(--shadow-md)] transition-all duration-200 ease-out
    dark:border-[var(--border-primary)] dark:bg-[var(--bg-card)] dark:text-[var(--text-primary)]
    dark:shadow-[var(--shadow-md)] hover:shadow-[var(--shadow-lg)]
    focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent)]
    focus-visible:ring-offset-[var(--bg-card)] cursor-pointer;
}

.filter-toggle:active {
  @apply scale-95;
}

.filter-backdrop {
  @apply fixed inset-0 z-[511] bg-black/30 backdrop-blur-sm transition-opacity duration-200 ease-out;
}

.filter-panel {
  @apply fixed right-0 top-1/2 -translate-y-1/2 z-[512]
    h-[65vh] max-h-[65vh]
    rounded-bl-[var(--radius-lg)] rounded-tl-[var(--radius-lg)]
    bg-[var(--bg-card)] border-l border-[var(--border-primary)]
    flex flex-col overflow-hidden pointer-events-auto touch-pan-y
    dark:bg-[var(--bg-card)] dark:border-l-[var(--border-primary)];
}

.filter-close {
  @apply absolute top-4 right-4 z-[513]
    inline-flex items-center justify-center p-2.5 rounded-[10px]
    text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]
    transition-colors duration-120 ease-out
    dark:text-[var(--text-muted)] dark:hover:text-[var(--text-primary)] dark:hover:bg-[var(--bg-hover)]
    bg-transparent border-none cursor-pointer;
}

.filter-body {
  @apply flex-1 overflow-y-auto p-4 min-h-0;
}

@media (prefers-reduced-motion: reduce) {
  .filter-backdrop {
    @apply transition-none duration-0;
  }
}
</style>
