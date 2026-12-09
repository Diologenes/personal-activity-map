import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import angular from '@analogjs/vite-plugin-angular';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  resolve: {
    alias: {
      '@spartan-ng/helm/separator': fileURLToPath(new URL('./src/app/ui/separator/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/field': fileURLToPath(new URL('./src/app/ui/field/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/label': fileURLToPath(new URL('./src/app/ui/label/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/input': fileURLToPath(new URL('./src/app/ui/input/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/utils': fileURLToPath(new URL('./src/app/ui/utils/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/button': fileURLToPath(new URL('./src/app/ui/button/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/select': fileURLToPath(new URL('./src/app/ui/select/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/slider': fileURLToPath(new URL('./src/app/ui/slider/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/card': fileURLToPath(new URL('./src/app/ui/card/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/carousel': fileURLToPath(new URL('./src/app/ui/carousel/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/tooltip': fileURLToPath(new URL('./src/app/ui/tooltip/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/toggle': fileURLToPath(new URL('./src/app/ui/toggle/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/alert-dialog': fileURLToPath(new URL('./src/app/ui/alert-dialog/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/alert': fileURLToPath(new URL('./src/app/ui/alert/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/spinner': fileURLToPath(new URL('./src/app/ui/spinner/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/pagination': fileURLToPath(new URL('./src/app/ui/pagination/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/sonner': fileURLToPath(new URL('./src/app/ui/sonner/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/button-group': fileURLToPath(new URL('./src/app/ui/button-group/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/dropdown-menu': fileURLToPath(new URL('./src/app/ui/dropdown-menu/src/index.ts', import.meta.url)),
      '@spartan-ng/helm/dialog': fileURLToPath(new URL('./src/app/ui/dialog/src/index.ts', import.meta.url)),
    },
    mainFields: ['module'],
  },
  plugins: [angular(), tailwindcss()],
});
