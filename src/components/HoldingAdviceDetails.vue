<script setup lang="ts">
import type { DecisionReport, HoldingAdviceBrief } from '@/types/multiPrediction'
import { computed } from 'vue'
import PredictionHistoryDisclosure from '@/components/PredictionHistoryDisclosure.vue'
import { holdingKeyEvidence, holdingQualityRows, holdingImportantLimits } from '@/utils/holdingAdvicePresentation'
const props = defineProps<{ report: DecisionReport; compact?: boolean; brief?: HoldingAdviceBrief | null; simplified?: boolean }>()
// 初次留档保留原文；日常界面不展示其中的计算方法或后台处理说明。
const businessFacts = computed(() => props.report.facts.filter(item => !/Java|fund_profile|TUSHARE|ACCUMULATED|本项目按|分项占比合成/.test(item)))
const keyEvidence = computed(() => holdingKeyEvidence(props.report))
const qualityRows = computed(() => holdingQualityRows(props.report.qualityAssessment))
// 只合并完全重复的分项结论；同名费用诊断等额外事实仍完整保留。
const otherFacts = computed(() => businessFacts.value.filter(fact => !qualityRows.value.some(row => fact.trim() === `${row.title}：${row.text}`.trim())))
const importantLimits = computed(() => holdingImportantLimits(props.report))
const action = computed(() => props.report.decision)
const changedAction = computed(() => action.value === 'REDUCE' || action.value === 'AVOID')
const showExecutionLimits = computed(() => props.report.fundCode !== '008888')
const overlapReason = computed(() => {
  const snapshot = props.report.diagnosisSnapshot?.disclosedOverlap
  const amount = snapshot?.additionalAmount ?? ''
  const usedInAdvice = props.report.executionConstraints.some(text => text.includes('持仓重叠') && text.includes('暂缓加仓'))
  if (!props.simplified || (!props.brief && props.report.applicability !== 'CURRENT')) return null
  if (!snapshot?.checked || !/^\d+(?:\.\d+)?$/.test(amount))
    return props.brief ? '当时的持仓重叠仍待核实。' : null
  if (Number(amount) === 0)
    return props.brief ? '按当时可比的已披露持仓，未查到其他基金持有同一批股票。' : null
  if (!props.brief && !usedInAdvice) return null
  const treatment = usedInAdvice && !changedAction.value ? '，这部分已计入加仓判断' : ''
  return `按当时已披露的持仓估算，你持有的其他基金约有${amount}元也投向同一批股票${treatment}。`
})
const reasonHeading = computed(() => action.value === 'REDUCE' ? '为什么考虑减仓' : action.value === 'AVOID' ? '为什么暂缓操作' : '为什么先持有')
const reductionCondition = computed(() => props.simplified && !props.brief && props.report.applicability === 'CURRENT'
  ? props.report.reassessmentConditions?.find(text => /(?:考虑|判断|评估)(?:是否)?减仓/.test(text))
  : undefined)
