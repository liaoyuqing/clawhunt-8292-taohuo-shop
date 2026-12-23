import { expect, test } from '@playwright/test';
import catalog from '../src/data/catalog.json' with { type: 'json' };
import { visibleCardCodes } from './helpers';

const cards = (page: import('@playwright/test').Page) => page.getByTestId('product-card');
const card = (page: import('@playwright/test').Page, code: string) => page.locator(`[data-testid="product-card"][data-item="${code}"]`);

test('目录：12 款器型 / 96 SKU，库存三态与整器售罄卡片可见', async ({ page }) => {
  // 对目录 JSON 本身做独立断言：96 个唯一 SKU，三态数量为 32 / 9 / 55，在库 64。
  const skus = catalog.items.flatMap((item) => item.skus);
  expect(catalog.items).toHaveLength(12);
  expect(catalog.glazes).toHaveLength(4);
  expect(catalog.items.every((item) => item.specs.length === 2 && item.skus.length === 8)).toBe(true);
  expect(new Set(skus.map((sku) => sku.code)).size).toBe(96);
  const stateCounts = skus.reduce((acc, sku) => {
    const key = sku.stock <= 0 ? 'soldout' : sku.stock <= 2 ? 'low' : 'ample';
    acc[key] += 1;
    return acc;
  }, { soldout: 0, low: 0, ample: 0 });
  expect(stateCounts).toEqual({ soldout: 32, low: 9, ample: 55 });
  expect(skus.filter((sku) => sku.stock > 0)).toHaveLength(64);

  await page.goto('/');
  await expect(page.getByRole('heading', { name: /把一抔山土/ })).toBeVisible();
  await expect(cards(page)).toHaveCount(12);
  await expect(page.getByTestId('results-count')).toContainText('共 12 款器物');
  await expect(page.getByTestId('results-count')).toContainText('可选规格 64 件');
  await expect(page.getByTestId('clear-filters')).toHaveCount(0);

  // 每张卡片的聚合库存等于其 8 个 SKU 的种子库存之和。
  for (const item of catalog.items) {
    const total = item.skus.reduce((n, sku) => n + sku.stock, 0);
    await expect(card(page, item.code)).toHaveAttribute('data-stock', String(total));
    await expect(card(page, item.code)).toContainText(item.name);
  }

  // 整器售罄（B02 霜降大碗）：卡片有明确两个状态词，而非隐藏。
  const soldout = card(page, 'B02');
  await expect(soldout).toContainText('本期售罄');
  await expect(soldout).toContainText('等待下一窑');
  await expect(soldout.locator('.card-link')).toHaveAttribute('aria-label', /本期已售罄，查看详情/);
  // 新作徽标仍展示；有库存的器型不出现售罄徽标。
  await expect(card(page, 'P03')).toContainText('冬窑新作');
  await expect(card(page, 'C01')).not.toContainText('本期售罄');
  await expect(card(page, 'C01')).toContainText('¥190.00');
  // 只余 1–2 件的三态在 SKU 级（目录卡按整器聚合，不误标整器售罄）。
  expect(skus.filter((sku) => sku.stock > 0 && sku.stock <= 2).map((sku) => sku.code).sort()).toEqual([
    'TH-B01-MG-01', 'TH-B03-MG-01', 'TH-B03-SW-02', 'TH-C02-IG-01', 'TH-C02-MG-02',
    'TH-C02-OC-02', 'TH-P01-SW-02', 'TH-P02-MG-02', 'TH-T01-SW-02',
  ]);
});

