import { expect, test } from '@playwright/test';
import catalog from '../src/data/catalog.json' with { type: 'json' };
import { KEY, fillExpressForm, readStored, seedShop } from './helpers';

type StoredOrder = {
  id: string;
  requestKey: string;
  createdAt: string;
  status: string;
  catalogVersion: string;
  lines: { sku: string; qty: number; lineTotalCents: number; itemName: string }[];
  pricing: Record<string, any>;
  delivery: Record<string, any>;
};

const FOUR_PIECE_CART = [{ sku: 'TH-C02-SW-01', qty: 3 }, { sku: 'TH-C03-SW-01', qty: 1 }];
const EXPRESS_DELIVERY = { method: 'express' as const, pickupPointId: 'longyao' };
const songfeng = catalog.pickupPoints.find((p) => p.id === 'songfeng')!;

test('结算校验：快递三项必填与手机/地址格式；自提免地址，取货人/手机必填且取货窑口有默认有效选项', async ({ page }) => {
  await seedShop(page, { cart: [{ sku: 'TH-C01-SW-01', qty: 2 }], delivery: EXPRESS_DELIVERY });
  await page.goto('/checkout');
  await expect(page.getByTestId('checkout-method-express')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('checkout-total')).toHaveText('¥392.00');
  await expect(page.getByTestId('checkout-shipping')).toHaveText('¥12.00');
  await expect(page.locator('h1.page-title')).toHaveText('确认订单');
  await expect(page.locator('#field-address')).toBeVisible();

  // 1) 什么都不填直接提交：三个字段都拦下，不离开结算页。
  await page.getByTestId('submit-order').click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByTestId('form-alert')).toContainText('还有 3 项信息需要补充或更正');
  await expect(page.locator('#err-recipient')).toHaveText('请填写收件人姓名');
  await expect(page.locator('#err-phone')).toHaveText('请填写手机号');
  await expect(page.locator('#err-address')).toHaveText('请填写详细收货地址（省市区与街道门牌）');
  expect(await readStored(page, KEY.orders)).toBeNull();

  // 2) 收件人合法、手机为 11 位但非大陆手机号段（12 开头）、地址不足 5 字。
  await fillExpressForm(page, '林小满', '12800001234', '杭州');
  await page.locator('#field-phone').blur();
  await expect(page.locator('#err-phone')).toHaveText('手机号格式不正确，请填写 11 位大陆手机号');
  await page.getByTestId('submit-order').click();
  await expect(page.getByTestId('form-alert')).toContainText('还有 2 项信息需要补充或更正');
  await expect(page.locator('#err-recipient')).toHaveCount(0);
  await expect(page.locator('#err-phone')).toContainText('手机号格式不正确');
  await expect(page.locator('#err-address')).toHaveText('地址太短了，请补充到街道门牌');
  await expect(page.locator('#field-phone')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#field-address')).toHaveAttribute('aria-invalid', 'true');

  // 3) 修正手机；短地址仍被拦截，错误定位到地址一项。
  await page.locator('#field-phone').fill('13800001234');
  await page.getByTestId('submit-order').click();
  await expect(page.getByTestId('form-alert')).toContainText('还有 1 项信息需要补充或更正');
  await expect(page.locator('#err-phone')).toHaveCount(0);
  await expect(page.locator('#err-address')).toContainText('地址太短了');
  await expect(page).toHaveURL(/\/checkout$/);
  expect(await readStored(page, KEY.orders)).toBeNull();

  // 4) 改窑口自提：无需地址、快递费归零，表单标签切为取货人/取货窑口。
  await page.getByTestId('checkout-method-pickup').click();
  await expect(page.getByTestId('checkout-method-pickup')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('checkout-shipping')).toHaveText('¥0.00');
  await expect(page.getByTestId('checkout-discounted')).toHaveText('¥380.00');
  await expect(page.getByTestId('checkout-total')).toHaveText('¥380.00');
  await expect(page.locator('#field-address')).toHaveCount(0);
  await expect(page.locator('#err-address')).toHaveCount(0);
  await expect(page.locator('#contact-title')).toHaveText('取货信息');
  await expect(page.locator('#pickup-label')).toContainText('取货窑口');
  await expect(page.locator('label[for="field-recipient"]')).toContainText('取货人');
  await expect(page.getByTestId('pickup-longyao')).toHaveAttribute('aria-checked', 'true');

  // 5) 自提时清空取货人/手机再提交：只报这两项，取货窑口已有有效默认值。
  await page.locator('#field-recipient').fill('');
  await page.locator('#field-phone').fill('');
  await page.getByTestId('submit-order').click();
  await expect(page.getByTestId('form-alert')).toContainText('还有 2 项信息需要补充或更正');
  await expect(page.locator('#err-recipient')).toHaveText('请填写取货人姓名');
  await expect(page.locator('#err-phone')).toHaveText('请填写手机号');
  await expect(page.locator('#err-pickupPointId')).toHaveCount(0);
  await expect(page.getByTestId('checkout-total')).toHaveText('¥380.00');

  // 6) 切换第二家窑口并填入取货人与有效手机后，校验错误即时清除；本用例不提交，订单仍为 0。
  await page.getByTestId('pickup-songfeng').click();
  await expect(page.getByTestId('pickup-songfeng')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('pickup-longyao')).toHaveAttribute('aria-checked', 'false');
  await page.locator('#field-recipient').fill('周青禾');
  await page.locator('#field-phone').fill('13912345678');
  await expect(page.locator('#err-recipient')).toHaveCount(0);
  await expect(page.locator('#err-phone')).toHaveCount(0);
  await expect(page.getByTestId('checkout-total')).toHaveText('¥380.00');
  expect(await readStored(page, KEY.orders)).toBeNull();
  await expect(page.getByTestId('bag-count')).toHaveText('2');
  const delivery = await readStored<{ method: string; pickupPointId: string }>(page, KEY.delivery);
  expect(delivery).toEqual({ method: 'pickup', pickupPointId: 'songfeng' });
});

