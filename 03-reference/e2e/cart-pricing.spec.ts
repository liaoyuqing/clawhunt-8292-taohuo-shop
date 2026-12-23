import { expect, test } from '@playwright/test';
import { KEY, readStored, seedShop } from './helpers';

test('详情页：售罄整器禁选并解释原因；可选器型切换四釉两规格，低库存与上限可见', async ({ page }) => {
  // 霜降大碗 B02：8 个 SKU 全为 0，四个釉色、两个规格均禁用，不能加入购物袋。
  await page.goto('/product/shuang-jiang-bowl');
  await expect(page.locator('#product-title')).toHaveText('霜降大碗');
  await expect(page.getByTestId('soldout-reason')).toContainText('各釉色、各规格本期库存均为 0，整器已售罄');
  await expect(page.getByTestId('add-to-cart')).toBeDisabled();
  await expect(page.getByTestId('add-to-cart')).toContainText('此组合已售罄');
  await expect(page.getByTestId('qty-plus')).toBeDisabled();
  for (const code of ['SW', 'MG', 'OC', 'IG']) {
    await expect(page.getByTestId('variant-' + code)).toContainText('售罄');
    await expect(page.getByTestId('glaze-' + code)).toBeDisabled();
  }
  await expect(page.getByTestId('spec-01')).toBeDisabled();
  await expect(page.getByTestId('spec-02')).toBeDisabled();
  // 售罄样式不是隐藏：蓝图区仍展示 4 个釉色缩略图及「售罄」标注。
  await expect(page.locator('.variant-sold')).toHaveCount(4);
  // 售罄整器不存在可添加的默认选项，购物袋仍为空。
  await expect(page.getByTestId('bag-count')).toHaveText('0');

  // 公道分茶杯 T02：苔绿两规格为 0，釉色级禁用；其余釉色可选。初始自动落到首个有货组合。
  await page.goto('/product/gong-dao-pitcher');
  await expect(page.locator('#product-title')).toHaveText('公道分茶杯');
  await expect(page.getByTestId('variant-MG')).toContainText('售罄');
  await expect(page.getByTestId('glaze-MG')).toBeDisabled();
  await expect(page.getByTestId('glaze-MG')).toHaveAttribute('aria-label', /本期售罄/);
  await expect(page.getByTestId('variant-SW')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('glaze-SW')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('product-price')).toContainText('¥112.00');
  await page.getByTestId('variant-OC').click();
  await expect(page.getByTestId('glaze-OC')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('product-price')).toContainText('¥112.00');
  await expect(page.getByTestId('product-price')).toContainText('赭石釉');
  await expect(page.getByTestId('spec-02')).toBeEnabled();
  await page.getByTestId('spec-02').click();
  await expect(page.getByTestId('product-price')).toContainText('¥136.00');
  await page.getByTestId('glaze-MG').click({ force: true });
  await expect(page.getByTestId('glaze-OC')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('product-price')).toContainText('¥136.00');

  // 松风杯 C02 的苔绿大杯仅余 2 件；规格/数量在组合切换时正确回退与重置。
  await page.goto('/product/song-feng-cup');
  await expect(page.locator('#product-title')).toHaveText('松风杯');
  await expect(page.getByTestId('variant-SW')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('glaze-MG').click();
  await expect(page.getByTestId('glaze-MG')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('spec-02')).toHaveAttribute('aria-label', /库存 2 件/);
  await expect(page.getByTestId('spec-01')).toHaveAttribute('aria-label', /库存 7 件/);
  await page.getByTestId('spec-02').click();
  await expect(page.getByTestId('spec-02')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('product-price')).toContainText('¥138.00');
  await expect(page.getByTestId('product-price')).toContainText('苔绿釉');
  await expect(page.locator('.option-block').nth(1).locator('.option-current')).toContainText('仅余 2 件');
  await page.getByTestId('qty-plus').click();
  await expect(page.getByTestId('qty-value')).toHaveText('2');
  await expect(page.getByTestId('qty-plus')).toBeDisabled();
  await expect(page.getByTestId('add-to-cart')).toContainText('¥276.00');
  // 切换到赭石时当前规格仍有货（OC-02 余 2）→ 保留规格 02；切回雪白（SW-02 余 5）也保留。
  await page.getByTestId('glaze-OC').click();
  await expect(page.getByTestId('spec-02')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('qty-value')).toHaveText('1');
  await expect(page.getByTestId('product-price')).toContainText('¥138.00');
  await expect(page.getByTestId('product-price')).toContainText('赭石釉');
  await page.getByTestId('glaze-SW').click();
  await expect(page.getByTestId('spec-02')).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('spec-01').click();
  await expect(page.getByTestId('product-price')).toContainText('¥109.50');
  // 切到靛灰：当前规格 01 仅余 1 件（IG-01）；大规格 02 仍有 9 件，两个规格均可选。
  await page.getByTestId('glaze-IG').click();
  await expect(page.getByTestId('spec-01')).toBeEnabled();
  await expect(page.getByTestId('spec-01')).toHaveAttribute('aria-label', /库存 1 件/);
  await expect(page.getByTestId('spec-02')).toBeEnabled();
  await expect(page.getByTestId('spec-02')).toHaveAttribute('aria-label', /库存 9 件/);
  await expect(page.getByTestId('variant-IG')).toBeEnabled();

  // 月白压手杯 C03：赭石整釉售罄；选靛灰后小规格有 5 件、大规格售罄。
  await page.goto('/product/yue-bai-cup');
  await expect(page.getByTestId('variant-OC')).toContainText('售罄');
  await expect(page.getByTestId('glaze-OC')).toBeDisabled();
  await page.getByTestId('variant-IG').click();
  await expect(page.getByTestId('glaze-IG')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('spec-01')).toBeEnabled();
  await expect(page.getByTestId('spec-02')).toBeDisabled();
  await expect(page.getByTestId('spec-02')).toContainText('此规格售罄');

  // 云脚杯 C01：靛灰两规格均 0，整釉禁用；苔绿大杯 0 而小杯 18 件。
  await page.goto('/product/yun-jiao-cup');
  await expect(page.getByTestId('glaze-IG')).toBeDisabled();
  await page.getByTestId('glaze-MG').click();
  await expect(page.getByTestId('spec-02')).toBeDisabled();
  await expect(page.getByTestId('spec-01')).toHaveAttribute('aria-label', /库存 18 件/);
  await expect(page.getByTestId('spec-01')).toHaveAttribute('aria-checked', 'true');
});

test('加购：同 SKU 合并、达到库存上限拒绝、localStorage 持久化、限购提示与移除/清空', async ({ page }) => {
  const search = (sku: string) => page.locator(`[data-testid="cart-line"][data-sku="${sku}"]`);
  // 月白压手杯 · 雪白釉 · 小规格（TH-C03-SW-01，列表价 ¥109，库存 10）。
  await page.goto('/product/yue-bai-cup');
  await expect(page.getByTestId('product-price')).toContainText('¥109.00');
  await page.getByTestId('qty-plus').click();
  await expect(page.getByTestId('qty-value')).toHaveText('2');
  await page.getByTestId('add-to-cart').click();
  await expect(page.getByTestId('add-feedback').locator('.feedback.ok')).toContainText('已加入购物袋，现有 2 件');
  await expect(page.getByTestId('bag-count')).toHaveText('2');
  // 再次加入同 SKU 同数量：合并为一行 4 件，不产生第二行。
  await page.getByTestId('add-to-cart').click();
  await expect(page.getByTestId('add-feedback').locator('.feedback.ok')).toContainText('已加入购物袋，现有 4 件');
  await expect(page.getByTestId('bag-count')).toHaveText('4');
  expect(await readStored(page, KEY.cart)).toEqual([{ sku: 'TH-C03-SW-01', qty: 4 }]);
  // 详情页刷新后购物袋角标仍在（localStorage 持久化）。
  await page.reload();
  await expect(page.getByTestId('bag-count')).toHaveText('4');

  // 松风杯 · 苔绿釉 · 大规格（TH-C02-MG-02，¥138，仅余 2 件）。选足 2 件加入。
  await page.goto('/product/song-feng-cup');
  await page.getByTestId('glaze-MG').click();
  await page.getByTestId('spec-02').click();
  await page.getByTestId('qty-plus').click();
  await expect(page.getByTestId('qty-value')).toHaveText('2');
  await page.getByTestId('add-to-cart').click();
  await expect(page.getByTestId('add-feedback').locator('.feedback.ok')).toContainText('已加入 2 件，已达库存上限（共 2 件）');
  await expect(page.getByTestId('bag-count')).toHaveText('6');
  // 再次加入：库存已尽（2/2），返回错误提示，不增量、不丢原购物袋。
  await page.getByTestId('add-to-cart').click();
  await expect(page.getByTestId('add-feedback').locator('.feedback.error')).toContainText('已达库存上限，购物袋已有 2 件');
  await expect(page.getByTestId('bag-count')).toHaveText('6');
  expect(await readStored(page, KEY.cart)).toEqual([{ sku: 'TH-C03-SW-01', qty: 4 }, { sku: 'TH-C02-MG-02', qty: 2 }]);

  // 进入购物袋：两行，分别显示所选釉/规格与金额。
  await page.getByTestId('bag-link').click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByTestId('cart-line')).toHaveCount(2);
  const cup = search('TH-C03-SW-01');
  const tallCup = search('TH-C02-MG-02');
  await expect(cup).toContainText('月白压手杯');
  await expect(cup).toContainText('雪白釉');
  await expect(cup.getByTestId('line-qty')).toHaveText('4');
  await expect(cup.getByTestId('line-total')).toHaveText('¥436.00');
  await expect(tallCup).toContainText('松风杯');
  await expect(tallCup).toContainText('苔绿釉');
  await expect(tallCup.getByTestId('line-qty')).toHaveText('2');
  await expect(tallCup.getByTestId('line-total')).toHaveText('¥276.00');
  await expect(tallCup.getByTestId('limit-note')).toContainText('已达该组合库存上限（2 件）');
  await expect(tallCup.getByTestId('line-plus')).toBeDisabled();
  // 6 件小计 ¥712.00 → 85 折 ¥605.20，直接免快递；折扣半分进位与运费联算。
  await expect(page.getByTestId('cart-subtotal')).toHaveText('¥712.00');
  await expect(page.getByTestId('tier-label')).toHaveText('满 5 件 85 折');
  await expect(page.getByTestId('cart-discount')).toHaveText('−¥106.80');
  await expect(page.getByTestId('cart-discounted')).toHaveText('¥605.20');
  await expect(page.getByTestId('cart-shipping')).toHaveText('¥0.00');
  await expect(page.getByTestId('cart-total')).toHaveText('¥605.20');

  // 购物袋刷新：行、数量、限购状态与合计均保留。
  await page.reload();
  await expect(page.getByTestId('cart-line')).toHaveCount(2);
  await expect(search('TH-C03-SW-01').getByTestId('line-qty')).toHaveText('4');
  await expect(search('TH-C02-MG-02').getByTestId('limit-note')).toBeVisible();
  await expect(page.getByTestId('cart-total')).toHaveText('¥605.20');
  await expect(page.getByTestId('bag-count')).toHaveText('6');

  // 行内步进器：+1 至 5 件（¥697.85），再 −1 回到 4 件（¥605.20）。
  await search('TH-C03-SW-01').getByTestId('line-plus').click();
  await expect(search('TH-C03-SW-01').getByTestId('line-qty')).toHaveText('5');
  await expect(page.getByTestId('bag-count')).toHaveText('7');
  await expect(page.getByTestId('cart-subtotal')).toHaveText('¥821.00');
  await expect(page.getByTestId('cart-total')).toHaveText('¥697.85');
  await search('TH-C03-SW-01').locator('button[aria-label="减少数量"]').click();
  await expect(search('TH-C03-SW-01').getByTestId('line-qty')).toHaveText('4');
  await expect(page.getByTestId('bag-count')).toHaveText('6');
  await expect(page.getByTestId('cart-total')).toHaveText('¥605.20');

  // 移除松风杯大杯 → 只剩雪白小杯 4 件：9 折后 ¥392.40，未满 ¥399 收快递 ¥12。
  await tallCup.getByTestId('remove-line').click();
  await expect(page.getByTestId('cart-line')).toHaveCount(1);
  await expect(page.getByTestId('bag-count')).toHaveText('4');
  await expect(page.getByTestId('cart-subtotal')).toHaveText('¥436.00');
  await expect(page.getByTestId('tier-label')).toHaveText('满 3 件 9 折');
  await expect(page.getByTestId('cart-discount')).toHaveText('−¥43.60');
  await expect(page.getByTestId('cart-discounted')).toHaveText('¥392.40');
  await expect(page.getByTestId('cart-shipping')).toHaveText('¥12.00');
  await expect(page.getByTestId('cart-total')).toHaveText('¥404.40');
  await page.reload();
  await expect(page.getByTestId('cart-line')).toHaveCount(1);
  await expect(page.getByTestId('cart-total')).toHaveText('¥404.40');

  // 清空购物袋：显示空态、角标 0、刷新后仍为空，存储键被移除。
  await page.getByTestId('clear-cart').click();
  await expect(page.getByTestId('cart-empty')).toBeVisible();
  await expect(page.getByTestId('bag-count')).toHaveText('0');
  expect(await readStored(page, KEY.cart)).toBeNull();
  await page.reload();
  await expect(page.getByTestId('cart-empty')).toBeVisible();
  await expect(page.getByTestId('bag-count')).toHaveText('0');
});

