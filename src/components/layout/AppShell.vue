<template>
  <div class="app-shell">
    <div class="app-body">
      <aside
        ref="railEl"
        class="sidebar-rail"
        :class="{ 'sidebar-overlay': uiStore.sidebarOpen }"
        :style="{ width: sidebarWidth + 'px' }"
      >
        <Sidebar />
      </aside>

      <div v-if="uiStore.sidebarOpen" class="sidebar-backdrop" @click="uiStore.toggleSidebar"></div>

      <div class="main-wrapper" :style="{ marginLeft: uiStore.sidebarOpen ? sidebarWidth + 'px' : '0px' }">
        <header class="app-header">
          <Header @toggle-sidebar="uiStore.toggleSidebar" />
        </header>

        <main class="app-main">
          <router-view v-slot="{ Component }">
            <transition
              mode="out-in"
              appear
              @leave="onPageLeave"
              @enter="onPageEnter"
            >
              <component :is="Component" />
            </transition>
          </router-view>
        </main>
      </div>
    </div>

    <ToastContainer />
    <RefreshBubbleWidget />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { useUIStore } from '@/stores/ui'
import { attachHorizontalSwipe } from '@/utils/swipeGesture'
import { gsap } from 'gsap'

import Sidebar from './Sidebar.vue'
import Header from './Header.vue'
import ToastContainer from '@/components/shared/ToastContainer.vue'
import RefreshBubbleWidget from '@/widgets/devtools/RefreshBubbleWidget.vue'

const uiStore = useUIStore()
const railEl = ref<HTMLElement | null>(null)
const sidebarWidth = computed(() => (uiStore.sidebarOpen ? 280 : 64))

const LEAVE_DURATION = 0.15
const ENTER_DURATION = 0.4
const ENTER_DELAY = 0.12

const onPageLeave = (el: Element, done: () => void) => {
  gsap.to(el, {
    x: '100%',
    opacity: 0,
    duration: LEAVE_DURATION,
    ease: 'power2.in',
    clearProps: 'all',
    onComplete: done,
  })
}

const onPageEnter = (el: Element, done: () => void) => {
  gsap.fromTo(
    el,
    { x: '100%', opacity: 0 },
    {
      x: 0,
      opacity: 1,
      duration: ENTER_DURATION,
      delay: ENTER_DELAY,
      ease: 'power2.out',
      clearProps: 'all',
      onComplete: done,
    }
  )
}

let unbindSwipe: (() => void) | null = null

watch(railEl, (el) => {
  if (unbindSwipe) unbindSwipe()
  unbindSwipe = null
  if (el) {
    unbindSwipe = attachHorizontalSwipe(el, {
      holdMs: 100,
      distancePx: 48,
      onSwipeLeft: () => { if (uiStore.sidebarOpen) uiStore.toggleSidebar() },
      onSwipeRight: () => { if (!uiStore.sidebarOpen) uiStore.toggleSidebar() },
    })
  }
}, { immediate: true })

onBeforeUnmount(() => {
  if (unbindSwipe) unbindSwipe()
})
</script>

<style scoped>
@reference "tailwindcss";

.app-shell {
  @apply flex flex-col m-auto w-full max-w-[480px] bg-[var(--bg-primary)];
  min-height: 100dvh;
  position: relative;
  overflow-x: hidden;
}

.app-body {
  @apply flex flex-1 min-h-[100dvh] min-w-0;
  position: relative;
  min-h: 0;
}

.sidebar-rail {
  @apply flex-shrink-0 border-r min-w-0 border-[var(--border-primary)] bg-[var(--bg-card)];
  position: sticky;
  overflow-x: hidden;
  overflow-y: auto;
  touch-action: pan-y;
  transition: width 0.3s ease;
  margin-top: env(safe-area-inset-top);
}

.sidebar-rail.sidebar-overlay {
  position: absolute;
  top: env(safe-area-inset-top);
  left: 0;
  z-index: 40;
  height: 100%;
}

.sidebar-backdrop {
  position: absolute;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.4);
  z-index: 35;
}

.main-wrapper {
  @apply flex-1 flex flex-col min-h-0 min-w-0;
  transition: margin-left 0.3s ease;
}

.app-header {
  position: sticky;
  top: env(safe-area-inset-top);
  z-index: 100;
  @apply bg-[var(--bg-card)] border-b border-[var(--border-primary)];
}

.app-main {
  @apply flex-1 p-4 w-full;
  padding-top: env(safe-area-inset-top);
  padding-bottom: calc(env(safe-area-inset-bottom) + 1rem);
}
</style>