const horizonLabel = (value: string) => ({ T1: '一日', T5_V1: '五日', T20_V1: '二十日', M6_V1: '半年' }[value] ?? '本周期')
const directionLabel = (value: string) => ({ UP: '偏上', DOWN: '偏下', FLAT: '基本持平', ABSTAIN: '暂不判断' }[value] ?? '暂不判断')
const time = (value: string) => new Date(value).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })
const eventTime = (value: string) => new Date(value).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
</script>
<template>
  <div class="holding-advice-details">
    <template v-if="brief">
      <dl class="advice-brief">
        <div>
          <dt>{{ reasonHeading }}</dt>
          <dd>
            <p
              v-for="reason in brief.reasons"
              :key="reason"
            >{{ reason }}</p>
            <p v-if="overlapReason">{{ overlapReason }}</p>
          </dd>
        </div>
        <div class="advice-brief-reconsider">
          <dt>{{ changedAction ? '什么情况下重新评估' : '什么时候考虑减仓' }}</dt>
          <dd>
            <p>{{ brief.reconsider }}</p>
            <p class="advice-date">
              依据截至 {{ time(brief.sourceCutoff) }}
              <template v-if="brief.estimatedEndDate">
                · 二十日预计到期 {{ brief.estimatedEndDate }}，正式估值日待确认
              </template>
            </p>
          </dd>
        </div>
      </dl>
      <section
        v-if="brief.companies.length"
        aria-label="近期公告与前十大公司影响"
      >
        <h3>{{ report.fundCode === '002112' ? '近期公告与前十大公司影响' : '前十家公司对基金的影响' }}</h3>
        <p class="advice-coverage">
          按 {{ brief.holdingAsOf }} 季报{{ report.fundCode === '008888' ? '合并基金直接持股与底层ETF间接持股' : '披露的前十大股票' }}，约占基金净资产 {{ brief.coveragePct }}%。
        </p>
        <table class="company-advice">
          <thead>
            <tr><th scope="col">重仓公司</th><th scope="col">最近事项与对基金的影响</th></tr>
          </thead>
          <tbody>
            <tr
              v-for="company in brief.companies"
              :key="company.stockCode"
            >
              <th scope="row">
                <strong>{{ company.name }}</strong>
                <span>{{ company.weightPct }}%</span>
              </th>
              <td>
                <time v-if="company.publishedAt">{{ eventTime(company.publishedAt) }}</time>
                <strong>{{ company.impact }}</strong>
                <p>{{ company.reason }}</p>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>
    <p v-if="!brief">{{ report.summary }}</p>
    <p
      v-if="!brief && report.dataAsOf"
      class="advice-date"
    >
      评分考察日 {{ report.dataAsOf }} · 生成于 {{ time(report.generatedAt) }}
    </p>
    <section
      v-if="!brief && keyEvidence.length"
      aria-label="关键依据"
    >
      <h3>{{ compact ? '关键依据' : '为什么这样建议' }}</h3>
      <ul class="key-evidence">
        <li
          v-for="item in keyEvidence"
          :key="item.title"
        >
          <strong>{{ item.title }}</strong><span>{{ item.text }}</span>
        </li>
      </ul>
      <p
        v-if="compact"
        class="advice-date"
      >
        以上为依据摘录，完整分析保留具体条件与反对因素。
      </p>
    </section>
    <p v-if="!brief && overlapReason">{{ overlapReason }}</p>
    <section
      v-if="reductionCondition"
      aria-label="什么时候考虑减仓"
    >
      <h3>什么时候考虑减仓</h3>
      <p>{{ reductionCondition }}</p>
    </section>
    <section v-if="!brief && report.missingOptionalFactors.length">
      <h3>{{ compact ? '尚缺依据' : '本次缺少什么' }}</h3>
      <ul>
        <li
          v-for="item in report.missingOptionalFactors"
          :key="item"
        >
          {{ item }}
        </li>
      </ul>
    </section>
    <section v-if="showExecutionLimits && !simplified && !brief && compact && importantLimits.length">
      <h3>操作前留意</h3>
      <ul>
        <li
          v-for="item in importantLimits"
          :key="item"
        >
          {{ item }}
        </li>
      </ul>
    </section>
    <div
      v-if="!simplified && (!compact || brief)"
      :key="report.reportId"
      class="advice-detail-links"
      role="group"
      aria-label="查看建议依据"
    >
      <PredictionHistoryDisclosure
        v-if="qualityRows.length"
        title="基金质量与评分分项"
        label="基金质量与评分分项"
        close-label="关闭基金质量与评分分项"
      >
        <p
          v-if="brief && report.dataAsOf"
          class="advice-date"
        >
          评分考察日 {{ report.dataAsOf }}
        </p>
        <dl class="quality-list">
          <div
            v-for="item in qualityRows"
            :key="item.title"
          >
            <dt>{{ item.title }}</dt><dd>{{ item.text }}</dd>
          </div>
        </dl>
      </PredictionHistoryDisclosure>
      <PredictionHistoryDisclosure
        v-if="report.periodAssessments?.length"
        title="不同周期的依据与分歧"
        label="不同周期的依据与分歧"
        close-label="关闭不同周期的依据与分歧"
      >
        <section
          v-for="period in report.periodAssessments"
          :key="period.horizonId"
          class="advice-period"
        >
          <h4>{{ horizonLabel(period.horizonId) }} · {{ period.kind === 'RETROSPECTIVE' ? '已结束，仅供回看' : period.kind === 'CONDITIONAL_OUTLOOK' ? '有条件展望' : (period.kind === 'ESTIMATED_OUTLOOK' ? '参考' : '') + directionLabel(period.decision) }}</h4>
          <p>{{ period.startDate }} → {{ period.estimatedEndDate ? `预计 ${period.estimatedEndDate}（待确认）` : period.endDate || '实际结束日期待核' }}</p>
          <p>{{ period.summary }}</p>
          <p v-if="period.primaryReason">{{ period.primaryReason }}</p>
          <p v-if="period.counterReason">
            反对因素与取舍：{{ period.counterReason }}
          </p>
          <ul v-if="period.limitations.length">
            <li
              v-for="item in period.limitations"
              :key="item"
            >
              {{ item }}
            </li>
          </ul>
          <p class="advice-date">
            资料截至 {{ time(period.sourceCutoff) }}
          </p>
        </section>
      </PredictionHistoryDisclosure>
      <PredictionHistoryDisclosure
        v-if="otherFacts.length || report.neutralEvidence?.length"
        title="诊断与其他已知事实"
        label="诊断与其他已知事实"
        close-label="关闭诊断与其他已知事实"
      >
        <ul v-if="otherFacts.length">
          <li
            v-for="item in otherFacts"
            :key="item"
          >
            {{ item }}
          </li>
        </ul>
        <ul v-if="report.neutralEvidence?.length">
          <li
            v-for="item in report.neutralEvidence"
            :key="item"
          >
            {{ item }}
          </li>
        </ul>
      </PredictionHistoryDisclosure>
      <PredictionHistoryDisclosure
        v-if="brief && showExecutionLimits"
        title="操作限制与复查条件"
        label="操作限制与复查条件"
        close-label="关闭操作限制与复查条件"
      >
        <p class="advice-date">生成于 {{ time(report.generatedAt) }}</p>
        <section v-if="report.missingOptionalFactors.length">
          <h3>本次缺少什么</h3>
          <ul>
            <li
              v-for="item in report.missingOptionalFactors"
              :key="item"
            >
              {{ item }}
            </li>
          </ul>
        </section>
        <h3>操作前需要留意</h3>
        <p v-if="report.personalAssessment">{{ report.personalAssessment }}</p>
        <ul>
          <li
            v-for="item in report.executionConstraints"
            :key="item"
          >
            {{ item }}
          </li>
        </ul>
        <h3>什么变化后需要再看</h3>
        <ul>
          <li
            v-for="item in report.reassessmentConditions"
            :key="item"
          >
            {{ item }}
          </li>
        </ul>
        <p class="advice-date">
          本份操作判断最迟适用至 {{ time(report.validUntil) }}，期间资料或个人安排变化也需要重新评估。这里只保存建议，不自动操作模拟账户。
        </p>
      </PredictionHistoryDisclosure>
    </div>
    <template v-if="!simplified && !brief && !compact">
      <template v-if="showExecutionLimits">
        <h3>操作前需要留意</h3>
        <p v-if="report.personalAssessment">{{ report.personalAssessment }}</p>
        <ul>
          <li v-for="item in report.executionConstraints" :key="item">{{ item }}</li>
        </ul>
      </template>
      <h3>什么变化后需要再看</h3>
      <ul>
        <li
          v-for="item in report.reassessmentConditions"
          :key="item"
        >
          {{ item }}
        </li>
      </ul>
      <p class="advice-date">
        本份操作判断最迟适用至 {{ time(report.validUntil) }}，期间资料或个人安排变化也需要重新评估。这里只保存建议，不自动操作模拟账户。
      </p>
    </template>
  </div>
