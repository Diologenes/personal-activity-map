import { defineConfig } from 'vite';

// https://vitejs.dev/config
export default defineConfig({
  build: {
    rollupOptions: {
      // Keep native addons outside the bundle so their platform-specific
      // binaries resolve relative to the installed package.
      external: ['better-sqlite3'],
    },
  },
});
