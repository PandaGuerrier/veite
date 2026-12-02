import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table.string('full_name').nullable()
      // Public handle friends search for; lowercase, see USERNAME_PATTERN.
      table.string('username', 20).nullable().unique()
      table.string('first_name').nullable()
      table.string('last_name').nullable()
      table.string('company_name').nullable()
      table.string('email', 254).notNullable().unique()
      table.json('avatar').nullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
