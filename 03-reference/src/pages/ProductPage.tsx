import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useShop } from '../state/shop';
import { itemBySlug } from '../lib/catalogView';
import { totalPieces } from '../lib/cart';
import { formatYuan } from '../lib/format';
import { nextTierForPieces, tierForPieces } from '../lib/pricing';
import type { Item } from '../lib/types';
import { VesselArt } from '../components/VesselArt';
import { ProductCard } from '../components/ProductCard';
import { CheckIcon, LeafIcon, MinusIcon, PlusIcon, TruckIcon } from '../components/Icons';
import { NotFoundPage } from './NotFoundPage';

export function ProductPage() {
  const { slug } = useParams();
  const { store } = useShop();
  const item = slug ? itemBySlug(store.catalog, slug) : undefined;
  if (!item) return <NotFoundPage />;
  return <ProductDetail key={item.code} item={item} />;
}

function ProductDetail({ item }: { item: Item }) {
  const { store, state } = useShop();
  const catalog = store.catalog;
  const rules = catalog.rules;
  const skus = item.skus;
  const category = catalog.categories.find((c) => c.code === item.category);
  const stockOf = (code: string) => store.getStock(code);
  const glazeStock = (code: string) => skus.filter((s) => s.glazeCode === code).reduce((n, s) => n + stockOf(s.code), 0);
  const skuFor = (g: string, sp: string) => skus.find((s) => s.glazeCode === g && s.specCode === sp);
  const specStock = (g: string, sp: string) => { const s = skuFor(g, sp); return s ? stockOf(s.code) : 0; };

  function initialSelection(): { glaze: string; spec: string } {
    for (const g of catalog.glazeOrder) {
      if (glazeStock(g) <= 0) continue;
      const inStockSpec = item.specs.find((sp) => specStock(g, sp.code) > 0);
      return { glaze: g, spec: inStockSpec?.code ?? item.specs[0].code };
    }
    return { glaze: catalog.glazeOrder[0], spec: item.specs[0].code };
  }
  const initial = useMemo(initialSelection, []); // 仅首次挂载时决定默认选项
  const [glazeCode, setGlazeCode] = useState(initial.glaze);
  const [specCode, setSpecCode] = useState(initial.spec);
  const [qty, setQty] = useState(1);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'error'; message: string } | null>(null);

  const selectedGlaze = catalog.glazes.find((g) => g.code === glazeCode) ?? catalog.glazes[0];
  const selectedSku = skuFor(glazeCode, specCode) ?? skus[0];
  const selectedSpec = item.specs.find((s) => s.code === selectedSku.specCode) ?? item.specs[0];
  const stock = stockOf(selectedSku.code);
  const itemHasAny = skus.some((s) => stockOf(s.code) > 0);
  const wholeItemSoldOut = !itemHasAny;
  const unitCents = selectedSku.priceCents;

  const piecesAfter = totalPieces(state.cart) + qty;
  const tierAfter = tierForPieces(piecesAfter, rules);
  const nextAfter = nextTierForPieces(piecesAfter, rules);
  const discountHint = nextAfter
    ? '加入后整袋 ' + piecesAfter + ' 件，再选 ' + nextAfter.needPieces + ' 件可享「' + nextAfter.label + '」'
    : tierAfter.percentOff > 0
      ? '加入后整袋 ' + piecesAfter + ' 件，可享「' + tierAfter.label + '」'
      : '加入后整袋 ' + piecesAfter + ' 件，满 3 件可享 9 折';

  function chooseGlaze(code: string) {
    if (glazeStock(code) <= 0) return;
    const keepSpecHasStock = specStock(code, specCode) > 0;
    const nextSpec = keepSpecHasStock ? specCode : (item.specs.find((sp) => specStock(code, sp.code) > 0)?.code ?? specCode);
    setGlazeCode(code);
    setSpecCode(nextSpec);
    setQty(1);
    setFeedback(null);
  }
  function chooseSpec(code: string) {
    if (specStock(glazeCode, code) <= 0) return;
    setSpecCode(code);
    setQty(1);
    setFeedback(null);
  }
  function changeQty(next: number) {
    if (stock <= 0) return;
    setQty(Math.min(Math.max(1, next), stock));
  }
  function handleAdd() {
    if (stock <= 0) return;
    const res = store.addToCart(selectedSku.code, qty);
    setFeedback({ tone: res.ok ? 'ok' : 'error', message: res.ok ? res.message + '。' : res.message });
  }

  const soldOutReason = wholeItemSoldOut
    ? item.name + '各釉色、各规格本期库存均为 0，整器已售罄，等待下一窑开窑后补货。'
    : '「' + selectedGlaze.name + '釉 · ' + selectedSpec.short + '」本期已售罄，请换一个规格或釉色。';

  const related = (() => {
    const same = catalog.items.filter((i) => i.code !== item.code && i.category === item.category);
    const others = catalog.items.filter((i) => i.code !== item.code && i.category !== item.category);
    return [...same, ...others].slice(0, 3);
  })();

  return (
    <div className="product-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="面包屑导航">
          <Link to="/">器物目录</Link>
          <span aria-hidden="true">/</span>
          <Link to={'/?form=' + item.category}>{category?.name ?? '器物'}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{item.name}</span>
        </nav>

        <div className="product-grid">
          <section className="product-gallery" aria-label="器物视觉">
            <div className="gallery-stage" style={{ background: 'linear-gradient(155deg, ' + selectedGlaze.hex + '2e 0%, ' + selectedGlaze.hex + '12 46%, #EBE3D4 100%)' }}>
              <span className="gallery-ring" aria-hidden="true" style={{ borderColor: selectedGlaze.hex + '66' }} />
              <span className="gallery-code">{item.code} · {category?.name}</span>
              {item.isNew && <span className="badge badge-new gallery-badge">冬窑新作</span>}
              <VesselArt itemCode={item.code} glaze={selectedGlaze} className="gallery-vessel" label={item.name + ' · ' + selectedGlaze.name + '釉原创器物插画'} />
              <span className="gallery-caption">{selectedGlaze.name}釉 · {selectedGlaze.craft}<span>{selectedSpec.short}</span></span>
              <span className="gallery-mark" aria-hidden="true">苔火</span>
            </div>
            <div className="gallery-variants" role="group" aria-label="四色釉实物插画预览，点击切换釉色">
              {catalog.glazeOrder.map((code) => {
                const g = catalog.glazes.find((x) => x.code === code)!;
                const soldOutGlaze = glazeStock(code) <= 0;
                const active = code === glazeCode;
                return (
                  <button
                    key={code}
                    type="button"
                    className={'variant-tile' + (active ? ' is-active' : '') + (soldOutGlaze ? ' is-soldout' : '')}
                    onClick={() => chooseGlaze(code)}
                    aria-pressed={active}
                    aria-label={g.name + '釉' + (soldOutGlaze ? '，本期售罄' : '，点击切换')}
                    data-testid={'variant-' + code}
                  >
                    <span className="variant-art"><VesselArt itemCode={item.code} glaze={g} /></span>
                    <span className="variant-name">{g.name}釉</span>
                    {soldOutGlaze && <span className="variant-sold">售罄</span>}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="product-info" aria-labelledby="product-title">
            <p className="eyebrow"><span className="eyebrow-rule" aria-hidden="true" />{category?.name} · {item.code} · {selectedGlaze.craft}</p>
            <h1 id="product-title" className="product-title">{item.name}</h1>
            <p className="product-tagline">{item.tagline}</p>
            <div className="product-price-row">
              <p className="product-price" data-testid="product-price">{formatYuan(unitCents)}<span className="price-unit"> / {selectedGlaze.name}釉 · {selectedSpec.short}</span></p>
              <span className="price-tag">手工定价</span>
            </div>
            <p className="product-desc">{item.description}</p>
            <p className="product-story">{item.story}</p>

            <div className="purchase-panel">
              <div className="option-block">
                <div className="option-head">
                  <span className="option-label" id="glaze-group-label">釉色</span>
                  <span className="option-current">{selectedGlaze.name}釉 · {selectedGlaze.craft}</span>
                </div>
                <div className="glaze-options" role="radiogroup" aria-labelledby="glaze-group-label">
                  {catalog.glazeOrder.map((code) => {
                    const g = catalog.glazes.find((x) => x.code === code)!;
                    const total = glazeStock(code);
                    const disabled = total <= 0;
                    const checked = code === glazeCode;
                    return (
                      <button
                        key={code}
                        type="button"
                        role="radio"
                        aria-checked={checked}
                        aria-label={g.name + '釉，' + g.craft + (disabled ? '，本期售罄' : '，在库 ' + total + ' 件')}
                        disabled={disabled}
                        className={'glaze-option' + (checked ? ' is-selected' : '')}
                        onClick={() => chooseGlaze(code)}
                        data-testid={'glaze-' + code}
                      >
                        <span className="glaze-swatch" style={{ background: 'linear-gradient(135deg, ' + g.hex + ' 0%, ' + g.deep + ' 100%)' }} aria-hidden="true" />
                        <span className="glaze-option-text">
                          <span className="glaze-option-name">{g.name}釉</span>
                          <span className="glaze-option-sub">{disabled ? '本期售罄' : g.craft}</span>
                        </span>
                        {checked && <CheckIcon size={15} className="option-check" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="option-block">
                <div className="option-head">
                  <span className="option-label" id="spec-group-label">规格</span>
                  <span className={'option-current' + (stock <= 0 ? ' is-sold' : stock <= 2 ? ' is-low' : '')}>
                    {stock <= 0 ? '此组合已售罄' : stock <= 2 ? '仅余 ' + stock + ' 件' : '在库 ' + stock + ' 件'}
                  </span>
                </div>
                <div className="spec-options" role="radiogroup" aria-labelledby="spec-group-label">
                  {item.specs.map((spec) => {
                    const s = skus.find((x) => x.glazeCode === glazeCode && x.specCode === spec.code);
                    const sstock = s ? stockOf(s.code) : 0;
                    const disabled = sstock <= 0;
                    const checked = spec.code === specCode;
                    return (
                      <button
                        key={spec.code}
                        type="button"
                        role="radio"
                        aria-checked={checked}
                        disabled={disabled}
                        aria-label={spec.short + '，' + formatYuan(spec.priceCents) + (disabled ? '，此规格售罄' : '，库存 ' + sstock + ' 件')}
                        className={'spec-option' + (checked ? ' is-selected' : '')}
                        onClick={() => chooseSpec(spec.code)}
                        data-testid={'spec-' + spec.code}
                      >
                        <span className="spec-option-main">
                          <span className="spec-option-name">{spec.short}</span>
                          <span className="spec-option-price">{formatYuan(spec.priceCents)}</span>
                        </span>
                        <span className={'spec-option-state' + (disabled ? ' is-sold' : '')}>{disabled ? '此规格售罄' : '库存 ' + sstock + ' 件'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="qty-row">
                <span className="option-label" id="qty-group-label">数量</span>
                <div className="qty-stepper" role="group" aria-labelledby="qty-group-label">
                  <button type="button" onClick={() => changeQty(qty - 1)} disabled={qty <= 1 || stock <= 0} aria-label="减少数量"><MinusIcon size={16} /></button>
                  <output aria-live="polite" data-testid="qty-value" aria-label={'已选数量 ' + qty}>{qty}</output>
                  <button type="button" onClick={() => changeQty(qty + 1)} disabled={qty >= stock || stock <= 0} aria-label="增加数量" data-testid="qty-plus"><PlusIcon size={16} /></button>
                </div>
                <span className="qty-note">
                  {stock <= 0 ? '等待下一窑补货' : stock <= 2 ? '窑里只剩 ' + stock + ' 件，欲留从速' : '每窑手作，数量有限'}
                </span>
              </div>

              <div className="add-row">
                <button type="button" className="btn btn-primary btn-add" onClick={handleAdd} disabled={stock <= 0} data-testid="add-to-cart">
                  {stock <= 0 ? '此组合已售罄' : '加入购物袋'}
                  {stock > 0 && <span className="btn-add-price">{formatYuan(unitCents * qty)}</span>}
                </button>
                <Link to="/cart" className="btn btn-ghost btn-bag">去购物袋</Link>
              </div>

              {stock <= 0 && (
                <p className="soldout-reason" role="status" data-testid="soldout-reason">
                  <LeafIcon size={16} />{soldOutReason}
                </p>
              )}
              <div className="add-feedback" aria-live="polite" data-testid="add-feedback">
                {feedback && (
                  <p className={'feedback ' + feedback.tone} role="status">
                    {feedback.tone === 'ok' ? <CheckIcon size={16} /> : <span className="feedback-mark" aria-hidden="true">!</span>}
                    <span>{feedback.message}</span>
                    {feedback.tone === 'ok' && <Link to="/cart" className="feedback-link">去购物袋结算 →</Link>}
                  </p>
                )}
              </div>
              <p className="tier-hint" data-testid="tier-hint">{discountHint}</p>
            </div>

            <dl className="product-facts">
              <div><dt>胎土与烧成</dt><dd>{item.material}</dd></div>
              <div><dt>当前规格尺寸</dt><dd>{selectedSpec.size}</dd></div>
              <div><dt>养护</dt><dd>{item.care}</dd></div>
            </dl>
            <ul className="purchase-notes">
              <li><LeafIcon size={17} /><span>手作器物，釉色深浅与尺寸略有差异，属于正常窑变。</span></li>
              <li><TruckIcon size={17} /><span>折后商品满 ¥399 快递免运，未满运费 ¥12；窑口自提免运。</span></li>
            </ul>
          </section>
        </div>

        <section className="related" aria-labelledby="related-title">
          <header className="section-head">
            <div>
              <p className="eyebrow"><span className="eyebrow-rule" aria-hidden="true" />同窑相伴 · ALSO FROM THE KILN</p>
              <h2 id="related-title" className="section-title">或许也想带上一件</h2>
            </div>
          </header>
          <ul className="card-grid card-grid-three">
            {related.map((rel) => (
              <li key={rel.code}><ProductCard item={rel} catalog={catalog} inventory={state.inventory} /></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

