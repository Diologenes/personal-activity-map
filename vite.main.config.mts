import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      external: ['@electric-sql/pglite', '@electric-sql/pglite-postgis'],
    },
  },
});