test('快递下单：一次成单、逐 SKU 扣库、清空购物袋，确认页刷新保留，回退不回到结算表单且不二次成单', async ({ page }) => {
  await seedShop(page, { cart: FOUR_PIECE_CART, delivery: EXPRESS_DELIVERY });
  await page.goto('/cart');
  await expect(page.getByTestId('cart-total')).toHaveText('¥405.75');
  await page.getByTestId('go-checkout').click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByTestId('checkout-subtotal')).toHaveText('¥437.50');
  await expect(page.getByTestId('checkout-discount')).toHaveText('−¥43.75');
  await expect(page.getByTestId('checkout-discounted')).toHaveText('¥393.75');
  await expect(page.getByTestId('checkout-shipping')).toHaveText('¥12.00');
  await expect(page.getByTestId('checkout-total')).toHaveText('¥405.75');
  await expect(page.getByTestId('summary-line')).toHaveCount(2);

  await fillExpressForm(page);
  await expect(page.getByTestId('submit-order')).toContainText('¥405.75');
  await page.getByTestId('submit-order').click();
  await expect(page).toHaveURL(/\/order\/TF-\d{8}-[A-Z0-9]{4}$/);
  const orderId = (await page.getByTestId('order-id').innerText()).trim();
  expect(orderId).toMatch(/^TF-\d{8}-[A-Z0-9]{4}$/);

  await expect(page.locator('.order-title')).toContainText('窑火已记下');
  await expect(page.getByTestId('order-discount')).toHaveText('−¥43.75');
  await expect(page.getByTestId('order-discounted')).toHaveText('¥393.75');
  await expect(page.getByTestId('order-shipping')).toHaveText('¥12.00');
  await expect(page.getByTestId('order-total')).toHaveText('¥405.75');
  await expect(page.getByTestId('order-line')).toHaveCount(2);
  await expect(page.locator('[data-testid="order-line"][data-sku="TH-C02-SW-01"]')).toContainText('松风杯');
  await expect(page.locator('[data-testid="order-line"][data-sku="TH-C03-SW-01"]')).toContainText('月白压手杯');
  await expect(page.locator('.delivery-list')).toContainText('林小满');
  await expect(page.locator('.delivery-list')).toContainText('138****1234');
  await expect(page.locator('.delivery-list')).toContainText('浙江省杭州市青岚镇龙窑路八号');
  await expect(page.getByTestId('bag-count')).toHaveText('0');

  // 落盘核验：1 张订单、2 个 SKU 的绝对剩余库存、购物袋键已移除。
  const orders = await readStored<StoredOrder[]>(page, KEY.orders);
  expect(orders).toHaveLength(1);
  const order = orders![0];
  expect(order.id).toBe(orderId);
  expect(order.status).toBe('confirmed');
  expect(order.catalogVersion).toBe(catalog.meta.version);
  expect(order.requestKey).toMatch(/^req-/);
  expect(order.pricing).toMatchObject({
    method: 'express', pieces: 4, subtotalCents: 43750, percentOff: 10, discountCents: 4375,
    discountedMerchandiseCents: 39375, shippingCents: 1200, totalCents: 40575,
  });
  expect(order.delivery).toMatchObject({
    method: 'express', recipient: '林小满', phone: '13800001234', address: '浙江省杭州市青岚镇龙窑路八号',
  });
  expect(order.lines.map((l) => [l.sku, l.qty, l.lineTotalCents])).toEqual([
    ['TH-C02-SW-01', 3, 32850], ['TH-C03-SW-01', 1, 10900],
  ]);
  const afterOrder = await readStored<Record<string, number>>(page, KEY.inventory);
  expect(afterOrder).toEqual({ 'TH-C02-SW-01': 6, 'TH-C03-SW-01': 9 });
  expect(await readStored(page, KEY.cart)).toBeNull();

  // 刷新确认页：订单号、金额、行项目都不丢；不追加订单、不重复扣库。
  await page.reload();
  await expect(page.getByTestId('order-id')).toHaveText(orderId);
  await expect(page.getByTestId('order-total')).toHaveText('¥405.75');
  await expect(page.getByTestId('order-line')).toHaveCount(2);
  expect(await readStored<StoredOrder[]>(page, KEY.orders)).toHaveLength(1);
  expect(await readStored<Record<string, number>>(page, KEY.inventory)).toEqual({ 'TH-C02-SW-01': 6, 'TH-C03-SW-01': 9 });

  // 回退：结算页被 replace 成确认页，故上一页是购物袋（且购物袋已清空），不会回到可重复提交的表单。
  await page.goBack();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByTestId('cart-empty')).toBeVisible();
  await expect(page.getByTestId('bag-count')).toHaveText('0');
  // 再前进回确认页，订单与库存仍只一份。
  await page.goForward();
  await expect(page.getByTestId('order-id')).toHaveText(orderId);
  await expect(page.getByTestId('order-total')).toHaveText('¥405.75');
  // 直接访问空购物袋的结算页：显示空态，不能再落第二单。
  await page.goto('/checkout');
  await expect(page.getByTestId('checkout-empty')).toBeVisible();
  await expect(page.getByTestId('submit-order')).toHaveCount(0);
  expect(await readStored<StoredOrder[]>(page, KEY.orders)).toHaveLength(1);
  expect(await readStored<Record<string, number>>(page, KEY.inventory)).toEqual({ 'TH-C02-SW-01': 6, 'TH-C03-SW-01': 9 });
  expect(await readStored(page, KEY.cart)).toBeNull();
});

