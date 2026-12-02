import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'taste_samples'

  async up() {
    // The onboarding evaluation's answers. Kept apart from swipes and the library on
    // purpose: they only tune the recommendations, the titles can still be dealt later.
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('uuid').primary()
      table.uuid('user_uuid').notNullable().references('uuid').inTable('users').onDelete('CASCADE')
      table.integer('tmdb_id').notNullable()
      table.string('media_type', 8).notNullable()
      table.string('title').notNullable()
      table.boolean('liked').notNullable()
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
