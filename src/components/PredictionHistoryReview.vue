<script setup lang="ts">
import { computed } from 'vue'
import type { PredictionReviewPeriod } from '@/types/predictionReview'
import { reviewDateRange, reviewDirection, isSupplementaryReview } from '@/utils/predictionReview'
import { historyReturnText } from '@/utils/predictionHistory'
import PredictionHistoryCard from '@/components/PredictionHistoryCard.vue'
import PredictionHistoryDisclosure from '@/components/PredictionHistoryDisclosure.vue'
const props = defineProps<{ period: PredictionReviewPeriod }>()
const checked = computed(() => {
  const outcome = props.period.historyOutcome
  return outcome?.status === 'CHECKED' ? outcome : undefined
})
const time = (value: string) => new Date(value).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })
</script>

<template>
  <PredictionHistoryCard
    :direction="reviewDirection(period)"
    :tone="period.decision.toLowerCase()"
    :analysis-at="period.analysisAt"
    :confidence="period.decision !== 'ABSTAIN' ? '判断把握较低' : undefined"
    :actual="checked && historyReturnText(checked.navReturn)"
    :result="checked && (checked.matches ? '方向相符' : '方向不符')"
    :result-tone="checked && (checked.matches ? 'correct' : 'incorrect')"
  >
    <template #dates>
      {{ reviewDateRange(period) }}
    </template>
    <template #details>
      <template v-if="!checked">
        <p v-if="period.historyOutcome?.status === 'WAITING_NAV'">
          净值待齐
        </p>
        <p v-else-if="period.kind === 'RETROSPECTIVE'">
          区间已结束
        </p>
        <p v-else-if="period.kind === 'CONDITIONAL_OUTLOOK'">
          半年条件展望 · 终点待核
        </p>
        <p v-else-if="isSupplementaryReview(period)">
          区间内补充判断 · 非事前预测
        </p>
      </template>
      <p v-if="period.decision === 'ABSTAIN'">
        {{ period.awaitingReason || period.summary }}
      </p>
    </template>
    <template #action>
      <PredictionHistoryDisclosure
        label="查看当时依据"
        :title="`${period.startDate} · ${period.horizonId === 'T1' ? '一日' : period.horizonId === 'T5_V1' ? '五日' : period.horizonId === 'T20_V1' ? '二十日' : '半年'}判断依据`"
      >
        <p>
          {{ reviewDirection(period) }} · {{ reviewDateRange(period) }}<br>分析于 {{ time(period.analysisAt) }}
        </p>
        <p>{{ period.summary }}</p>
        <p><b>主要依据：</b>{{ period.primaryReason }}</p>
        <p><b>相反因素：</b>{{ period.counterReason }}</p>
        <p
          v-for="condition in period.conditions"
          :key="condition"
        >
          <b>改变条件：</b>{{ condition }}
        </p>
        <p
          v-for="limitation in period.limitations"
          :key="limitation"
        >
          {{ limitation }}
        </p>
        <p>判断把握较低，不代表实际收益；未纳入准确率统计。</p>
      </PredictionHistoryDisclosure>
    </template>
  </PredictionHistoryCard>
</template>
