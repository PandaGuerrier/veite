import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'friendships'

  async up() {
    // One row per pair: the request, then the friendship once accepted. Read both ways.
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table
        .uuid('requester_uuid')
        .notNullable()
        .references('uuid')
        .inTable('users')
        .onDelete('CASCADE')
      table
        .uuid('addressee_uuid')
        .notNullable()
        .references('uuid')
        .inTable('users')
        .onDelete('CASCADE')
      table.string('status', 16).notNullable()
      table.timestamp('accepted_at').nullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      table.unique(['requester_uuid', 'addressee_uuid'])
      table.index(['addressee_uuid', 'status'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
