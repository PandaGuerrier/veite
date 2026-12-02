import { column } from '@adonisjs/lucid/orm'

import BaseModel from '#common/models/base_model'
import type { AiRequestStatus } from '#ai/types/ai_request_log_service'

/** One AI call , or a canned line used instead: what `/ai-stats` counts. */
export default class AiRequest extends BaseModel {
  static table = 'ai_requests'

  @column()
  declare status: AiRequestStatus

  @column()
  declare purpose: string | null

  @column()
  declare player: string | null

  @column()
  declare provider: string | null

  @column()
  declare model: string | null

  @column()
  declare endpoint: string | null

  @column()
  declare rateLimited: boolean

  @column()
  declare standby: boolean

  @column()
  declare inputTokens: number

  @column()
  declare outputTokens: number

  @column()
  declare cachedTokens: number

  @column()
  declare reasoningTokens: number

  @column()
  declare durationMs: number | null

  @column()
  declare queueMs: number

  @column()
  declare error: string | null
}
