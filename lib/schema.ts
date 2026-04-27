import { pgTable, serial, text, integer, timestamp } from 'drizzle-orm/pg-core'

export const chapters = pgTable('chapters', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  icon: text('icon').default('📄').notNull(),
  sort: integer('sort').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const steps = pgTable('steps', {
  id: serial('id').primaryKey(),
  chapterId: integer('chapter_id')
    .notNull()
    .references(() => chapters.id, { onDelete: 'cascade' }),
  sort: integer('sort').default(0).notNull(),
  content: text('content').notNull(),
  imageUrl: text('image_url'),
})

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
})

export type Chapter = typeof chapters.$inferSelect
export type Step = typeof steps.$inferSelect
export type Setting = typeof settings.$inferSelect
