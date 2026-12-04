<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { RatingSummary } from '@/api/fundRating'
import { formatRatingScore, ratingLabel } from '@/utils/fundRating'

/** 列表评级只负责展示；整行的详情跳转由父级链接统一承接，避免出现第二个点击入口。 */
const props = defineProps<{ value?: RatingSummary | null }>()
const now = ref(Date.now())
let timer: ReturnType<typeof globalThis.setTimeout> | undefined
/** 超过浏览器单次定时上限时继续安排下一段；长期打开也不能保留过期等级。 */
function refreshExpiry() {
  globalThis.clearTimeout(timer)
  now.value = Date.now()
  const expiry = props.value?.validUntil
  const delay = expiry ? Date.parse(expiry) - now.value : 0
  if (delay > 0) timer = globalThis.setTimeout(refreshExpiry, Math.min(delay + 1, 2_147_483_647))
}
watch(() => props.value?.validUntil, refreshExpiry, { immediate: true })
onBeforeUnmount(() => globalThis.clearTimeout(timer))
// 列表响应已带回评级；这里只展示结果，并继续在页面停留期间检查有效期。
const label = computed(() => ratingLabel(props.value, false, now.value))
/** 列表标明是可评部分，权重覆盖率留在评级详情。 */
const partialLabel = computed(() => {
  if (label.value !== '部分评分') return null
  const score = formatRatingScore(props.value?.partialScore)
  const coverage = props.value?.scoreCoverage?.pointWeight
  return score && coverage && Number(coverage) > 0 && Number(coverage) <= 100
    ? `可评部分 ${score} 分` : null
})
</script>

<template>
  <span class="rating-badge">
    <strong>{{ partialLabel || label }}</strong>
    <span v-if="value?.message === '估算分' && label.endsWith(' 分')" class="rating-review">估算分</span>
    <span
      v-if="value?.incompleteReviewedOn && label !== '评级待更新'"
      class="rating-review"
    >已核查，暂无法补全</span>
  </span>
</template>

<style scoped>
.rating-badge { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; color: var(--text-secondary, #53616b); font-size: 13px; }
.rating-badge strong { padding: 3px 9px; border-radius: 8px; background: #edf0f8; color: #3e4c78; font-weight: 600; }
.rating-review { padding: 3px 9px; border-radius: 8px; background: #f7efde; color: #6d4c1f; }
.rating-badge > * { white-space: nowrap; }
</style>
