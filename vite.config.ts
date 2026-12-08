import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleRequest } from './server.mjs';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'stocklens-api-middleware',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.startsWith('/api/')) {
            handleRequest(req, res).catch(next);
            return;
          }
          next();
        });
      },
    },
  ],
});
