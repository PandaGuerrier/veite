import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'

import type { AiDriverName } from '#ai/enums/ai_driver'
import type { AiModelChoice, AiModelLookupInput } from '#ai/types/ai_model_service'

/**
 * Cheapest first, among the models that follow a JSON schema (`AiService` asks for one):
 * the first one the key can use wins. Ids as Groq, OpenRouter (`openai/…`) or OpenAI list them.
 */
const CHEAPEST_OPENAI_MODELS = [
  'openai/gpt-oss-20b',
  'gpt-oss-20b',
  'gpt-5-nano',
  'gpt-4.1-nano',
  'gpt-4o-mini',
  'openai/gpt-oss-120b',
  'gpt-oss-120b',
]

/** Same for Anthropic, matched on the start of the id (dated ids). */
const CHEAPEST_ANTHROPIC_MODELS = ['claude-haiku-4-5', 'claude-haiku']

/** Reasoning models that think less at `low`: their thinking counts in the token quotas. */
const LOW_EFFORT_MODEL = /gpt-oss|gpt-5/

/**
 * Picks the model for a key: the cheapest one in our list that the provider serves to it.
 * Listing the models also checks the key: a refused key throws.
 */
export default class AiModelService {
  async cheapest({ driver, apiKey, apiEndpoint }: AiModelLookupInput): Promise<AiModelChoice> {
    const available = await this.list(driver, apiKey, apiEndpoint ?? undefined)
    const preferred = driver === 'anthropic' ? CHEAPEST_ANTHROPIC_MODELS : CHEAPEST_OPENAI_MODELS
    const model =
      driver === 'anthropic'
        ? preferred
            .map((prefix) => available.filter((id) => id.startsWith(prefix)).sort()[0])
            .find(Boolean)
        : preferred.find((id) => available.includes(id))
    if (!model) {
      throw new Error(`aucun modèle connu parmi les ${available.length} proposés par cette API`)
    }

    return { model, reasoningEffort: LOW_EFFORT_MODEL.test(model) ? 'low' : null }
  }

  private async list(driver: AiDriverName, apiKey: string, baseURL?: string): Promise<string[]> {
    const ids: string[] = []
    if (driver === 'anthropic') {
      const client = new Anthropic({ apiKey, baseURL, maxRetries: 0 })
      for await (const model of client.models.list()) ids.push(model.id)
    } else {
      const client = new OpenAI({ apiKey, baseURL, maxRetries: 0 })
      for await (const model of client.models.list()) ids.push(model.id)
    }
    return ids
  }
}
