import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';

// `--mode single` writes one self-contained HTML file with the imaging data inside.
export default defineConfig(({ mode }) => ({
  base: './',
  assetsInclude: ['**/*.nii.gz', '**/*.glb'],
  plugins: [react(), tailwindcss(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    chunkSizeWarningLimit: mode === 'single' ? 20000 : 1100,
    ...(mode === 'single' ? { assetsInlineLimit: 100_000_000 } : {}),
  },
  test: { include: ['tests/**/*.test.ts'] },
}));
