import { inject } from '@adonisjs/core'

import AppVersionService from '#core/services/app_version_service'

@inject()
export default class AppConfigController {
  constructor(protected appVersion: AppVersionService) {}

  // Read by the mobile app at launch, before sign-in: it blocks itself when too old.
  async show() {
    return {
      data: {
        minVersion: this.appVersion.minimum(),
        storeUrls: this.appVersion.storeUrls(),
      },
    }
  }
}
