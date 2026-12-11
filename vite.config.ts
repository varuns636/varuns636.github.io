import { defineConfig } from 'vite';
import { renderPage, renderHead } from './src/render.ts';

// The whole page body is rendered from src/content.ts at BUILD time.
// Why: every word then exists in the HTML file itself, so search engines,
// screen readers and no-JavaScript visitors all get the full content.
export default defineConfig({
  base: '/',
  plugins: [
    {
      name: 'render-content',
      transformIndexHtml(html) {
        return html.replace('<!--HEAD-->', renderHead()).replace('<!--APP-->', renderPage());
      },
    },
  ],
  build: { target: 'es2022' },
});
