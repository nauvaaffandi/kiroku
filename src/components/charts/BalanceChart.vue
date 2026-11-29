<template>
  <div class="balance-chart">
    <VChart
      :options="options"
      :style="{ height: chartHeight, width: '100%' }"
      class="chart-canvas"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { LineChart } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent
} from 'echarts/components'

use([LineChart, GridComponent, TooltipComponent])

interface ChartPoint {
  date: string
  balance: number
}

interface Props {
  data: ChartPoint[]
  height?: string
}

const props = defineProps<Props>()

const chartHeight = computed(() => props.height ?? '200px')

const options = computed(() => ({
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'cross' },
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderColor: '#ccc',
    borderWidth: 1,
    textStyle: { color: '#333' }
  },
  xAxis: {
    type: 'category',
    data: props.data.map((p) => p.date),
    boundaryGap: false,
    axisLine: { show: true },
    axisLabel: { show: true, fontSize: 11 }
  },
  yAxis: {
    type: 'value',
    axisLabel: { show: true, fontSize: 11 }
  },
  series: [
    {
      type: 'line',
      data: props.data.map((p) => p.balance),
      smooth: true,
      symbolSize: 4,
      areaStyle: { opacity: 0.1 },
      itemStyle: { borderWidth: 2 },
      lineStyle: { width: 2 }
    }
  ]
}))
</script>

<style scoped>
@reference "tailwindcss";

.balance-chart {
  @apply w-full;
}

.chart-canvas {
  @apply w-full;
}
</style>
