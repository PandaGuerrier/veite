import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'swipes'

  async up() {
    // Every card answered in the swipe deck, so it is never dealt twice and the
    // recommendations learn from the passes too.
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table.uuid('user_uuid').notNullable().references('uuid').inTable('users').onDelete('CASCADE')
      table.integer('tmdb_id').notNullable()
      table.string('media_type', 8).notNullable()
      table.string('direction', 8).notNullable()
      table.specificType('moods', 'varchar(32)[]').notNullable().defaultTo('{}')
      table.specificType('genre_ids', 'integer[]').notNullable().defaultTo('{}')

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()

      table.unique(['user_uuid', 'media_type', 'tmdb_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
