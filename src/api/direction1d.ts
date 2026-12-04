import { get, post } from '@/api/http'
import { fundPredictionPath, type FundPredictionScope } from './multiPrediction'
import type { Direction1dCoverage, Direction1dCurrent, Direction1dPage, Direction1dRecord, Direction1dStatus, Direction1dCursor, Direction1dMetrics, Direction1dEvidence } from '@/types/direction1d'
import { assertDirection1dFundHistory } from '@/utils/direction1d'

const base = '/api/v1/watchlist/prediction-1d'
export const getDirection1dStatus = () => get<Direction1dStatus>(`${base}/status`)
export const getDirection1dCoverage = (page: number, keyword = '', pageSize = 20) => get<Direction1dPage<Direction1dCoverage> & {
  checkedCount: number; statusCounts: Record<string, number>
}>(`${base}/coverage?${new URLSearchParams({ page: String(page), pageSize: String(pageSize), keyword })}`)
export const getDirection1dHistory = (page: number, fundCode = '', cursor?: Direction1dCursor, filters: Record<string, string> = {}, pageSize = 20) => get<Direction1dPage<Direction1dRecord>>(
  `${base}/history?${new URLSearchParams({ page: String(page), pageSize: String(pageSize), fundCode, ...cursor, ...filters })}`,
)
/** 单基金入口必传代码；沿用服务端的当前账号授权与基金过滤，不读取覆盖清单或账号统计。 */
export async function getDirection1dFundHistory(fundCode: string, page: number, cursor?: Direction1dCursor, pageSize = 20,
  scope?: FundPredictionScope): Promise<Direction1dPage<Direction1dRecord>> {
  assertDirection1dFundHistory(fundCode, [])
  const result = scope === 'portfolio' ? await get<Direction1dPage<Direction1dRecord>>(
    `${fundPredictionPath(fundCode, scope)}/prediction-1d/history?${new URLSearchParams({ page: String(page), pageSize: String(pageSize), ...cursor })}`,
  ) : await getDirection1dHistory(page, fundCode, cursor, {}, pageSize)
  assertDirection1dFundHistory(fundCode, result.items)
  return result
}
export const getDirection1dCurrent = (code: string) => get<Direction1dCurrent>(`/api/v1/watchlist/${encodeURIComponent(code)}/prediction-1d`)
export const getDirection1dEvidence = (code: string, forecastId: string, scope?: FundPredictionScope) => get<Direction1dEvidence>(
  `${fundPredictionPath(code, scope)}/prediction-1d/evidence/${encodeURIComponent(forecastId)}`,
)
export const generateDirection1d = (code: string, expectedTargetDate: string, requestId: string) => post<{ status: string; reason?: string; reused?: boolean }>(
  `/api/v1/watchlist/${encodeURIComponent(code)}/prediction-1d/generate`,
  { expectedTargetDate, requestId },
)
export const getDirection1dMetrics = (labelBasis = 'FIRST_OBSERVED', predictionBasis = 'LAST_VALID') => get<Direction1dMetrics>(`${base}/metrics?${new URLSearchParams({ labelBasis, predictionBasis })}`)
