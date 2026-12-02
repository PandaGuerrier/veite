import { inject } from '@adonisjs/core'
import db from '@adonisjs/lucid/services/db'
import { errors } from '@vinejs/vine'
import { DateTime } from 'luxon'

import AiProvider from '#ai/models/ai_provider'
import AiModelService from '#ai/services/ai_model_service'
import type { CreateAiProvidersInput, UpdateAiProviderInput } from '#ai/types/ai_provider_service'

/** "api.groq.com" → "Groq": the start of every name of its keys. */
function hostLabel(apiEndpoint: string | null | undefined, driver: string): string {
  if (!apiEndpoint) return driver === 'anthropic' ? 'Anthropic' : 'OpenAI'
  const host = new URL(apiEndpoint).hostname.replace(/^(api|www)\./, '')
  const name = host.split('.')[0]
  return name.charAt(0).toUpperCase() + name.slice(1)
}

@inject()
export default class AiProviderService {
  constructor(protected aiModels: AiModelService) {}

  async list(): Promise<AiProvider[]> {
    return AiProvider.query().orderBy('name', 'asc')
  }

  /** Every provider that may answer: the requests are spread over them (`AiService.ask`). */
  async pool(): Promise<AiProvider[]> {
    return AiProvider.query().whereNull('exhausted_at').orderBy('created_at', 'asc')
  }

  /**
   * Adds one provider per key, all of the same API. Each key gets the cheapest model it
   * can use (`AiModelService`); a key the API refuses stops the whole import.
   */
  async createMany({
    driver,
    apiEndpoint,
    apiKeys,
  }: CreateAiProvidersInput): Promise<AiProvider[]> {
    const keys = [...new Set(apiKeys)]
    const choices = await Promise.all(
      keys.map((apiKey) =>
        this.aiModels.cheapest({ driver, apiKey, apiEndpoint }).catch((error: Error) => ({
          error: `Clé ••••${apiKey.slice(-4)} : ${error.message}`,
        }))
      )
    )
    const refused = choices.flatMap((choice) => ('error' in choice ? [choice.error] : []))
    if (refused.length) {
      throw new errors.E_VALIDATION_ERROR([
        { field: 'apiKeys', message: refused.join(' · '), rule: 'apiKey' },
      ])
    }

    const label = hostLabel(apiEndpoint, driver)
    const existing = await AiProvider.query().select('name')
    const taken = new Set(existing.map(({ name }) => name))
    const hasActive = await AiProvider.query().where('is_active', true).first()

    return db.transaction(async (trx) =>
      Promise.all(
        keys.map((apiKey, index) => {
          let name = `${label} ••••${apiKey.slice(-4)}`
          for (let n = 2; taken.has(name); n++) name = `${label} ••••${apiKey.slice(-4)} (${n})`
          taken.add(name)
          const choice = choices[index] as Exclude<(typeof choices)[number], { error: string }>

          return AiProvider.create(
            {
              name,
              driver,
              apiKey,
              apiEndpoint: apiEndpoint ?? null,
              ...choice,
              isActive: !hasActive && index === 0,
            },
            { client: trx }
          )
        })
      )
    )
  }

  /** A new key or API picks its model again. */
  async update({
    target,
    apiKey,
    driver,
    apiEndpoint,
  }: UpdateAiProviderInput): Promise<AiProvider> {
    const key = apiKey || target.apiKey
    let choice
    try {
      choice = await this.aiModels.cheapest({ driver, apiKey: key, apiEndpoint })
    } catch (error) {
      throw new errors.E_VALIDATION_ERROR([
        { field: 'apiKey', message: (error as Error).message, rule: 'apiKey' },
      ])
    }

    target.merge({ driver, apiEndpoint: apiEndpoint ?? null, apiKey: key, ...choice })
    await target.save()

    return target
  }

  /** Manual activation from the admin: the admin decides, so the "exhausted" flag goes. */
  async activate(target: AiProvider): Promise<void> {
    await db.transaction(async (trx) => {
      await AiProvider.query({ client: trx }).where('is_active', true).update({ isActive: false })

      target.useTransaction(trx)
      target.merge({ isActive: true, exhaustedAt: null })
      await target.save()
    })
  }

  /** Every failed call is counted and its message kept, for the admin to read. */
  async recordError(target: AiProvider, message: string): Promise<void> {
    target.merge({
      errorCount: target.errorCount + 1,
      lastError: message.slice(0, 2000),
      lastErrorAt: DateTime.now(),
    })
    await target.save()
  }

  /** Out of credits: it leaves the pool until the admin resets its errors or reactivates it. */
  async markExhausted(target: AiProvider): Promise<void> {
    target.merge({ exhaustedAt: DateTime.now() })
    await target.save()
  }

  async resetErrors(target: AiProvider): Promise<void> {
    target.merge({ errorCount: 0, lastError: null, lastErrorAt: null, exhaustedAt: null })
    await target.save()
  }

  async delete(target: AiProvider): Promise<void> {
    await target.delete()
  }
}
