import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'email_changes'

  async up() {
    // A requested new address, applied only once its owner opens the emailed link.
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table.uuid('user_uuid').notNullable().references('uuid').inTable('users').onDelete('CASCADE')
      table.string('email', 254).notNullable()
      table.string('token_hash', 64).notNullable().unique()
      table.timestamp('expires_at').notNullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      table.index(['user_uuid'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
