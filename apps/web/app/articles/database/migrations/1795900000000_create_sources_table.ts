import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'sources'

  async up() {
    // Where the articles come from: an RSS feed, an API… one row per feed.
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      // Stable handle from the source catalog, so a renamed feed keeps its articles.
      table.string('key', 64).notNullable().unique()
      table.string('name', 120).notNullable()
      table.string('driver', 32).notNullable()
      table.string('url', 2048).notNullable()
      table.string('category', 16).notNullable()
      // Topics every article of this feed gets, on top of the ones found in its text.
      table.specificType('topics', 'varchar(32)[]').notNullable().defaultTo('{}')
      table.boolean('is_active').notNullable().defaultTo(true)
      table.timestamp('last_fetched_at').nullable()
      table.text('last_error').nullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
