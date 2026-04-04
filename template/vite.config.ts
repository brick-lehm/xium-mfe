import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createFederation, createMfeConfig } from './lib/federation';

const port = 3001;

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    createFederation({
      name: 'sample',
      exposes: {
        './Sample': './src/exposes/Sample',
      },
      port,
    }),
  ],
  ...createMfeConfig(port),
});
