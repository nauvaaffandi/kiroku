<template>
  <button
    :class="['btn', `btn-${variant}`, `btn-${size}`, { disabled: disabled, loading: loading }]"
    :disabled="disabled || loading"
    :type="type"
    @click="$emit('click', $event)"
  >
    <span v-if="loading" class="btn-spinner" aria-hidden="true"></span>
    <slot v-else />
  </button>
</template>

<script setup lang="ts">
interface Props {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'link'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  loading?: boolean
  type?: 'button' | 'submit' | 'reset'
}

withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  disabled: false,
  loading: false,
  type: 'button'
})

defineEmits<{
  click: [event: MouseEvent]
}>()
</script>

<style scoped>
@reference "tailwindcss";

.btn {
  @apply inline-flex items-center justify-center gap-2 font-medium rounded-lg border-0 cursor-pointer transition-all font-sans whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)] focus-visible:ring-[var(--accent)];
  font-family: inherit;
}

.btn.loading {
  @apply opacity-60 cursor-not-allowed;
}

.btn-primary {
  @apply hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed bg-[var(--text-primary)] text-[var(--text-inverse)];
}

.btn-secondary {
  @apply border bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-primary)];
}

.btn-secondary:hover:not(:disabled):not(.loading) {
  @apply bg-[var(--bg-hover)];
}

.btn-danger {
  @apply bg-[var(--error)] text-[var(--text-inverse)];
}

.btn-danger:hover:not(:disabled):not(.loading) {
  @apply bg-[var(--error)];
}

.btn-ghost {
  @apply bg-transparent text-[var(--text-primary)];
}

.btn-ghost:hover:not(:disabled):not(.loading) {
  @apply bg-[var(--bg-card)];
}

.btn-link {
  @apply bg-transparent p-0 text-[var(--accent)];
}

.btn-link:hover:not(:disabled):not(.loading) {
  @apply underline;
}

.btn-sm {
  @apply px-3 py-1 text-sm h-[44px];
}

.btn-md {
  @apply px-4 py-2 text-sm h-[44px];
}

.btn-lg {
  @apply px-6 py-2.5 text-base h-[52px];
}

.btn-spinner {
  @apply w-[1em] h-[1em] border-2 border-current border-r-transparent rounded-full;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>