import Factory from '@adonisjs/lucid/factories'

import User from '#users/models/user'

export const UserFactory = Factory.define(User, ({ faker }) => {
  return {
    fullName: faker.internet.username(),
    username: faker.string.alphanumeric({ length: 12, casing: 'lower' }),
    email: faker.internet.email(),
  }
}).build()