</template>
<style scoped>
.holding-advice-details { overflow-wrap:anywhere; }
.holding-advice-details p,.holding-advice-details li { line-height:1.8; }
.holding-advice-details h3 { font-size:16px; margin:24px 0 8px; }
.holding-advice-details h4 { font-size:14px; margin:0 0 8px; }
.advice-brief { margin:16px 0 0; }
.advice-brief > div { margin:0 0 12px; }
.advice-brief dt { font-weight:650; margin:0 0 2px; }
.advice-brief dd { margin:0; line-height:1.65; }
.advice-brief dd p { margin:0; }
.advice-brief dd p + p { margin-top:6px; }
.advice-brief .advice-brief-reconsider { border-top:1px solid var(--ui-line); padding-top:12px; }
.advice-coverage { color:var(--color-text-secondary); margin:0 0 12px; }
.company-advice { width:100%; border-collapse:collapse; text-align:left; }
.company-advice th,.company-advice td { vertical-align:top; padding:12px 8px; border-bottom:1px solid var(--ui-line); }
.company-advice th:first-child { width:18%; min-width:6rem; padding-left:0; }
.company-advice th span { display:block; color:var(--color-text-secondary); font-weight:400; margin-top:4px; }
.company-advice td p { margin:4px 0 0; }
.company-advice td time { display:block; color:var(--ui-muted); font-size:12px; margin-bottom:4px; }
.advice-detail-links {
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:4px 24px;
  margin-top:16px;
}
.advice-detail-links :deep(button.history-disclosure) {
  --button-fill:transparent;
  --button-outline:transparent;
  --button-padding-inline:0px;
  width:auto;
  justify-content:flex-start;
  font-size:0.875rem;
  text-underline-offset:3px;
}
.advice-detail-links :deep(button.history-disclosure:hover) { text-decoration:underline; }
.advice-date { color:var(--ui-muted); font-size:12px; }
.advice-period { padding:16px 0; border-bottom:1px solid var(--ui-line); }
.key-evidence { padding-left:20px; }
.key-evidence li { margin:10px 0; }
.key-evidence strong { display:block; font-weight:600; }
.key-evidence span { display:block; }
.quality-list { margin:8px 0 0; }
.quality-list > div { padding:12px 0; border-bottom:1px solid var(--ui-line); }
.quality-list dt { font-weight:600; }
.quality-list dd { margin:6px 0 0; line-height:1.8; }
</style>
