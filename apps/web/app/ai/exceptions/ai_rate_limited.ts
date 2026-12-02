import AiRequestException from '#ai/exceptions/ai_request'

/** The provider is over its quota for now (429, or paused after one): another one may answer. */
export default class AiRateLimitedException extends AiRequestException {
  static status = 429
  static code = 'E_AI_RATE_LIMITED'
}
