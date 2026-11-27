import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://redfire29.github.io',
  base: '/whack-a-momiji',
  integrations: [vue()],
  vite: {
    plugins: [tailwindcss()],
  },
});
