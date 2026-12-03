<template>
  <div class="map-picker-widget" aria-labelledby="map-picker-heading">
    <div class="map-picker-header">
      <h2 id="map-picker-heading">{{ t('map.pickLocation') }}</h2>
    </div>
    <div class="map-picker-body">
      <div class="map-container" ref="mapRef"></div>
      <p class="map-hint">{{ t('map.hint') }}</p>
      <p v-if="selected" class="map-selected">
        {{ t('map.selectedLabel', { lat: selected.lat.toFixed(4), lng: selected.lng.toFixed(4) }) }}
      </p>
    </div>
    <div class="map-picker-actions">
      <button class="map-btn-cancel" @click="cancel">{{ t('common.cancel') }}</button>
      <button class="map-btn-confirm" @click="confirm" :disabled="disabled || !selected">{{ t('common.confirm') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from '@/locales'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

type LatLng = { lat: number; lng: number }

const props = defineProps<{
  modelValue?: LatLng | null
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: LatLng | null]
  set: [value: LatLng]
}>()

const { t } = useI18n()
const mapRef = ref<HTMLDivElement | null>(null)
const selected = ref<LatLng | null>(props.modelValue ?? null)
let mapInstance: L.Map | null = null
let markerInstance: L.Marker | null = null

const disabled = computed(() => props.disabled ?? false)

watch(() => props.modelValue, (val) => {
  selected.value = val ?? null
  if (mapInstance && markerInstance && val) {
    markerInstance.setLatLng([val.lat, val.lng])
    mapInstance.panTo([val.lat, val.lng])
  }
})

watch(selected, (val) => {
  if (val) {
    emit('update:modelValue', { lat: val.lat, lng: val.lng })
  } else {
    emit('update:modelValue', null)
  }
})

const initMap = () => {
  const el = mapRef.value
  if (!el || mapInstance) return

  const center = (selected.value ? [selected.value.lat, selected.value.lng] : [35.6762, 139.6503]) as [number, number]

  mapInstance = L.map(el).setView(center, 13)
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap'
  }).addTo(mapInstance)

  if (selected.value) {
    markerInstance = L.marker([selected.value.lat, selected.value.lng]).addTo(mapInstance)
  }

  mapInstance.on('click', (e: L.LeafletMouseEvent) => {
    if (disabled.value) return
    const { lat, lng } = e.latlng
    selected.value = { lat, lng }
    if (markerInstance) {
      markerInstance.setLatLng([lat, lng])
    } else {
      markerInstance = L.marker([lat, lng]).addTo(mapInstance!)
    }
  })
}

const cancel = () => {
  selected.value = null
  emit('update:modelValue', null)
}

const confirm = () => {
  if (!selected.value || disabled.value) return
  emit('set', { lat: selected.value.lat, lng: selected.value.lng })
}

if (props.modelValue !== undefined) {
  selected.value = props.modelValue ?? null
}

nextTick(() => initMap())
</script>

<style scoped>
@reference "tailwindcss";

.map-picker-widget {
  @apply rounded-[14px] border p-4 bg-[var(--bg-card)] border-[var(--border-primary)] text-[var(--text-primary)];
  max-w-md;
}
.map-picker-header {
  @apply mb-3;
}
.map-picker-heading {
  @apply text-base font-semibold m-0;
}
.map-picker-body {
  @apply mb-3;
}
.map-container {
  @apply w-full h-[350px] rounded-[var(--radius-sm)] relative z-[1] border border-[var(--border-primary)];
}
.map-hint {
  @apply text-xs mt-1 text-center text-[var(--text-muted)];
}
.map-selected {
  @apply text-sm mt-1 text-center font-medium text-[var(--accent)];
}
.map-picker-actions {
  @apply flex items-center justify-between mt-2;
}
.map-btn-cancel,
.map-btn-confirm {
  @apply px-3 py-1.5 rounded-sm text-sm font-medium touch-manipulation;
}
.map-btn-cancel {
  @apply bg-[var(--bg-input)] border border-[var(--border-primary)] text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50;
}
.map-btn-confirm {
  @apply bg-[var(--accent)] text-white disabled:cursor-not-allowed disabled:opacity-50;
}
</style>
