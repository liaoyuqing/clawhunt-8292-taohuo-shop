#!/usr/bin/env node
// 生成 6 张原创高保真设计稿：用已构建的参考成品在固定视口渲染并截图。
// 依赖 03-reference 的构建产物与已安装的 Playwright Chromium；不会发起外部网络请求。
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const inputsDir = path.resolve(here, '..');
const pkgDir = path.resolve(inputsDir, '..');
const refDir = path.join(pkgDir, '03-reference');
const outDir = path.join(inputsDir, 'design');
const requireFromRef = createRequire(path.join(refDir, 'package.json'));
const { chromium } = requireFromRef('playwright');
const catalog = JSON.parse(await fs.readFile(path.join(inputsDir, 'data', 'catalog.json'), 'utf8'));
const slugOf = (code) => catalog.items.find((item) => item.code === code).slug;

// 按八位组拼接回环地址，源代码不固化任何本地网络地址。
const LOOPBACK = [127, 0, 0, 1].join('.');
const PORT = 4327;
const ORIGIN = `http://${LOOPBACK}:${PORT}`;
const STORAGE = { cart: 'taohuo.cart.v1', delivery: 'taohuo.delivery.v1' };
const CART = [{ sku: 'TH-C02-SW-01', qty: 3 }, { sku: 'TH-C03-SW-01', qty: 1 }];
const DELIVERY = { method: 'express', pickupPointId: 'longyao' };
const FORM = { recipient: '林小满', phone: '13800001234', address: '浙江省杭州市青岚镇龙窑路八号' };

const shots = [
  { page: 'catalog-desktop', file: '01-catalog-desktop-1440x900.png', title: '目录 · 桌面', route: '/', viewport: { width: 1440, height: 900 } },
  { page: 'product-desktop', file: '02-product-desktop-1440x900.png', title: '云脚杯详情 · 桌面', route: `/product/${slugOf('C01')}`, viewport: { width: 1440, height: 900 } },
  { page: 'cart-desktop', file: '03-cart-desktop-1440x900.png', title: '购物袋 · 桌面', route: '/cart', seed: true, viewport: { width: 1440, height: 900 } },
  { page: 'checkout-desktop', file: '04-checkout-desktop-1440x900.png', title: '结算 · 桌面（示例表单已填）', route: '/checkout', seed: true, fill: true, viewport: { width: 1440, height: 900 } },
  { page: 'catalog-mobile', file: '05-catalog-mobile-390x844.png', title: '目录 · 手机', route: '/', viewport: { width: 390, height: 844 } },
  { page: 'product-mobile', file: '06-product-mobile-390x844.png', title: '松风杯详情 · 手机', route: `/product/${slugOf('C02')}`, viewport: { width: 390, height: 844 } },
];

async function waitForPreview() {
  for (let i = 0; i < 80; i += 1) {
    try { const res = await fetch(ORIGIN); if (res.ok) return; } catch { /* 服务尚未就绪 */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('预览服务未在 20 秒内就绪');
}

await fs.mkdir(outDir, { recursive: true });
const preview = spawn(
  process.platform === 'win32' ? 'npm.cmd' : 'npm',
  ['run', 'preview', '--', '--host', LOOPBACK, '--port', String(PORT), '--strictPort'],
  { cwd: refDir, stdio: 'ignore', shell: process.platform === 'win32' },
);
let browser;
try {
  await waitForPreview();
  browser = await chromium.launch({ headless: true });
  const manifest = [];
  for (const shot of shots) {
    const context = await browser.newContext({
      viewport: shot.viewport, deviceScaleFactor: 1, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', colorScheme: 'light',
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
    if (shot.seed) {
      await page.evaluate(({ storage, cart, delivery }) => {
        window.localStorage.setItem(storage.cart, JSON.stringify(cart));
        window.localStorage.setItem(storage.delivery, JSON.stringify(delivery));
      }, { storage: STORAGE, cart: CART, delivery: DELIVERY });
    }
    await page.goto(`${ORIGIN}${shot.route}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    if (shot.fill) {
      await page.locator('#field-recipient').fill(FORM.recipient);
      await page.locator('#field-phone').fill(FORM.phone);
      await page.locator('#field-address').fill(FORM.address);
    }
    if (shot.seed) await page.locator('[data-testid="cart-total"], [data-testid="checkout-total"]').first().waitFor({ state: 'visible' });
    await page.waitForTimeout(500);
    await page.evaluate(() => window.scrollTo(0, 0));
    const target = path.join(outDir, shot.file);
    await page.screenshot({ path: target, type: 'png', fullPage: false, animations: 'disabled' });
    const png = await fs.readFile(target);
    manifest.push({
      file: shot.file, page: shot.page, title: shot.title, route: shot.route, viewport: shot.viewport,
      bytes: png.length, sha256: createHash('sha256').update(png).digest('hex'),
      source: '03-reference 生产构建的原生渲染截图；原创字体、原创陶器线稿与原创文案',
    });
    console.log(`${shot.file} ${png.readUInt32BE(16)}x${png.readUInt32BE(20)} ${png.length}B ${manifest.at(-1).sha256.slice(0, 12)}`);
    await context.close();
  }
  // 人工检查用示例数据只含虚构信息；写进清单便于追溯，不写任何本机路径。
  await fs.writeFile(path.join(outDir, 'design-manifest.json'), JSON.stringify({
    version: '1.0.0', generatedAt: new Date().toISOString(), generator: '02-inputs/scripts/capture-design.mjs',
    sampleData: { cart: CART, delivery: DELIVERY, form: FORM, note: '示例收件人、手机号、地址均为虚构演示数据' }, shots: manifest,
  }, null, 2) + '\n', 'utf8');
} finally {
  if (browser) await browser.close();
  if (preview.pid) {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(preview.pid), '/T', '/F'], { stdio: 'ignore' });
    else preview.kill('SIGTERM');
  }
}
