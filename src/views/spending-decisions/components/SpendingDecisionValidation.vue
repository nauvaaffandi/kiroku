<template>
  <div class="validation-wrap">
    <p class="validation-intro">{{ t('spendingDecisions.validation.intro') }}</p>

    <div class="questions-list">
      <div
        v-for="q in questions"
        :key="q.id"
        class="question-card"
      >
        <div class="question-text">{{ questionText(q.id) }}</div>
        <div class="answer-options">
          <button
            v-for="ans in answerOptions"
            :key="ans.id"
            class="answer-btn"
            :class="{ 'answer-btn--selected': selectedAnswers[q.id] === ans.id }"
            @click="selectAnswer(q.id, ans.id)"
          >
            {{ t(ans.labelKey) }}
          </button>
        </div>
      </div>
    </div>

    <div class="validation-actions">
      <BaseButton
        variant="secondary"
        size="sm"
        @click="$emit('extend', 72)"
      >
        {{ t('spendingDecisions.btn.extend3d') }}
      </BaseButton>
      <BaseButton
        variant="danger"
        size="sm"
        :disabled="!canReject"
        @click="handleReject"
      >
        {{ t('spendingDecisions.btn.reject') }}
      </BaseButton>
      <BaseButton
        variant="primary"
        size="sm"
        :disabled="!canApprove"
        @click="handleApprove"
      >
        {{ t('spendingDecisions.btn.approve') }}
      </BaseButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/locales'
import type { SpendingDecision } from '@/types/spending-decision'
import { BaseButton } from '@/components/ui'
import { SPENDING_DECISION_REFLECTION_QUESTIONS, REFLECTION_ANSWER_OPTIONS } from '@/definitions/data/spending-decision-questions'

const props = defineProps<{
  decision: SpendingDecision | null
}>()

const emit = defineEmits<{
  approve: []
  reject: []
  extend: [hours: number]
  'answers-change': [answers: Record<string, 'yes' | 'no' | 'unsure'>]
  close: []
}>()

const { t } = useI18n()

const questions = SPENDING_DECISION_REFLECTION_QUESTIONS

const answerOptions = [
  { id: 'yes', labelKey: REFLECTION_ANSWER_OPTIONS.yes },
  { id: 'no', labelKey: REFLECTION_ANSWER_OPTIONS.no },
  { id: 'unsure', labelKey: REFLECTION_ANSWER_OPTIONS.unsure },
]

const selectedAnswers = computed(() => {
  return props.decision?.reflectionAnswers || {}
})

const questionText = (id: string) => {
  const map: Record<string, string> = {
    q1_still_want: t('spendingDecisions.validation.question.stillWant'),
    q2_genuine_need: t('spendingDecisions.validation.question.genuineNeed'),
    q3_usage_frequency: t('spendingDecisions.validation.question.usageFrequency'),
    q4_financial_goals: t('spendingDecisions.validation.question.financialGoals'),
    q5_without_advertisement: t('spendingDecisions.validation.question.withoutAdvertisement'),
  }
  return map[id] || id
}

const selectAnswer = (qId: string, ansId: string) => {
  if (!props.decision) return
  const answers = { ...props.decision.reflectionAnswers, [qId]: ansId }
  emit('answers-change', answers as Record<string, 'yes' | 'no' | 'unsure'>)
}

const canApprove = computed(() => {
  return props.decision?.status === 'ready_for_validation'
})

const canReject = computed(() => {
  return props.decision?.status === 'ready_for_validation'
})

const handleApprove = () => {
  emit('approve')
}

const handleReject = () => {
  emit('reject')
}
</script>

<style scoped>
@reference "tailwindcss";

.validation-wrap {
  @apply flex flex-col gap-4;
}

.validation-intro {
  @apply text-[var(--text-secondary)] text-sm leading-relaxed;
}

.questions-list {
  @apply flex flex-col gap-3;
}

.question-card {
  @apply flex flex-col gap-2 px-3 py-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-card)] dark:bg-[var(--bg-card)];
}

.question-text {
  @apply font-semibold text-[var(--text-primary)] text-sm leading-relaxed;
}

.answer-options {
  @apply flex flex-wrap gap-2;
}

.answer-btn {
  @apply flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-sm border border-[var(--border-primary)] text-xs font-medium transition-colors cursor-pointer text-[var(--text-secondary)] bg-transparent hover:bg-[var(--bg-hover)];
}

.answer-btn--selected {
  @apply border-[var(--accent)] bg-[var(--accent-light)] text-[var(--accent)];
}

.validation-actions {
  @apply flex items-center justify-end gap-2;
}
</style>
