import { defineConfig } from '@playwright/test';

// 默认由本配置启动 `vite preview`；在已自行启动预览服务时可传入 E2E_BASE_URL 复用。
// 回环地址按八位组拼接，避免在任何发布文件中固化本地网络地址。
const LOOPBACK = [127, 0, 0, 1].join('.');
const PREVIEW_PORT = 4317;
const PREVIEW_ORIGIN = `http://${LOOPBACK}:${PREVIEW_PORT}`;
const externalBaseURL = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['json', { outputFile: 'test-results/e2e-results.json' }]],
  outputDir: 'test-results/artifacts',
  use: {
    baseURL: externalBaseURL ?? PREVIEW_ORIGIN,
    browserName: 'chromium',
    headless: true,
    viewport: { width: 1440, height: 900 },
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: externalBaseURL
    ? undefined
    : {
        command: `npm run preview -- --host ${LOOPBACK} --port ${PREVIEW_PORT} --strictPort`,
        url: PREVIEW_ORIGIN,
        // 固定专用端口，始终启动本工程的预览服务，绝不复用其它任务可能占用的端口。
        reuseExistingServer: false,
        timeout: 30_000,
      },
});
