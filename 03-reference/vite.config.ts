import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 纯前端静态工程：无后端、无代理、无外部接口、无远程字体。
export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist', sourcemap: false, target: 'es2022' },
  preview: { strictPort: false },
});