test('幂等：同一结算页连续 5 次 requestSubmit 只成立 1 单、只扣库 1 次', async ({ page }) => {
  // 云脚杯 · 雪白釉 · 大规格（TH-C01-SW-02，¥248，库存 6）买 2 件：2 件原价无折扣；折后商品额 ¥496 ≥ ¥399，快递免运，合计 ¥496.00。
  await seedShop(page, { cart: [{ sku: 'TH-C01-SW-02', qty: 2 }], delivery: EXPRESS_DELIVERY });
  await page.goto('/cart');
  await expect(page.getByTestId('cart-total')).toHaveText('¥496.00');
  await page.getByTestId('go-checkout').click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByTestId('checkout-total')).toHaveText('¥496.00');
  await fillExpressForm(page);

  // 同一帧里连发 5 次提交：模拟双击、连按回车与重试。提交锁让第 2–5 次直接返回，只有第 1 次进入 placeOrder。
  await page.getByTestId('checkout-form').evaluate((form) => {
    const el = form as HTMLFormElement;
    for (let i = 0; i < 5; i += 1) el.requestSubmit();
  });
  await expect(page).toHaveURL(/\/order\/TF-\d{8}-[A-Z0-9]{4}$/);
  const orderId = (await page.getByTestId('order-id').innerText()).trim();
  await expect(page.getByTestId('order-total')).toHaveText('¥496.00');
  await expect(page.getByTestId('order-shipping')).toHaveText('¥0.00');
  await expect(page.getByTestId('order-discount')).toHaveCount(0);
  await expect(page.getByTestId('order-line')).toHaveCount(1);
  await expect(page.getByTestId('order-line')).toContainText('¥248.00 × 2');
  await expect(page.getByTestId('bag-count')).toHaveText('0');

  const orders = await readStored<StoredOrder[]>(page, KEY.orders);
  expect(orders).toHaveLength(1);
  expect(orders![0]!.id).toBe(orderId);
  expect(orders![0]!.pricing).toMatchObject({ pieces: 2, subtotalCents: 49600, discountCents: 0, shippingCents: 0, totalCents: 49600 });
  expect(await readStored<Record<string, number>>(page, KEY.inventory)).toEqual({ 'TH-C01-SW-02': 4 });
  expect(await readStored(page, KEY.cart)).toBeNull();

  // 回退再前进、刷新各一遍，订单数仍为 1，库存仍是 6 − 2 = 4（不是 6 − 4）。
  await page.reload();
  await expect(page.getByTestId('order-id')).toHaveText(orderId);
  await page.goBack();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByTestId('cart-empty')).toBeVisible();
  await page.goForward();
  await expect(page.getByTestId('order-id')).toHaveText(orderId);
  expect(await readStored<StoredOrder[]>(page, KEY.orders)).toHaveLength(1);
  expect(await readStored<Record<string, number>>(page, KEY.inventory)).toEqual({ 'TH-C01-SW-02': 4 });
});

