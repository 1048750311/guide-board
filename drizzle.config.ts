import type { Config } from 'drizzle-kit'

const url = process.env.POSTGRES_URL_NON_POOLING
if (!url) throw new Error('POSTGRES_URL_NON_POOLING is not set in environment')

export default {
  schema: './lib/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url },
} satisfies Config
