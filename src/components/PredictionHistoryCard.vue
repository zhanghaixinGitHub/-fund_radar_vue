<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  direction: string
  tone: string
  analysisAt: string
  confidence?: string
  actual?: string
  result?: string
  resultTone?: string
}>()

const analysisTime = computed(() => {
  const date = new Date(props.analysisAt)
  return Number.isNaN(date.getTime()) ? '时间暂缺'
    : date.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })
})
</script>

<template>
  <div class="history-card">
    <strong
      class="history-direction"
      :class="`tone-${tone}`"
    >{{ direction }}</strong>
    <p v-if="confidence">
      {{ confidence }}
    </p>
    <p class="history-dates">
      <slot name="dates" />
    </p>
    <p v-if="actual || result">
      <template v-if="actual">
        实际涨跌 {{ actual }}{{ result ? ' · ' : '' }}
      </template>
      <b
        v-if="result && (resultTone === 'correct' || resultTone === 'incorrect')"
        class="history-result"
        :class="`is-${resultTone}`"
      >{{ result }}</b>
      <template v-else>
        {{ result }}
      </template>
    </p>
    <slot name="details" />
    <p class="history-time">
      分析于 {{ analysisTime }}
    </p>
    <div class="history-card-action">
      <slot name="action" />
    </div>
  </div>
</template>

<style scoped>
.history-card { display: flex; flex: 1; flex-direction: column; min-width: 0; color: var(--history-muted); font-size: 12px; line-height: 1.65; }
.history-direction { display: block; margin-top: 14px; font-size: 23px; line-height: 1.5; font-weight: 600; }
.tone-up, .history-result.is-correct { color: var(--history-rise); }
.tone-down { color: var(--history-fall); }
.history-card > p, .history-card > :slotted(p) { margin: 0 0 12px; }
.history-result { white-space: nowrap; }
.history-result.is-incorrect { color: var(--history-incorrect); }
.history-dates, .history-time { font-variant-numeric: tabular-nums; }
.history-card-action { margin-top: auto; }
.history-card-action > :slotted(button) { width: 100%; gap: 8px; font: inherit; font-size: 13px; }
</style>