test('窑口自提：免运 ¥393.75，回车提交一次成单，确认页保留取货窑口与脱敏手机号', async ({ page }) => {
  await seedShop(page, { cart: FOUR_PIECE_CART, delivery: { method: 'pickup', pickupPointId: 'songfeng' } });
  await page.goto('/cart');
  await expect(page.getByTestId('method-pickup')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('cart-shipping')).toHaveText('¥0.00');
  await expect(page.getByTestId('cart-total')).toHaveText('¥393.75');
  await page.getByTestId('go-checkout').click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByTestId('checkout-method-pickup')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('checkout-shipping')).toHaveText('¥0.00');
  await expect(page.getByTestId('checkout-total')).toHaveText('¥393.75');
  await expect(page.getByTestId('pickup-songfeng')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('pickup-longyao')).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('#field-address')).toHaveCount(0);
  await expect(page.locator('#field-recipient')).toBeVisible();
  await expect(page.locator('h2#contact-title')).toHaveText('取货信息');
  await expect(page.locator('.checkout-delivery-name')).toHaveText(songfeng.name);

  await page.locator('#field-recipient').fill('周青禾');
  await page.locator('#field-phone').fill('13912345678');
  await page.getByTestId('submit-order').focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/order\/TF-\d{8}-[A-Z0-9]{4}$/);
  const orderId = (await page.getByTestId('order-id').innerText()).trim();
  await expect(page.getByTestId('order-discount')).toHaveText('−¥43.75');
  await expect(page.getByTestId('order-discounted')).toHaveText('¥393.75');
  await expect(page.getByTestId('order-shipping')).toHaveText('¥0.00');
  await expect(page.getByTestId('order-total')).toHaveText('¥393.75');
  await expect(page.getByTestId('order-pickup-name')).toHaveText(songfeng.name);
  await expect(page.locator('.delivery-list')).toContainText('取货窑口');
  await expect(page.locator('.delivery-list')).toContainText('窑口地址');
  await expect(page.locator('.delivery-list')).toContainText(songfeng.address);
  await expect(page.locator('.delivery-list')).toContainText('取货人');
  await expect(page.locator('.delivery-list')).toContainText('周青禾');
  await expect(page.locator('.delivery-list')).toContainText('139****5678');
  await expect(page.locator('.delivery-list')).not.toContainText('13912345678');
  await expect(page.locator('.delivery-list')).not.toContainText('收货地址');
  await expect(page.locator('.order-pickup-tip')).toContainText(orderId);
  await expect(page.getByTestId('bag-count')).toHaveText('0');

  const orders = await readStored<StoredOrder[]>(page, KEY.orders);
  expect(orders).toHaveLength(1);
  expect(orders![0]!.pricing).toMatchObject({
    method: 'pickup', pieces: 4, subtotalCents: 43750, discountCents: 4375, discountedMerchandiseCents: 39375,
    shippingCents: 0, totalCents: 39375,
  });
  expect(orders![0]!.delivery).toMatchObject({
    method: 'pickup', recipient: '周青禾', phone: '13912345678', address: '', pickupPointId: 'songfeng',
    pickupPointName: songfeng.name, pickupPointAddress: songfeng.address, pickupPointHours: songfeng.hours,
  });
  expect(orders![0]!.delivery).not.toHaveProperty('收货地址');
  expect(await readStored<Record<string, number>>(page, KEY.inventory)).toEqual({ 'TH-C02-SW-01': 6, 'TH-C03-SW-01': 9 });
  expect(await readStored(page, KEY.cart)).toBeNull();

  await page.reload();
  await expect(page.getByTestId('order-id')).toHaveText(orderId);
  await expect(page.getByTestId('order-pickup-name')).toHaveText(songfeng.name);
  await expect(page.getByTestId('order-total')).toHaveText('¥393.75');
  expect(await readStored<StoredOrder[]>(page, KEY.orders)).toHaveLength(1);
  expect(await readStored<Record<string, number>>(page, KEY.inventory)).toEqual({ 'TH-C02-SW-01': 6, 'TH-C03-SW-01': 9 });
});

