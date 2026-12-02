import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'plans'

  async up() {
    // The offers sold, written from the admin and mirrored to Stripe: one Stripe product per
    // plan, and its current price. A price change creates a new Stripe price (they are
    // immutable); subscribers keep theirs unless moved.
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table.string('name', 100).notNullable()
      table.string('description', 500).nullable()
      table.jsonb('features').notNullable().defaultTo('[]')
      table.integer('amount_cents').notNullable()
      table.string('currency', 3).notNullable().defaultTo('eur')
      table.string('interval', 8).notNullable()
      // What the plan unlocks; checked by the features themselves.
      table.boolean('includes_ai').notNullable().defaultTo(true)
      // Inactive: hidden from new subscribers, current ones keep it.
      table.boolean('is_active').notNullable().defaultTo(true)
      table.integer('position').notNullable().defaultTo(0)
      table.string('stripe_product_id').notNullable().unique()
      table.string('stripe_price_id').notNullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
