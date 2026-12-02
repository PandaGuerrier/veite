import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'subscriptions'

  async up() {
    // One row per user: their Stripe customer and the state of their plan, mirrored from
    // Stripe's webhooks. Stripe stays the source of truth (invoices, cards, cancellation).
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table
        .uuid('user_uuid')
        .notNullable()
        .unique()
        .references('uuid')
        .inTable('users')
        .onDelete('CASCADE')
      table.string('provider_customer_id').notNullable().unique()
      table.string('provider_subscription_id').nullable().unique()
      // The plan paid for, matched on the Stripe product; null for a product Moviess doesn't know.
      table.uuid('plan_uuid').nullable().references('uuid').inTable('plans').onDelete('SET NULL')
      // Stripe's own status (`active`, `trialing`, `past_due`, `canceled`…), `none` before any.
      table.string('status', 32).notNullable().defaultTo('none')
      table.timestamp('current_period_end').nullable()
      table.boolean('cancel_at_period_end').notNullable().defaultTo(false)

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
