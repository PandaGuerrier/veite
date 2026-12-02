import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'shares'

  async up() {
    // A title sent to a friend, with the sender's rating at that time and a word.
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table.uuid('sender_uuid').notNullable().references('uuid').inTable('users').onDelete('CASCADE')
      table
        .uuid('recipient_uuid')
        .notNullable()
        .references('uuid')
        .inTable('users')
        .onDelete('CASCADE')
      table.integer('tmdb_id').notNullable()
      table.string('media_type', 8).notNullable()
      table.string('title').notNullable()
      table.string('poster_path').nullable()
      table.smallint('release_year').nullable()
      table.smallint('rating').nullable()
      table.text('message').nullable()
      table.timestamp('seen_at').nullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      table.index(['recipient_uuid', 'created_at'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
