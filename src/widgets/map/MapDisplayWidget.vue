<template>
  <div class="map-display-widget" :aria-label="t('map.showMap')">
    <div class="map-container" ref="mapRef"></div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from '@/locales'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const { t } = useI18n()

const props = defineProps<{
  lat?: number
  lng?: number
  zoom?: number
}>()

const mapRef = ref<HTMLDivElement | null>(null)
let mapInstance: L.Map | null = null
let markerInstance: L.Marker | null = null

const center = computed(() => [props.lat ?? 35.6762, props.lng ?? 139.6503] as [number, number])

const initMap = () => {
  const el = mapRef.value
  if (!el || mapInstance) return
  mapInstance = L.map(el).setView(center.value, props.zoom ?? 13)
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap'
  }).addTo(mapInstance)
  markerInstance = L.marker(center.value).addTo(mapInstance)
}

watch(center, () => {
  if (!mapInstance) return
  mapInstance.setView(center.value, props.zoom ?? 13)
  if (markerInstance) {
    markerInstance.setLatLng(center.value)
  }
})

nextTick(() => initMap())
</script>

<style scoped>
@reference "tailwindcss";

.map-display-widget {
  @apply rounded-[14px] border bg-[var(--bg-card)] border-[var(--border-primary)];
}
.map-container {
  @apply w-full h-[300px] rounded-[var(--radius-sm)] relative z-[1] border border-[var(--border-primary)];
}
</style>
