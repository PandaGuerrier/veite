import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import AiRequestLogService from '#ai/services/ai_request_log_service'

/** Dev only (routes registered in dev): the dev AI panel of the desktop reads this log. */
@inject()
export default class AiRequestLogsController {
  constructor(protected aiRequestLog: AiRequestLogService) {}

  async index() {
    return { entries: this.aiRequestLog.list() }
  }

  async destroy({ response }: HttpContext) {
    this.aiRequestLog.clear()
    return response.noContent()
  }
}
