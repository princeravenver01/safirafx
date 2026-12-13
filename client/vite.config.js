import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function servePublicHomepage(server) {
  server.middlewares.use((request, response, next) => {
    const url = new URL(request.url, 'http://localhost');
    const host = request.headers.host || '';
    if (url.pathname === '/' && !url.searchParams.get('ref') && !/^(admin|master)\./i.test(host)) {
      request.url = '/horizon/editorial.html' + url.search;
    }
    next();
  });
}

export default defineConfig({
  plugins: [react(), { name: 'public-homepage', configureServer: servePublicHomepage, configurePreviewServer: servePublicHomepage }],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});


