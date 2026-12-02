import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'swipes'

  async up() {
    // Every card answered in the swipe deck, so it is never dealt twice and the
    // recommendations learn from the passes too.
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table.uuid('user_uuid').notNullable().references('uuid').inTable('users').onDelete('CASCADE')
      table
        .uuid('article_uuid')
        .notNullable()
        .references('uuid')
        .inTable('articles')
        .onDelete('CASCADE')
      table.string('direction', 8).notNullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      table.unique(['user_uuid', 'article_uuid'])
      table.index(['user_uuid', 'direction', 'created_at'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
