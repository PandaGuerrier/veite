import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'library_entries'

  async up() {
    // One row per user and title: watched (with an optional rating) or kept aside to watch.
    // The TMDB fields are copied so lists render without a call per title.
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table.uuid('user_uuid').notNullable().references('uuid').inTable('users').onDelete('CASCADE')
      table.integer('tmdb_id').notNullable()
      table.string('media_type', 8).notNullable()
      table.string('status', 16).notNullable()
      // 1 to 10, as TMDB rates; shown as 5 stars with halves.
      table.smallint('rating').nullable()
      table.text('review').nullable()
      table.string('title').notNullable()
      table.string('poster_path').nullable()
      table.smallint('release_year').nullable()
      table.specificType('genre_ids', 'integer[]').notNullable().defaultTo('{}')
      table.timestamp('watched_at').nullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      table.unique(['user_uuid', 'media_type', 'tmdb_id'])
      table.index(['user_uuid', 'status'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
