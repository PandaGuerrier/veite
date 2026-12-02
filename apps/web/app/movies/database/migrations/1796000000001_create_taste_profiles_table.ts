import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'taste_profiles'

  async up() {
    // What a user declared at onboarding: the eras and kinds of cinema they love, and
    // the streaming platforms they have.
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table
        .uuid('user_uuid')
        .notNullable()
        .unique()
        .references('uuid')
        .inTable('users')
        .onDelete('CASCADE')
      table.specificType('eras', 'varchar(8)[]').notNullable().defaultTo('{}')
      table.specificType('tastes', 'varchar(32)[]').notNullable().defaultTo('{}')
      // Empty means every title; otherwise the deck only deals what streams on these.
      table.specificType('providers', 'varchar(16)[]').notNullable().defaultTo('{}')

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
