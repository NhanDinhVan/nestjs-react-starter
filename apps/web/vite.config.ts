import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const { API_URL = 'http://localhost:3000' } = loadEnv(mode, '.', 'API_');

  return {
    plugins: [
      // Has to run before React's plugin.
      tanstackRouter({
        target: 'react',
        routesDirectory: './src/app/routes',
        generatedRouteTree: './src/app/routeTree.gen.ts',
        autoCodeSplitting: true,
      }),
      react(),
      tailwindcss(),
    ],
    resolve: { tsconfigPaths: true },
    server: {
      port: 5173,
      strictPort: true,
      // The browser sees one address, so the Session cookie works without CORS.
      proxy: { '/api': API_URL },
    },
  };
});
