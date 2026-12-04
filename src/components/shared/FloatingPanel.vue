<template>
  <div ref="root" class="floating-panel" :class="{ 'is-expanded': isExpanded }" :style="{ width: width ?? '100%', left: left ?? '0' }">
    <!-- Collapsed state: compact bar anchored to the bottom. -->
    <div v-if="!isExpanded" class="panel-collapsed" @click.self="toggle">
      <slot name="collapsed" />
      <button
        type="button"
        class="panel-toggle"
        :aria-label="label"
        aria-expanded="false"
        @click="toggle"
      >
        <ChevronUp :size="18" stroke-width="2" />
      </button>
    </div>

    <!-- Expanded state: full panel sliding up from the bottom. -->
    <transition name="panel" mode="out-in">
      <div
        v-if="isExpanded"
        key="expanded"
        class="panel-expanded"
        @click.self="toggle"
      >
        <div class="panel-sheet">
          <div class="panel-header">
            <slot name="handle" />
            <button
              type="button"
              class="panel-close"
              :aria-label="t('common.close')"
              @click="toggle"
            >
              <X :size="20" stroke-width="1.75" />
            </button>
          </div>
          <div class="panel-body">
            <slot />
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ChevronUp, X } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from '@/locales'

const props = defineProps<{
  modelValue: boolean
  label?: string
  width?: string
  left?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const { t } = useI18n()

const isExpanded = computed({
  get: () => props.modelValue,
  set: (value: boolean) => {
    emit('update:modelValue', value)
  },
})

function toggle() {
  isExpanded.value = !isExpanded.value
}
</script>

<style scoped>
@reference "tailwindcss";

.floating-panel {
  @apply fixed bottom-0 bg-[var(--bg-card)] pb-[env(safe-area-inset-bottom)];
}

.panel-collapsed {
  @apply flex items-center justify-between gap-2 px-4 py-3
    border-t border-[var(--border-primary)];
}

.panel-toggle {
  @apply inline-flex items-center justify-center p-2.5 rounded-[10px]
    min-w-[44px] min-h-[44px]
    bg-[var(--bg-hover)] text-[var(--text-primary)]
    border border-[var(--border-primary)]
    transition-colors duration-120 ease-out
    hover:bg-[var(--bg-active)]
    focus-visible:ring-2 focus-visible:ring-offset-2
    focus-visible:rounded-[10px]
    focus-visible:ring-offset-[var(--bg-card)]
    focus-visible:ring-[var(--accent)];
  @apply bg-transparent border-solid cursor-pointer;
}

.panel-expanded {
  @apply fixed inset-0 z-[510];
}

.panel-sheet {
  @apply fixed left-0 bottom-0 right-0 z-[511] w-full max-h-[90vh]
    rounded-t-[var(--radius-lg)] bg-[var(--bg-card)]
    border-t border-[var(--border-primary)] flex flex-col overflow-hidden;
}

.panel-header {
  @apply flex items-center justify-between px-4 py-3
    border-b border-[var(--border-primary)] bg-[var(--bg-secondary)];
}

.panel-close {
  @apply inline-flex items-center justify-center p-2.5 rounded-[10px]
    min-w-[44px] min-h-[44px]
    text-[var(--text-muted)] hover:text-[var(--text-primary)]
    hover:bg-[var(--bg-hover)] transition-colors duration-120 ease-out
    focus-visible:ring-2 focus-visible:ring-offset-2
    focus-visible:rounded-[10px]
    focus-visible:ring-offset-[var(--bg-card)]
    focus-visible:ring-[var(--accent)]
    bg-transparent border-none cursor-pointer;
}

.panel-body {
  @apply flex-1 overflow-y-auto p-4;
}

.panel-enter-active,
.panel-leave-active {
  @apply transition duration-240 ease-out;
}

.panel-enter-from,
.panel-leave-to {
  @apply translate-y-full opacity-0;
}

@media (prefers-reduced-motion: reduce) {
  .panel-enter-active,
  .panel-leave-active {
    @apply transition-none duration-0;
  }
}
</style>
