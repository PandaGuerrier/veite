import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'articles'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table
        .uuid('source_uuid')
        .notNullable()
        .references('uuid')
        .inTable('sources')
        .onDelete('CASCADE')
      // The source's own id (guid, CVE id, HN item id…): what makes a re-fetch an update.
      table.string('external_id', 512).notNullable()
      table.string('url', 2048).notNullable()
      table.string('title', 512).notNullable()
      table.text('summary').notNullable().defaultTo('')
      table.string('image_url', 2048).nullable()
      // Set once the article's page was asked for its picture, found or not: asked only once.
      table.timestamp('image_checked_at').nullable()
      table.string('author', 255).nullable()
      table.string('category', 16).notNullable()
      table.specificType('topics', 'varchar(32)[]').notNullable().defaultTo('{}')
      // Points, stars, reactions… in the source's own unit; 0 when it has none.
      table.integer('popularity').notNullable().defaultTo(0)
      table.string('severity', 16).nullable()
      table.timestamp('published_at').notNullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      table.unique(['source_uuid', 'external_id'])
      table.index(['published_at'])
      table.index(['category', 'published_at'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