interface PricingScenario {
  name: string;
  lines: { sku: string; qty: number }[];
  express: { subtotal: string; discount: string | null; discounted: string; shipping: string; total: string; tier: string };
  pickup: { shipping: string; total: string };
}

const PRICING_SCENARIOS: PricingScenario[] = [
  {
    name: '2 件原价 ¥380.00 + 快递 ¥12 = ¥392.00；切自提免运 ¥380.00',
    lines: [{ sku: 'TH-C01-SW-01', qty: 2 }],
    express: { subtotal: '¥380.00', discount: null, discounted: '¥380.00', shipping: '¥12.00', total: '¥392.00', tier: '不足 3 件原价' },
    pickup: { shipping: '¥0.00', total: '¥380.00' },
  },
  {
    name: '3 件 9 折：¥328.50 − ¥32.85 = ¥295.65 + 运费 ¥12 = ¥307.65',
    lines: [{ sku: 'TH-C02-SW-01', qty: 3 }],
    express: { subtotal: '¥328.50', discount: '−¥32.85', discounted: '¥295.65', shipping: '¥12.00', total: '¥307.65', tier: '满 3 件 9 折' },
    pickup: { shipping: '¥0.00', total: '¥295.65' },
  },
  {
    name: '4 件 9 折：¥437.50 − ¥43.75 = ¥393.75（低于 399）+ 快递 ¥12 = ¥405.75；自提 ¥393.75',
    lines: [{ sku: 'TH-C02-SW-01', qty: 3 }, { sku: 'TH-C03-SW-01', qty: 1 }],
    express: { subtotal: '¥437.50', discount: '−¥43.75', discounted: '¥393.75', shipping: '¥12.00', total: '¥405.75', tier: '满 3 件 9 折' },
    pickup: { shipping: '¥0.00', total: '¥393.75' },
  },
  {
    name: '5 件 85 折半分进位：¥547.50 − ¥82.12 = ¥465.38，满 399 快递免运',
    lines: [{ sku: 'TH-C02-SW-01', qty: 5 }],
    express: { subtotal: '¥547.50', discount: '−¥82.12', discounted: '¥465.38', shipping: '¥0.00', total: '¥465.38', tier: '满 5 件 85 折' },
    pickup: { shipping: '¥0.00', total: '¥465.38' },
  },
  {
    name: '4 件跨器型 9 折：¥552.00 − ¥55.20 = ¥496.80，折后满 399 快递免运',
    lines: [{ sku: 'TH-C01-SW-01', qty: 2 }, { sku: 'TH-B01-MG-01', qty: 2 }],
    express: { subtotal: '¥552.00', discount: '−¥55.20', discounted: '¥496.80', shipping: '¥0.00', total: '¥496.80', tier: '满 3 件 9 折' },
    pickup: { shipping: '¥0.00', total: '¥496.80' },
  },
];

