<template>
  <div class="calculator-widget" aria-labelledby="calculator-heading">
    <div class="calculator-header">
      <h2 id="calculator-heading" class="calculator-heading">{{ t('calculator.title') }}</h2>
      <button class="calculator-clear-history" @click="clearHistory" :disabled="disabled" :aria-label="t('calculator.clearHistory')">
        {{ t('common.clear') }}
      </button>
    </div>

    <div class="calculator-display">
      <div class="calculator-operand">{{ currentOperation || '0' }}</div>
      <div class="calculator-result" :class="calculatorResultClass">{{ display }}</div>
      <div v-if="error" class="calculator-error">{{ error }}</div>
    </div>

    <div class="calculator-keypad">
      <button class="calc-btn calc-btn-clear" @click="handleClear" :disabled="disabled">{{ t('calculator.clear') }}</button>
      <button class="calc-btn calc-btn-backspace" @click="handleBackspace" :disabled="disabled">{{ t('calculator.backspace') }}</button>
      <button class="calc-btn calc-btn-percent" @click="handleAppend('%')" :disabled="disabled">%</button>
      <button class="calc-btn calc-btn-divide" @click="handleAppend('/')" :disabled="disabled">÷</button>

      <button class="calc-btn" @click="handleAppend('(')" :disabled="disabled">(</button>
      <button class="calc-btn" @click="handleAppend('7')" :disabled="disabled">7</button>
      <button class="calc-btn" @click="handleAppend('8')" :disabled="disabled">8</button>
      <button class="calc-btn" @click="handleAppend('9')" :disabled="disabled">9</button>
      <button class="calc-btn calc-btn-multiply" @click="handleAppend('*')" :disabled="disabled">×</button>

      <button class="calc-btn" @click="handleAppend(')')" :disabled="disabled">)</button>
      <button class="calc-btn" @click="handleAppend('4')" :disabled="disabled">4</button>
      <button class="calc-btn" @click="handleAppend('5')" :disabled="disabled">5</button>
      <button class="calc-btn" @click="handleAppend('6')" :disabled="disabled">6</button>
      <button class="calc-btn calc-btn-subtract" @click="handleAppend('-')" :disabled="disabled">−</button>

      <button class="calc-btn" @click="handleAppend('.')" :disabled="disabled">.</button>
      <button class="calc-btn" @click="handleAppend('1')" :disabled="disabled">1</button>
      <button class="calc-btn" @click="handleAppend('2')" :disabled="disabled">2</button>
      <button class="calc-btn" @click="handleAppend('3')" :disabled="disabled">3</button>
      <button class="calc-btn calc-btn-add" @click="handleAppend('+')" :disabled="disabled">+</button>

      <button class="calc-btn" @click="handleAppend('0')" :disabled="disabled">0</button>
      <button class="calc-btn calc-btn-equals" @click="handleEvaluate" :disabled="disabled">{{ t('calculator.equals') }}</button>
    </div>

    <div v-if="history.length" class="calculator-history">
      <h3 class="calculator-history-title">{{ t('calculator.history') }}</h3>
      <ul class="calculator-history-list">
        <li
          v-for="entry in history"
          :key="entry.at"
          class="calculator-history-item"
          :disabled="disabled"
          @click="handleHistoryPick(entry.result)"
        >
          <span class="calculator-history-expr">{{ entry.expression }}</span>
          <span class="calculator-history-result">= {{ entry.result }}</span>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { useI18n } from '@/locales'
import { useCalculator } from '@/composables'

const props = defineProps<{
  modelValue?: string | number
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string | number]
  'calculate': [result: { expression: string; result: number }]
  'clear': []
}>()

const { t } = useI18n()
const disabled = computed(() => props.disabled ?? false)

const {
  display,
  currentOperation,
  error,
  history,
  append,
  backspace,
  clear: clearCalc,
  setDisplay,
  evaluate,
  clearHistory
} = useCalculator()

if (props.modelValue !== undefined) {
  setDisplay(String(props.modelValue))
}

watch(() => props.modelValue, (val) => {
  if (val !== undefined) {
    setDisplay(String(val))
  }
})

watch(display, (val) => {
  emit('update:modelValue', val)
})

const handleAppend = (char: string) => {
  if (disabled.value) return
  append(char)
}

const handleBackspace = () => {
  if (disabled.value) return
  backspace()
}

const handleClear = () => {
  if (disabled.value) return
  clearCalc()
  emit('clear')
}

const handleEvaluate = () => {
  if (disabled.value) return
  const res = evaluate()
  emit('calculate', { expression: currentOperation.value, result: res })
}

const handleHistoryPick = (result: number) => {
  if (disabled.value) return
  setDisplay(result)
}

const calculatorResultClass = computed(() => ({
  'calc-result-error': error.value !== null
}))
</script>

<style scoped>
@reference "tailwindcss";

.calculator-widget {
  @apply rounded-[14px] border p-4 mb-6 bg-[var(--bg-card)] border-[var(--border-primary)] text-[var(--text-primary)];
  max-w-md;
}
.calculator-header {
  @apply flex items-center justify-between mb-3;
}
.calculator-heading {
  @apply text-xs font-medium m-0 text-[var(--text-muted)];
}
.calculator-clear-history {
  @apply text-xs font-medium no-underline text-[var(--accent)] hover:text-[var(--accent-hover)] hover:underline px-2 py-1 rounded-sm;
}
.calculator-display {
  @apply flex flex-col gap-1 p-3 rounded-[10px] mb-4 bg-[var(--bg-hover)] border border-[var(--border-primary)] text-right;
}
.calculator-operand {
  @apply text-[12px] font-medium m-0 text-[var(--text-muted)] whitespace-pre-wrap break-words;
}
.calculator-result {
  @apply text-[32px] font-bold tabular-nums m-0 leading-none;
}
.calc-result-error {
  @apply text-[var(--danger)];
}
.calculator-error {
  @apply text-[12px] font-medium m-0 text-[var(--danger)];
}
.calculator-keypad {
  @apply grid grid-cols-5 gap-2;
}
.calc-btn {
  @apply flex items-center justify-center h-12 rounded-[10px] bg-[var(--bg-input)] border border-[var(--border-primary)] text-[var(--text-primary)] text-lg font-medium disabled:cursor-not-allowed disabled:opacity-50 touch-manipulation;
}
.calc-btn-clear,
.calc-btn-backspace {
  @apply text-[var(--text-muted)];
}
.calc-btn-percent {
  @apply text-[var(--text-muted)];
}
.calc-btn-divide,
.calc-btn-multiply,
.calc-btn-subtract,
.calc-btn-add,
.calc-btn-equals {
  @apply bg-[var(--accent)] text-white;
}
.calc-btn-equals {
  @apply col-span-2;
}
.calculator-history {
  @apply mt-4 border-t pt-3;
}
.calculator-history-title {
  @apply text-[12px] font-medium m-0 mb-2 text-[var(--text-muted)];
}
.calculator-history-list {
  @apply list-none p-0 m-0 space-y-1;
}
.calculator-history-item {
  @apply flex items-center justify-between p-1.5 rounded-sm cursor-pointer hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-50;
}
.calculator-history-expr {
  @apply text-[13px] text-[var(--text-primary)] truncate max-w-[120px];
}
.calculator-history-result {
  @apply text-[13px] font-semibold tabular-nums text-[var(--accent)] shrink-0 whitespace-nowrap;
}
</style>
