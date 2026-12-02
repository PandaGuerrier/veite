import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'library_lists'

  async up() {
    // Folders a user makes inside "Vus" or "À voir" ("adoré", "pas aimé"…).
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table.uuid('user_uuid').notNullable().references('uuid').inTable('users').onDelete('CASCADE')
      table.string('status', 16).notNullable()
      table.string('name', 40).notNullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      table.index(['user_uuid', 'status'])
    })

    // A title can sit in several lists. Deleting a list never deletes its titles.
    this.schema.createTable('library_list_entries', (table) => {
      table
        .uuid('list_uuid')
        .notNullable()
        .references('uuid')
        .inTable(this.tableName)
        .onDelete('CASCADE')
      table
        .uuid('entry_uuid')
        .notNullable()
        .references('uuid')
        .inTable('library_entries')
        .onDelete('CASCADE')
      table.timestamp('created_at').notNullable().defaultTo(this.now())

      table.primary(['list_uuid', 'entry_uuid'])
      table.index(['entry_uuid'])
    })
  }

  async down() {
    this.schema.dropTable('library_list_entries')
    this.schema.dropTable(this.tableName)
  }
}
