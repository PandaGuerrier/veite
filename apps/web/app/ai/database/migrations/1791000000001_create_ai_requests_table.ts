import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'ai_requests'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      // ok, error, or fallback (a canned line, no provider called).
      table.string('status', 10).notNullable()
      table.string('purpose', 191).nullable()
      table.string('player', 191).nullable()
      // The provider name: no foreign key, the stats outlive deleted keys.
      table.string('provider', 191).nullable()
      table.string('model', 191).nullable()
      table.string('endpoint', 255).nullable()
      table.boolean('rate_limited').notNullable().defaultTo(false)
      table.boolean('standby').notNullable().defaultTo(false)
      table.integer('input_tokens').notNullable().defaultTo(0)
      table.integer('output_tokens').notNullable().defaultTo(0)
      table.integer('cached_tokens').notNullable().defaultTo(0)
      table.integer('reasoning_tokens').notNullable().defaultTo(0)
      table.integer('duration_ms').nullable()
      table.integer('queue_ms').notNullable().defaultTo(0)
      table.text('error').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.index(['created_at'])
      table.index(['provider', 'created_at'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
