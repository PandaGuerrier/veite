import vine from '@vinejs/vine'

export const letterboxdImportValidator = vine.create({
  // The zip from Letterboxd's "Export your data", or one of its CSVs.
  file: vine.file({ extnames: ['zip', 'csv'], size: '20mb' }),
})

export const letterboxdProfileImportValidator = vine.create({
  // Letterboxd usernames: letters, digits and underscores.
  username: vine
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_]{1,40}$/),
})
