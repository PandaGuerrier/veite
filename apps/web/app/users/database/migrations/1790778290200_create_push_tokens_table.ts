import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'push_tokens'

  async up() {
    // One row per device signed in to the app: Expo push tokens, so a user is notified on each.
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table.uuid('user_uuid').notNullable().references('uuid').inTable('users').onDelete('CASCADE')
      // A device moves to whoever signs in on it last.
      table.string('token').notNullable().unique()
      table.string('platform', 16).notNullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      table.index(['user_uuid'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
