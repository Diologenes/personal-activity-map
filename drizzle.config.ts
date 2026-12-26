import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/main/db/schema.mts',
  out: './drizzle',
  dialect: 'postgresql',
});
