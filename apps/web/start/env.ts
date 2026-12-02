/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
|
| The `Env.create` method creates an instance of the Env service. The
| service validates the environment variables and also cast values
| to JavaScript data types.
|
*/

import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  APP_KEY: Env.schema.secret(),
  APP_NAME: Env.schema.string.optional(),
  APP_URL: Env.schema.string({ format: 'url', tld: false }),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  VITE_API_URL: Env.schema.string(),
  MOBILE_APP_SCHEME: Env.schema.string.optional(),
  /*
  | Oldest mobile app version served (e.g. 1.1.0); unset serves every version.
  | Store pages the update screen opens.
  */
  APP_MIN_VERSION: Env.schema.string.optional(),
  APP_STORE_URL_IOS: Env.schema.string.optional(),
  APP_STORE_URL_ANDROID: Env.schema.string.optional(),
  APPLE_CLIENT_ID: Env.schema.string.optional(),

  /*
  |----------------------------------------------------------
  | Variables for configuring session package
  |----------------------------------------------------------
  */
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory'] as const),

  /*
  |----------------------------------------------------------
  | Variables for configuring database connection
  |----------------------------------------------------------
  */
  DB_HOST: Env.schema.string({ format: 'host' }),
  DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Variables for configuring the mail package
  |----------------------------------------------------------
  */
  RESEND_API_KEY: Env.schema.string(),
  EMAIL_FROM: Env.schema.string(),
  /*
  |----------------------------------------------------------
  | Variables for configuring ally package
  |----------------------------------------------------------
  */
  GOOGLE_CLIENT_ID: Env.schema.string(),
  GOOGLE_CLIENT_SECRET: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Variables for configuring the drive package
  |----------------------------------------------------------
  */
  DRIVE_DISK: Env.schema.enum(['fs'] as const),

  /*
  |----------------------------------------------------------
  | Variables for configuring the limiter package
  |----------------------------------------------------------
  */
  LIMITER_STORE: Env.schema.enum(['database', 'memory'] as const),

  /*
  |----------------------------------------------------------
  | Variables for configuring Stripe payments
  |----------------------------------------------------------
  */
  STRIPE_SECRET_KEY: Env.schema.string(),
  STRIPE_PUBLISHABLE_KEY: Env.schema.string(),
  STRIPE_WEBHOOK_SECRET: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Variables for configuring the AI providers
  |----------------------------------------------------------
  */
  // Pace of the calls to each provider key; unset: as fast as it answers.
  AI_MAX_REQUESTS_PER_MINUTE: Env.schema.number.optional(),

  // Off: the swipe deck is ranked by the plain scoring alone. The AI system stays wired
  // (providers in /ai-providers) and takes over the ranking once this is true.
  AI_RANKING_ENABLED: Env.schema.boolean.optional(),

  /*
  |----------------------------------------------------------
  | Variables for configuring the feed ingestion
  |----------------------------------------------------------
  */
  // Minutes between two fetches of the feeds from the web process; 0 turns it off.
  INGEST_INTERVAL_MINUTES: Env.schema.number.optional(),
  // Optional: lifts GitHub's 60 calls an hour (advisories, trending repositories).
  GITHUB_API_TOKEN: Env.schema.string.optional(),
  // Optional: nvd.nist.gov/developers/request-an-api-key, for a higher rate limit.
  NVD_API_KEY: Env.schema.string.optional(),
})
