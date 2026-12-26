<template>
  <div class="calendar-view">
    <CalendarHeaderWidget
      :year="year"
      :month="month"
      v-model:selectedAccount="selectedAccount"
      :accounts="accounts"
      @prev="prevMonth"
      @next="nextMonth"
      @today="goToday"
      @update:selectedAccount="fetchCalendar"
    />

    <CalendarGridWidget
      v-if="!loading"
      :calendarDays="calendarDays"
      @open-detail="openDayDetail"
    />

    <div v-else class="calendar-loading">
      <div class="skeleton skeleton-card calendar-loading-card"></div>
    </div>

    <DayDetailModalWidget
      :activeDay="activeDay"
      @close="activeDay = null"
      @add-transaction="openAddTransaction"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'
import { accountRepository, transactionRepository } from '@/repository'
import { useRepositoryProxy } from '@/composables/useRepositoryProxy'
import CalendarHeaderWidget from '@/views/calendar/components/CalendarHeaderWidget.vue'
import CalendarGridWidget from '@/views/calendar/components/CalendarGridWidget.vue'
import DayDetailModalWidget from '@/views/calendar/components/DayDetailModalWidget.vue'
import type { DisplayDay } from '@/types'

const router = useRouter()
const acctRepo = useRepositoryProxy(accountRepository, 'account')
const txRepo = useRepositoryProxy(transactionRepository, 'transaction')

const loading = ref(true)
const currentDate = ref(new Date())
const selectedAccount = ref('')
const calendarData = ref<Map<string, any>>(new Map())
const activeDay = ref<DisplayDay | null>(null)

const year = computed(() => currentDate.value.getFullYear())
const month = computed(() => currentDate.value.getMonth() + 1)
const accounts = ref<any[]>([])

const calendarDays = computed(() => {
  const y = year.value
  const m = month.value
  const firstDayOfMonth = new Date(y, m - 1, 1)
  const lastDayOfMonth = new Date(y, m, 0)

  const days: DisplayDay[] = []
  const todayStr = dayjs().format('YYYY-MM-DD')

  const firstWeekday = firstDayOfMonth.getDay()
  for (let i = firstWeekday - 1; i >= 0; i--) {
    const d = new Date(y, m - 1, -i)
    const dateStr = dayjs(d).format('YYYY-MM-DD')
    const backendDay = calendarData.value.get(dateStr)
    days.push({
      date: dateStr,
      dayNumber: d.getDate(),
      isCurrentMonth: false,
      isToday: dateStr === todayStr,
      transactions: backendDay?.transactions || [],
      scheduled: backendDay?.scheduled || [],
      projectedBalance: backendDay?.projected_balance || 0
    })
  }

  for (let i = 1; i <= lastDayOfMonth.getDate(); i++) {
    const d = new Date(y, m - 1, i)
    const dateStr = dayjs(d).format('YYYY-MM-DD')
    const backendDay = calendarData.value.get(dateStr)
    days.push({
      date: dateStr,
      dayNumber: i,
      isCurrentMonth: true,
      isToday: dateStr === todayStr,
      transactions: backendDay?.transactions || [],
      scheduled: backendDay?.scheduled || [],
      projectedBalance: backendDay?.projected_balance || 0
    })
  }

  const remainingCells = 42 - days.length
  for (let i = 1; i <= remainingCells; i++) {
    const d = new Date(y, m, i)
    const dateStr = dayjs(d).format('YYYY-MM-DD')
    const backendDay = calendarData.value.get(dateStr)
    days.push({
      date: dateStr,
      dayNumber: d.getDate(),
      isCurrentMonth: false,
      isToday: dateStr === todayStr,
      transactions: backendDay?.transactions || [],
      scheduled: backendDay?.scheduled || [],
      projectedBalance: backendDay?.projected_balance || 0
    })
  }

  return days
})

function prevMonth() {
  currentDate.value = new Date(year.value, month.value - 2, 1)
  fetchCalendar()
}

function nextMonth() {
  currentDate.value = new Date(year.value, month.value, 1)
  fetchCalendar()
}

function goToday() {
  currentDate.value = new Date()
  fetchCalendar()
}

async function fetchCalendar() {
  loading.value = true
  try {
    const list = await txRepo.findAll()
    const map = new Map<string, any>()
    for (const t of list) {
      const d = String(t.date_time ?? '').slice(0, 10)
      if (!d) continue
      if (!map.has(d)) map.set(d, { transactions: [], scheduled: [], projected_balance: 0 })
      map.get(d).transactions.push(t)
    }
    calendarData.value = map
  } catch (e) {
    console.error('Failed to build calendar:', e)
  } finally {
    loading.value = false
  }
}

function openDayDetail(day: DisplayDay) {
  activeDay.value = day
}

function openAddTransaction(date: string) {
  router.push({ path: '/transactions/new', query: { date } })
}

onMounted(async () => {
  accounts.value = await acctRepo.findAll()
  await fetchCalendar()
})
</script>

<style scoped>
@reference "tailwindcss";

.calendar-view {
  @apply mx-auto p-4 flex flex-col gap-4 w-full max-w-[480px];
}

.calendar-loading-card {
  @apply min-h-[400px];
}
</style>