for (const [index, scenario] of PRICING_SCENARIOS.entries()) {
  test(`购物袋计价 ${index + 1}：${scenario.name}`, async ({ page }) => {
    await seedShop(page, { cart: scenario.lines, delivery: { method: 'express', pickupPointId: 'longyao' } });
    await page.goto('/cart');
    await expect(page.getByTestId('cart-line')).toHaveCount(scenario.lines.length);
    await expect(page.getByTestId('method-express')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('cart-subtotal')).toHaveText(scenario.express.subtotal);
    await expect(page.getByTestId('tier-label')).toHaveText(scenario.express.tier);
    if (scenario.express.discount) {
      await expect(page.getByTestId('cart-discount')).toHaveText(scenario.express.discount);
    } else {
      await expect(page.getByTestId('cart-discount')).toHaveCount(0);
    }
    await expect(page.getByTestId('cart-discounted')).toHaveText(scenario.express.discounted);
    await expect(page.getByTestId('cart-shipping')).toHaveText(scenario.express.shipping);
    await expect(page.getByTestId('cart-total')).toHaveText(scenario.express.total);
    // 运费提示反映「按折后商品额」的规则。
    if (scenario.express.shipping === '¥0.00') {
      await expect(page.getByTestId('shipping-hint')).toContainText('折后商品额已满 ¥399，快递免运');
    } else {
      await expect(page.getByTestId('shipping-hint')).toContainText('可免快递费');
      const discountedCents = Math.round(Number(scenario.express.discounted.replace(/[^0-9.]/g, '')) * 100);
      const gap = ((39900 - discountedCents) / 100).toFixed(2);
      await expect(page.getByTestId('shipping-hint')).toContainText('¥' + gap);
      await expect(page.getByTestId('cart-shipping')).toHaveText('¥12.00');
      await expect(page.getByTestId('cart-discounted')).toHaveText(scenario.express.discounted);
    }
    // 切到窑口自提：运费为 0，其余（件数折扣、折后商品额）不变；刷新后仍保留选择。
    await page.getByTestId('method-pickup').click();
    await expect(page.getByTestId('method-pickup')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('cart-shipping')).toHaveText(scenario.pickup.shipping);
    await expect(page.getByTestId('cart-discounted')).toHaveText(scenario.express.discounted);
    await expect(page.getByTestId('cart-total')).toHaveText(scenario.pickup.total);
    await expect(page.getByTestId('shipping-hint')).toContainText('窑口自提免运费');
    await page.reload();
    await expect(page.getByTestId('method-pickup')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('cart-total')).toHaveText(scenario.pickup.total);
    // 再切回快递恢复 ¥12 或免运。
    await page.getByTestId('method-express').click();
    await expect(page.getByTestId('cart-shipping')).toHaveText(scenario.express.shipping);
    await expect(page.getByTestId('cart-total')).toHaveText(scenario.express.total);
  });
}

test('购物袋：全售罄 SKU 被非法注入时会被清出；空车引导回目录', async ({ page }) => {
  await seedShop(page, { cart: [{ sku: 'TH-B02-SW-01', qty: 1 }, { sku: 'TH-UNKNOWN-00', qty: 2 }] });
  await page.goto('/cart');
  await expect(page.getByTestId('cart-empty')).toBeVisible();
  await expect(page.getByTestId('bag-count')).toHaveText('0');
  expect(await readStored(page, KEY.cart)).toBeNull();
  await page.getByTestId('cart-empty-cta').click();
  await expect(page).toHaveURL(/\/#catalog$/);
  await expect(page.getByTestId('product-card')).toHaveCount(12);
});