test('目录：搜索、多选釉色、排序、仅看有货同步 URL，刷新/回退/清空皆恢复状态', async ({ page }) => {
  await page.goto('/');
  const search = page.getByLabel('搜索器物名或釉色');
  const formGroup = page.getByRole('group', { name: '按器型筛选' });
  const glazeGroup = page.getByRole('group', { name: '按釉色筛选，可多选' });
  const params = () => new URL(page.url()).searchParams;

  // 关键词「杯」命中 4 款：云脚杯、松风杯、月白压手杯、公道分茶杯。
  await search.fill('杯');
  await expect(cards(page)).toHaveCount(4);
  expect(params().get('q')).toBe('杯');
  await expect.poll(() => visibleCardCodes(page)).toEqual(['C01', 'C02', 'C03', 'T02']);
  await expect(page.getByTestId('results-count')).toContainText('共 4 款器物');

  // 叠加器型=茶器 → 只剩公道分茶杯，URL 同时保留 q 与 form。
  await formGroup.getByRole('button', { name: '茶器' }).click();
  await expect(cards(page)).toHaveCount(1);
  expect(params().get('q')).toBe('杯');
  expect(params().get('form')).toBe('tea');
  await expect(formGroup.getByRole('button', { name: '茶器' })).toHaveAttribute('aria-pressed', 'true');

  // 清掉关键词后茶器 3 款，默认编辑序 T01/T02/T03；清空搜索使用 replace，不污染有效历史。
  await search.fill('');
  await expect(cards(page)).toHaveCount(3);
  await expect.poll(() => visibleCardCodes(page)).toEqual(['T01', 'T02', 'T03']);
  expect(params().get('q')).toBeNull();
  expect(params().get('form')).toBe('tea');

  // 釉色可多选：雪白 + 靛灰；参数按目录顺序、逗号分隔。
  await glazeGroup.getByRole('button', { name: '雪白釉' }).click();
  await expect(glazeGroup.getByRole('button', { name: '雪白釉' })).toHaveAttribute('aria-pressed', 'true');
  await glazeGroup.getByRole('button', { name: '靛灰釉' }).click();
  await expect(page).toHaveURL(/glaze=SW%2CIG/);
  expect(params().get('glaze')).toBe('SW,IG');
  await expect(glazeGroup.getByRole('button', { name: '靛灰釉' })).toHaveAttribute('aria-pressed', 'true');
  await expect(cards(page)).toHaveCount(3);
  await expect(page.getByTestId('results-count')).toContainText('可选规格 10 件');

  // 排序=列表价从低到高：T02 ¥112 → T03 ¥156 → T01 ¥268。
  await page.selectOption('#sort-select', 'price-asc');
  expect(params().get('sort')).toBe('price-asc');
  await expect(page.locator('.results-sort')).toContainText('列表价从低到高');
  await expect.poll(() => visibleCardCodes(page)).toEqual(['T02', 'T03', 'T01']);

  // 仅看有货 → stock=in，三款都有货故数量不变。
  await page.locator('label.switch').click();
  const stockSwitch = page.getByRole('checkbox', { name: '仅看有货' });
  expect(params().get('stock')).toBe('in');
  await expect(stockSwitch).toBeChecked();
  await expect(cards(page)).toHaveCount(3);
  await expect(page.getByTestId('clear-filters')).toBeVisible();

  // 刷新后由 URL 完整恢复控件与结果。
  await page.reload();
  await expect(cards(page)).toHaveCount(3);
  await expect(page.getByRole('checkbox', { name: '仅看有货' })).toBeChecked();
  await expect(page.getByRole('button', { name: '雪白釉' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '靛灰釉' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '茶器' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#sort-select')).toHaveValue('price-asc');
  await expect.poll(() => visibleCardCodes(page)).toEqual(['T02', 'T03', 'T01']);

  // 浏览器回退：仅撤销最近一次 stock=in，其余状态保持。
  await page.goBack();
  await expect(page).not.toHaveURL(/stock=in/);
  expect(params().get('form')).toBe('tea');
  expect(params().get('glaze')).toBe('SW,IG');
  expect(params().get('sort')).toBe('price-asc');
  expect(params().get('stock')).toBeNull();
  await expect(page.getByRole('checkbox', { name: '仅看有货' })).not.toBeChecked();
  await expect(cards(page)).toHaveCount(3);

  // 清空全部筛选回到 12 款编辑序，URL 参数清空。
  await page.getByTestId('clear-filters').click();
  await expect(cards(page)).toHaveCount(12);
  expect(new URL(page.url()).search).toBe('');
  await expect.poll(() => visibleCardCodes(page)).toEqual(catalog.items.slice().sort((a, b) => a.editorialRank - b.editorialRank).map((i) => i.code));
  await expect(page.getByTestId('clear-filters')).toHaveCount(0);
});

test('目录：深链恢复复合筛选，空结果给可用的清空与建议入口', async ({ page }) => {
  // 碗 + 靛灰 + 有货 + 上新优先：B03 山霭汤碗在前，B01 苔痕饭碗在后；B02 售罄被排除。
  await page.goto('/?form=bowl&glaze=IG&stock=in&sort=newest');
  await expect(cards(page)).toHaveCount(2);
  await expect.poll(() => visibleCardCodes(page)).toEqual(['B03', 'B01']);
  await expect(page.getByTestId('results-count')).toContainText('共 2 款器物');
  await expect(page.getByTestId('results-count')).toContainText('可选规格 4 件');
  await expect(page.getByRole('button', { name: '碗' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '靛灰釉' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('checkbox', { name: '仅看有货' })).toBeChecked();
  await expect(page.locator('#sort-select')).toHaveValue('newest');
  await expect(page.locator('.results-sort')).toContainText('上新优先');
  // B02 霜降大碗的 IG 规格全为 0，已因 stock=in 被排除。
  await expect(card(page, 'B02')).toHaveCount(0);

  // 仅釉色=雪白且仅看有货：11 款器物有在库雪白规格，可选 SKU 19 件。
  await page.goto('/?glaze=SW&stock=in');
  await expect(cards(page)).toHaveCount(11);
  await expect(page.getByTestId('results-count')).toContainText('可选规格 19 件');
  await expect(card(page, 'B02')).toHaveCount(0);
  await expect(card(page, 'T01')).toHaveCount(1);

  // 无结果态：内容区给出建议词，点击建议词即改写 URL 并恢复结果。
  await page.goto('/');
  await page.getByLabel('搜索器物名或釉色').fill('火星杯');
  await expect(cards(page)).toHaveCount(0);
  await expect(page.getByTestId('catalog-empty')).toBeVisible();
  await expect(page.getByTestId('results-count')).toContainText('共 0 款器物');
  await expect(page.getByTestId('results-count')).toContainText('可选规格 0 件');
  await page.getByTestId('catalog-empty').getByRole('button', { name: '「苔绿」' }).click();
  await expect(cards(page)).toHaveCount(catalog.items.length);
  expect(new URL(page.url()).searchParams.get('q')).toBe('苔绿');
  // 苔绿是目录釉色名，故 12 款都与关键词相关；叠加仅看有货后只排除整器售罄的 B02。
  await page.locator('label.switch').click();
  await expect(card(page, 'B02')).toHaveCount(0);
  await expect(card(page, 'T02')).toHaveCount(1);
  await expect(card(page, 'C01')).toHaveCount(1);
  await expect(page.getByTestId('results-count')).toContainText('共 11 款器物');
  // 空结果面板的「清空全部筛选」在无结果时可用。
  await page.locator('label.switch').click();
  await page.getByLabel('搜索器物名或釉色').fill('无此器物');
  await expect(page.getByTestId('catalog-empty')).toBeVisible();
  await page.getByTestId('catalog-empty').getByRole('button', { name: '清空全部筛选' }).click();
  await expect(cards(page)).toHaveCount(12);
  expect(new URL(page.url()).search).toBe('');
});
