import { get, post } from './http'
import type { DecisionReport, MultiCurrent, PredictionTask } from '@/types/multiPrediction'
import type { AnalysisReviewCursor, AnalysisReviewPage } from '@/types/analysisReview'

export type FundPredictionScope = 'watchlist' | 'portfolio'

export function fundPredictionPath(code: string, scope: FundPredictionScope = 'watchlist') {
  const base = scope === 'portfolio' ? '/api/v1/portfolio/funds' : '/api/v1/watchlist'
  return `${base}/${encodeURIComponent(code)}`
}

/** 读取当前基金的独立回看。 */
export async function readAnalysisReviews(code: string, cursor?: AnalysisReviewCursor, scope?: FundPredictionScope): Promise<AnalysisReviewPage> {
  const query = cursor ? `?before=${encodeURIComponent(cursor.before)}&beforeId=${encodeURIComponent(cursor.beforeId)}` : ''
  const result = await get<AnalysisReviewPage>(`${fundPredictionPath(code, scope)}/analysis-reviews${query}`)
  if (result.items.some(item => item.fundCode !== code || item.recordType !== 'COMPREHENSIVE_ASOF_REVIEW' || item.excludedFromAccuracy !== true)) {
    throw new Error('综合回看与本基金不一致，已停止展示。')
  }
  return result
}

export const readMultiPrediction = (code: string) => get<MultiCurrent>(`/api/v1/watchlist/${encodeURIComponent(code)}/predictions`)
export const generateMultiPrediction = (code?: string) => post<PredictionTask>(code
  ? `/api/v1/watchlist/${encodeURIComponent(code)}/predictions/generate` : '/api/v1/watchlist/predictions/generate')
export const readPredictionTask = (id: string) => get<PredictionTask>(`/api/v1/watchlist/predictions/tasks/${encodeURIComponent(id)}`)
export const readLatestPredictionTask = () => get<PredictionTask | null>('/api/v1/watchlist/predictions/tasks/latest')
export const retryPredictionTask = (id: string) => post<PredictionTask>(`/api/v1/watchlist/predictions/tasks/${encodeURIComponent(id)}/retry`)
export const readDecision = (code: string) => get<DecisionReport | null>(`/api/v1/portfolio/funds/${encodeURIComponent(code)}/decision`)
export const readDecisionHistory = (code: string, page = 1) => get<DecisionReport[]>(`/api/v1/portfolio/funds/${encodeURIComponent(code)}/decision/history?page=${page}`)
export interface DecisionOutcome { horizon_id: string; outcomes: { correct: boolean; totalReturn: string; checkedAt: string }[] | null; check_state: { summary?: string } | null }
export const readDecisionOutcomes = (code: string, page = 1) => get<Record<string, DecisionOutcome>>(`/api/v1/portfolio/funds/${encodeURIComponent(code)}/decision/outcomes?page=${page}`)
export const readStrategyPreference = () => get<{ preference: string; defaultPreference: boolean }>('/api/v1/portfolio/strategy-preference')
export const saveStrategyPreference = (preference: string) => post('/api/v1/portfolio/strategy-preference', { preference })
