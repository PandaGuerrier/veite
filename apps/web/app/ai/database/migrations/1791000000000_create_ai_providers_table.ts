import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'ai_providers'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table.string('name', 191).notNullable().unique()
      table.string('driver', 32).notNullable()
      table.string('model', 191).notNullable()
      table.text('api_key').notNullable()
      // Base URL of an API compatible with the driver (Groq, OpenRouter…); NULL = the official one.
      table.string('api_endpoint', 255).nullable()
      // `AI_REASONING_EFFORTS`; NULL = the model's default (nothing is sent).
      table.string('reasoning_effort', 16).nullable()
      table.boolean('is_active').notNullable().defaultTo(false)
      table.integer('error_count').notNullable().defaultTo(0)
      table.text('last_error').nullable()
      table.timestamp('last_error_at').nullable()
      // Out of credits/quota: skipped by the automatic failover until reset from the admin.
      table.timestamp('exhausted_at').nullable()
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })

    // At most one active provider: AiService reads it on every call.
    this.schema.raw(
      'CREATE UNIQUE INDEX ai_providers_single_active ON ai_providers (is_active) WHERE is_active'
    )
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