test('库存冲突：另一标签页扣减后提交，整单不成立、不扣库、购物袋保留；调整后按新数量一次成功', async ({ page, context }) => {
  await seedShop(page, { cart: FOUR_PIECE_CART, delivery: EXPRESS_DELIVERY });
  await page.goto('/cart');
  await page.getByTestId('go-checkout').click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByTestId('checkout-total')).toHaveText('¥405.75');
  await fillExpressForm(page);

  // 模拟另一位访客/另一标签页刚把 TH-C02-SW-01 的可售库存由 9 扣到 2；本页内存仍显示 9。
  const other = await context.newPage();
  await other.goto('/');
  await other.evaluate(() => { window.localStorage.setItem('taohuo.inventory.v1', JSON.stringify({ 'TH-C02-SW-01': 2 })); });
  await other.close();

  await page.getByTestId('submit-order').click();
  await expect(page.getByTestId('stock-conflict')).toBeVisible();
  await expect(page.getByTestId('form-alert')).toContainText('库存刚刚发生变化，订单未成立，也没有扣减任何库存');
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByTestId('conflict-line')).toHaveCount(1);
  const conflict = page.getByTestId('conflict-line');
  await expect(conflict).toContainText('松风杯');
  await expect(conflict).toContainText('雪白釉');
  await expect(conflict).toContainText('需要 3 件，当前仅余 2 件');
  await expect(conflict).toContainText('库存不足');
  await expect(page.getByTestId('stock-conflict')).toContainText('本单未成立');
  await expect(page.getByTestId('stock-conflict')).toContainText('库存没有扣减，购物袋也保持提交前的原样');

  // 整单不成立：0 张订单、库存仍是其它页写入的 2、购物袋原样 4 件且表单内容仍保留。
  expect(await readStored(page, KEY.orders)).toBeNull();
  expect(await readStored<Record<string, number>>(page, KEY.inventory)).toEqual({ 'TH-C02-SW-01': 2 });
  expect(await readStored(page, KEY.cart)).toEqual(FOUR_PIECE_CART);
  await expect(page.getByTestId('bag-count')).toHaveText('4');
  await expect(page.locator('#field-recipient')).toHaveValue('林小满');
  await expect(page.locator('#field-phone')).toHaveValue('13800001234');
  await expect(page.locator('#field-address')).toHaveValue('浙江省杭州市青岚镇龙窑路八号');
  await expect(page.getByTestId('checkout-total')).toHaveText('¥405.75');

  // 按最新库存调整：松风杯 3 → 2，购物袋共 3 件，合计实时重算为 ¥307.20。
  await page.getByTestId('adjust-cart').click();
  await expect(page.getByTestId('stock-conflict')).toHaveCount(0);
  await expect(page.getByTestId('form-alert')).toContainText('已按最新库存调整购物袋');
  await expect(page.getByTestId('bag-count')).toHaveText('3');
  expect(await readStored(page, KEY.cart)).toEqual([{ sku: 'TH-C02-SW-01', qty: 2 }, { sku: 'TH-C03-SW-01', qty: 1 }]);
  const firstLine = page.getByTestId('summary-line').first();
  await expect(firstLine).toContainText('松风杯');
  await expect(firstLine).toContainText('雪白釉');
  await expect(firstLine).toContainText('× 2');
  await expect(page.getByTestId('checkout-subtotal')).toHaveText('¥328.00');
  await expect(page.getByTestId('checkout-discount')).toHaveText('−¥32.80');
  await expect(page.getByTestId('checkout-discounted')).toHaveText('¥295.20');
  await expect(page.getByTestId('checkout-shipping')).toHaveText('¥12.00');
  await expect(page.getByTestId('checkout-total')).toHaveText('¥307.20');

  // 表单值未丢；同一结算页重新提交成功，只生成一单并只扣新数量。
  await page.getByTestId('submit-order').click();
  await expect(page).toHaveURL(/\/order\/TF-\d{8}-[A-Z0-9]{4}$/);
  const orderId = (await page.getByTestId('order-id').innerText()).trim();
  await expect(page.getByTestId('order-total')).toHaveText('¥307.20');
  await expect(page.getByTestId('order-discount')).toHaveText('−¥32.80');
  await expect(page.getByTestId('order-discounted')).toHaveText('¥295.20');
  await expect(page.getByTestId('order-shipping')).toHaveText('¥12.00');
  await expect(page.getByTestId('order-line')).toHaveCount(2);
  const orders = await readStored<StoredOrder[]>(page, KEY.orders);
  expect(orders).toHaveLength(1);
  expect(orders![0]!.id).toBe(orderId);
  expect(orders![0]!.pricing).toMatchObject({
    pieces: 3, subtotalCents: 32800, percentOff: 10, discountCents: 3280,
    discountedMerchandiseCents: 29520, shippingCents: 1200, totalCents: 30720,
  });
  expect(orders![0]!.lines.map((l) => [l.sku, l.qty])).toEqual([['TH-C02-SW-01', 2], ['TH-C03-SW-01', 1]]);
  expect(await readStored<Record<string, number>>(page, KEY.inventory)).toEqual({ 'TH-C02-SW-01': 0, 'TH-C03-SW-01': 9 });
  expect(await readStored(page, KEY.cart)).toBeNull();

  // 刷新确认页仍只有这一单；回退落在空购物袋，不能再次成单。
  await page.reload();
  await expect(page.getByTestId('order-id')).toHaveText(orderId);
  await page.goBack();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByTestId('cart-empty')).toBeVisible();
  expect(await readStored<StoredOrder[]>(page, KEY.orders)).toHaveLength(1);
  expect(await readStored<Record<string, number>>(page, KEY.inventory)).toEqual({ 'TH-C02-SW-01': 0, 'TH-C03-SW-01': 9 });
});
