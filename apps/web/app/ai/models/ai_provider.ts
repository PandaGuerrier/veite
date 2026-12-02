import { column } from '@adonisjs/lucid/orm'
import encryption from '@adonisjs/core/services/encryption'
import type { DateTime } from 'luxon'

import BaseModel from '#common/models/base_model'

import type { AiDriverName } from '#ai/enums/ai_driver'
import type { AiReasoningEffort } from '#ai/enums/ai_reasoning_effort'

export default class AiProvider extends BaseModel {
  @column()
  declare name: string

  @column()
  declare driver: AiDriverName

  @column()
  declare model: string

  // Encrypted at rest with APP_KEY: rotating APP_KEY makes stored keys unreadable.
  @column({
    serializeAs: null,
    prepare: (value: string) => encryption.encrypt(value),
    consume: (value: string) => encryption.decrypt<string>(value) ?? '',
  })
  declare apiKey: string

  /** Base URL of a compatible API (Groq, OpenRouter…); `null` uses the driver's official one. */
  @column()
  declare apiEndpoint: string | null

  /** `null` sends nothing: the model thinks as much as it does by default. */
  @column()
  declare reasoningEffort: AiReasoningEffort | null

  @column()
  declare isActive: boolean

  @column()
  declare errorCount: number

  @column()
  declare lastError: string | null

  @column.dateTime()
  declare lastErrorAt: DateTime | null

  /** Ran out of credits/quota: the failover skips it until the errors are reset. */
  @column.dateTime()
  declare exhaustedAt: DateTime | null

  get maskedApiKey(): string {
    return `••••${this.apiKey.slice(-4)}`
  }
}
