import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    // Set once the taste onboarding (eras, tastes, evaluation) is done; existing
    // accounts stay null and go through it on their next launch.
    this.schema.alterTable(this.tableName, (table) => {
      table.timestamp('taste_completed_at').nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('taste_completed_at')
    })
  }
}
