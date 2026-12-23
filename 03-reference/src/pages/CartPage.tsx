import { Link } from 'react-router-dom';
import { useShop } from '../state/shop';
import { enrichCart, totalPieces } from '../lib/cart';
import { computePricing } from '../lib/pricing';
import { formatYuan } from '../lib/format';
import { VesselArt } from '../components/VesselArt';
import { ProductCard } from '../components/ProductCard';
import { EmptyBagArt, LeafIcon, KilnIcon, MinusIcon, PlusIcon, TrashIcon, TruckIcon, ArrowRightIcon } from '../components/Icons';

export function CartPage() {
  const { store, state } = useShop();
  const catalog = store.catalog;
  const lines = enrichCart(catalog, state.cart, state.inventory);
  const pieces = totalPieces(state.cart);
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotalCents, 0);
  const method = state.delivery.method;
  const pricing = computePricing(subtotal, pieces, method, catalog.rules);
  const glazeByCode = (code: string) => catalog.glazes.find((g) => g.code === code)!;
  const hasStockProblem = lines.some((l) => l.qty > l.stock);
  const picks = [...catalog.items].sort((a, b) => a.editorialRank - b.editorialRank).slice(0, 3);

  if (lines.length === 0) {
    return (
      <div className="cart-page">
        <div className="container">
          <header className="page-head">
            <p className="eyebrow"><span className="eyebrow-rule" aria-hidden="true" />购物袋 · YOUR BAG</p>
            <h1 className="page-title">购物袋</h1>
          </header>
          <div className="empty-state empty-cart" role="status" data-testid="cart-empty">
            <EmptyBagArt className="empty-bag-art" />
            <h2>购物袋还空着，先去挑一件顺手的器物吧</h2>
            <p>手作数量有限。看中的釉色与规格，可以先放进购物袋，慢慢决定。</p>
            <Link to="/#catalog" className="btn btn-primary" data-testid="cart-empty-cta">去器物目录挑选<ArrowRightIcon size={17} /></Link>
          </div>
          <section className="cart-picks" aria-labelledby="picks-title">
            <header className="section-head">
              <div>
                <p className="eyebrow"><span className="eyebrow-rule" aria-hidden="true" />也许您会喜欢 · EDITOR'S PICK</p>
                <h2 id="picks-title" className="section-title">从窑里先带回一件</h2>
              </div>
            </header>
            <ul className="card-grid card-grid-three">
              {picks.map((item) => <li key={item.code}><ProductCard item={item} catalog={catalog} inventory={state.inventory} /></li>)}
            </ul>
          </section>
        </div>
      </div>
    );
  }

  const tierPercent = pricing.percentOff === 0 ? 4 : pricing.percentOff >= 15 ? 100 : 55;

  return (
    <div className="cart-page">
      <div className="container">
        <header className="page-head">
          <p className="eyebrow"><span className="eyebrow-rule" aria-hidden="true" />购物袋 · YOUR BAG</p>
          <h1 className="page-title">购物袋</h1>
          <p className="page-lead">已选 {lines.length} 种器物，共 {pieces} 件。请在这里核对釉色与规格，再去结算。</p>
        </header>

        <div className="cart-layout">
          <section className="cart-main" aria-label="已选器物">
            <ul className="cart-lines">
              {lines.map((line) => {
                const g = glazeByCode(line.glazeCode);
                const productLink = '/product/' + line.itemSlug;
                return (
                  <li key={line.sku} className="cart-line" data-testid="cart-line" data-sku={line.sku}>
                    <Link to={productLink} className="cart-line-art" aria-label={'查看 ' + line.itemName + ' 详情'} style={{ background: 'linear-gradient(140deg, ' + line.glazeHex + '30 0%, ' + line.glazeHex + '12 55%, #EFE8DA 100%)' }}>
                      <VesselArt itemCode={line.itemCode} glaze={g} className="cart-line-vessel" label={line.itemName + ' · ' + line.glazeName + '釉插画'} />
                    </Link>
                    <div className="cart-line-info">
                      <div className="cart-line-head">
                        <Link to={productLink} className="cart-line-name">{line.itemName}</Link>
                        <button type="button" className="remove-btn" onClick={() => store.removeLine(line.sku)} aria-label={'移除 ' + line.itemName + ' ' + line.glazeName + '釉 ' + line.specShort} data-testid="remove-line">
                          <TrashIcon size={15} /><span>移除</span>
                        </button>
                      </div>
                      <p className="cart-line-meta">
                        <span className="glaze-dot" style={{ background: g.hex }} aria-hidden="true" />
                        {line.glazeName}釉 · {g.craft} <span className="meta-sep" aria-hidden="true">/</span> {line.specShort}
                      </p>
                      <p className="cart-line-unit">{formatYuan(line.unitPriceCents)}<span> / 件</span></p>
                      {line.stock <= 0 && <p className="line-warn" role="alert">此组合已售罄，请移除后再结算。</p>}
                      {line.lowStock && <p className="line-warn is-soft">窑里仅余 {line.stock} 件，已为您保留所选数量。</p>}
                      {line.atLimit && <p className="line-warn is-soft" data-testid="limit-note">已达该组合库存上限（{line.stock} 件）。</p>}
                    </div>
                    <div className="cart-line-controls">
                      <div className="qty-stepper qty-stepper-sm" role="group" aria-label={line.itemName + ' 数量'} data-testid="line-qty-group">
                        <button type="button" aria-label="减少数量" onClick={() => store.setQty(line.sku, line.qty - 1)} disabled={line.qty <= 1}><MinusIcon size={15} /></button>
                        <output aria-live="polite" data-testid="line-qty">{line.qty}</output>
                        <button type="button" aria-label="增加数量" onClick={() => store.setQty(line.sku, line.qty + 1)} disabled={line.qty >= line.stock} data-testid="line-plus"><PlusIcon size={15} /></button>
                      </div>
                      <p className="cart-line-total" data-testid="line-total">{formatYuan(line.lineTotalCents)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="cart-actions">
              <Link to="/#catalog" className="back-link">← 继续挑选器物</Link>
              <button type="button" className="link-btn is-danger" onClick={() => store.clearCart()} data-testid="clear-cart">清空购物袋</button>
            </div>
          </section>

          <aside className="cart-aside" aria-labelledby="cart-summary-title">
            <div className="summary-card">
              <h2 id="cart-summary-title" className="summary-title">结算明细</h2>
              <div className="summary-tier">
                <div className="tier-head">
                  <span>整袋 <strong>{pieces}</strong> 件</span>
                  <span className="tier-badge" data-testid="tier-label">{pricing.tierLabel}</span>
                </div>
                <div className="tier-track" role="img" aria-label={'当前件数 ' + pieces + ' 件，3 件享 9 折，5 件享 85 折'}>
                  <span className="tier-fill" style={{ width: tierPercent + '%' }} />
                  <span className="tier-point" style={{ left: '55%' }}><i />3 件</span>
                  <span className="tier-point" style={{ left: '100%' }}><i />5 件</span>
                </div>
                <p className="tier-note" data-testid="tier-note">
                  {pricing.nextTier ? '再选 ' + pricing.nextTier.needPieces + ' 件，整袋可享「' + pricing.nextTier.label + '」' : pricing.percentOff > 0 ? '已享最高档「满 5 件 85 折」' : '满 3 件可享 9 折，满 5 件可享 85 折'}
                </p>
              </div>

              <dl className="summary-rows">
                <div><dt>商品金额（{pieces} 件）</dt><dd data-testid="cart-subtotal">{formatYuan(pricing.subtotalCents)}</dd></div>
                {pricing.discountCents > 0 && (
                  <div className="summary-discount"><dt>件数优惠 · {pricing.tierLabel}</dt><dd data-testid="cart-discount">−{formatYuan(pricing.discountCents)}</dd></div>
                )}
              </dl>

              <div className="summary-delivery">
                <p className="summary-label" id="cart-method-label">配送方式</p>
                <div className="segmented" role="radiogroup" aria-label="配送方式">
                  <button type="button" role="radio" aria-checked={method === 'express'} className={'segment' + (method === 'express' ? ' is-active' : '')} onClick={() => store.setDeliveryMethod('express')} data-testid="method-express">
                    <TruckIcon size={17} />快递配送
                  </button>
                  <button type="button" role="radio" aria-checked={method === 'pickup'} className={'segment' + (method === 'pickup' ? ' is-active' : '')} onClick={() => store.setDeliveryMethod('pickup')} data-testid="method-pickup">
                    <KilnIcon size={17} />窑口自提
                  </button>
                </div>
                <p className="delivery-hint" data-testid="shipping-hint">
                  {method === 'express'
                    ? pricing.freeShippingGapCents > 0
                      ? '折后商品额再购 ' + formatYuan(pricing.freeShippingGapCents) + ' 可免快递费'
                      : '折后商品额已满 ¥399，快递免运'
                    : '窑口自提免运费，取货窑口在结算页确认'}
                </p>
              </div>

              <dl className="summary-rows summary-rows-soft">
                <div><dt>折后商品额</dt><dd data-testid="cart-discounted">{formatYuan(pricing.discountedMerchandiseCents)}</dd></div>
                <div><dt>{pricing.shippingLabel}</dt><dd data-testid="cart-shipping">{formatYuan(pricing.shippingCents)}</dd></div>
              </dl>
              <div className="summary-total">
                <span>应付合计</span>
                <strong data-testid="cart-total">{formatYuan(pricing.totalCents)}</strong>
              </div>
              <p className="summary-footnote">
                {pricing.discountCents > 0 ? '件数折扣已直接计入合计。' : '整袋不足 3 件按原价计；满 3 件可享 9 折。'}
                {' '}折后商品额满 ¥399 后，快递配送免运。
              </p>
              <Link to="/checkout" className={'btn btn-primary btn-block' + (hasStockProblem ? ' is-disabled' : '')} aria-disabled={hasStockProblem} data-testid="go-checkout" onClick={(e) => { if (hasStockProblem) e.preventDefault(); }}>
                去结算<ArrowRightIcon size={17} />
              </Link>
              <p className="summary-secure"><LeafIcon size={15} />结算时会按最新库存逐件复核；若库存不足，整单不成立、不扣库存。</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

