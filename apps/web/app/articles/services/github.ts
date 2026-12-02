import env from '#start/env'

/** Anonymous calls are capped at 60 an hour per IP: a token lifts that to 5000. */
export function githubHeaders(): Record<string, string> {
  const token = env.get('GITHUB_API_TOKEN')
  return {
    'accept': 'application/vnd.github+json',
    'x-github-api-version': '2022-11-28',
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  }
}
