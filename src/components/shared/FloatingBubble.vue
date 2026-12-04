<template>
  <div
    ref="root"
    class="floating-bubble"
    :style="{ top: y + 'px', left: x + 'px' }"
    @mousedown="startDrag"
    @touchstart.self="startDragTouch"
    @mouseup="emitClickIfNotDragged"
    @touchend="emitClickIfNotDragged"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
import { ref, onUnmounted, watch } from 'vue'

const props = defineProps<{
  x?: number
  y?: number
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:x': [val: number]
  'update:y': [val: number]
  click: []
}>()

const x = ref(props.x ?? 20)
const y = ref(props.y ?? 20)
const isDragging = ref(false)

watch(() => props.x, (val) => { if (val !== undefined) x.value = val })
watch(() => props.y, (val) => { if (val !== undefined) y.value = val })
let startX = 0
let startY = 0
let startClientX = 0
let startClientY = 0
let dragThreshold = 5

function startDrag(event: MouseEvent) {
  if (props.disabled) return
  isDragging.value = false
  startX = x.value
  startY = y.value
  startClientX = event.clientX
  startClientY = event.clientY
  window.addEventListener('mousemove', onMouseMove)
  window.addEventListener('mouseup', onMouseUp)
}

function startDragTouch(event: TouchEvent) {
  if (props.disabled) return
  isDragging.value = false
  const touch = event.touches[0]
  startX = x.value
  startY = y.value
  startClientX = touch.clientX
  startClientY = touch.clientY
  window.addEventListener('touchmove', onTouchMove, { passive: false })
  window.addEventListener('touchend', onTouchEnd)
}

function onMouseMove(event: MouseEvent) {
  const dx = event.clientX - startClientX
  const dy = event.clientY - startClientY
  if (Math.abs(dx) > dragThreshold || Math.abs(dy) > dragThreshold) {
    isDragging.value = true
  }
  x.value = startX + dx
  y.value = startY + dy
  emit('update:x', x.value)
  emit('update:y', y.value)
}

function onMouseUp() {
  window.removeEventListener('mousemove', onMouseMove)
  window.removeEventListener('mouseup', onMouseUp)
}

function onTouchMove(event: TouchEvent) {
  const touch = event.touches[0]
  const dx = touch.clientX - startClientX
  const dy = touch.clientY - startClientY
  if (Math.abs(dx) > dragThreshold || Math.abs(dy) > dragThreshold) {
    isDragging.value = true
  }
  x.value = startX + dx
  y.value = startY + dy
  emit('update:x', x.value)
  emit('update:y', y.value)
}

function onTouchEnd() {
  window.removeEventListener('touchmove', onTouchMove)
  window.removeEventListener('touchend', onTouchEnd)
}

function emitClickIfNotDragged() {
  if (!isDragging.value) {
    emit('click')
  }
}

onUnmounted(() => {
  window.removeEventListener('mousemove', onMouseMove)
  window.removeEventListener('mouseup', onMouseUp)
  window.removeEventListener('touchmove', onTouchMove)
  window.removeEventListener('touchend', onTouchEnd)
})
</script>

<style scoped>
@reference "tailwindcss";

.floating-bubble {
  @apply fixed z-[600] flex items-center justify-center
    w-12 h-12 rounded-full bg-[var(--bg-card)] border border-[var(--border-primary)]
    text-[var(--text-primary)] shadow-[var(--shadow-lg)]
    cursor-pointer select-none
    hover:bg-[var(--bg-hover)] transition-colors duration-120 ease-out
    focus-visible:ring-2 focus-visible:ring-offset-2
    focus-visible:rounded-full
    focus-visible:ring-offset-[var(--bg-card)]
    focus-visible:ring-[var(--accent)];
  @apply bg-transparent border-solid;
}
</style>
