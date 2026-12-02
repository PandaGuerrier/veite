import env from '#start/env'

/** `1.2.10` → [1, 2, 10]; missing parts count as 0. */
function parts(version: string) {
  return version.split('.').map((part) => Number.parseInt(part, 10) || 0)
}

export function compareVersions(a: string, b: string) {
  const [left, right] = [parts(a), parts(b)]
  for (let index = 0; index < Math.max(left.length, right.length); index++) {
    const diff = (left[index] ?? 0) - (right[index] ?? 0)
    if (diff !== 0) return Math.sign(diff)
  }
  return 0
}

/** The oldest mobile app version the API still serves, and where to get a newer one. */
export default class AppVersionService {
  /** Null when no minimum is set: every version is served. */
  minimum(): string | null {
    return env.get('APP_MIN_VERSION') ?? null
  }

  storeUrls() {
    return {
      ios: env.get('APP_STORE_URL_IOS') ?? null,
      android: env.get('APP_STORE_URL_ANDROID') ?? null,
    }
  }

  /** A missing version is a build from before the check existed: outdated by definition. */
  isOutdated(version: string | undefined) {
    const minimum = this.minimum()
    if (!minimum) return false
    return !version || compareVersions(version, minimum) < 0
  }
}
