import { BaseTransformer } from '@adonisjs/core/transformers'

import type AiProvider from '#ai/models/ai_provider'

// Never expose `apiKey`: only its masked tail leaves the server.
export default class AiProviderTransformer extends BaseTransformer<AiProvider> {
  toObject() {
    return {
      id: this.resource.uuid,
      name: this.resource.name,
      driver: this.resource.driver,
      model: this.resource.model,
    }
  }

  forList() {
    return {
      ...this.toObject(),
      isActive: this.resource.isActive,
      maskedApiKey: this.resource.maskedApiKey,
      apiEndpoint: this.resource.apiEndpoint,
      reasoningEffort: this.resource.reasoningEffort,
      errorCount: this.resource.errorCount,
      lastError: this.resource.lastError,
      lastErrorAt: this.resource.lastErrorAt?.toISO() ?? null,
      exhausted: this.resource.exhaustedAt !== null,
    }
  }

  forEdit() {
    return {
      ...this.toObject(),
      maskedApiKey: this.resource.maskedApiKey,
      apiEndpoint: this.resource.apiEndpoint,
      reasoningEffort: this.resource.reasoningEffort,
    }
  }
}
