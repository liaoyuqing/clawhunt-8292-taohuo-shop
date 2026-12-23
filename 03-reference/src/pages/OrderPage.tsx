import { Link, useParams } from 'react-router-dom';
import { useShop } from '../state/shop';
import { formatDateTime, formatYuan } from '../lib/format';
import { VesselArt } from '../components/VesselArt';
import { ArrowLeftIcon, CheckIcon, KilnIcon, LeafIcon, TruckIcon } from '../components/Icons';

function maskPhone(phone: string): string {
  if (phone.length < 7) return phone;
  return phone.slice(0, 3) + '****' + phone.slice(-4);
}

export function OrderPage() {
  const { id } = useParams();
  const { store } = useShop();
  const catalog = store.catalog;
  const order = id ? store.getOrder(id) : null;

  if (!order) {
    return (
      <div className="order-page">
        <div className="container">
          <div className="not-found-card" data-testid="order-missing">
            <span className="not-found-code" aria-hidden="true">订单</span>
            <h1>未找到这笔订单</h1>
            <p>订单可能不在当前浏览器保存，或订单号有误。订单只保存在下单的这台设备上，不会同步到其它设备。</p>
            <Link to="/" className="btn btn-primary"><ArrowLeftIcon size={16} />回到器物目录</Link>
          </div>
        </div>
      </div>
    );
  }

  const { pricing, delivery, lines } = order;
  const pickupNote = delivery.pickupPointId
    ? catalog.pickupPoints.find((p) => p.id === delivery.pickupPointId)?.note
    : null;
  const glazeOf = (code: string) => catalog.glazes.find((g) => g.code === code);

  return (
    <div className="order-page">
      <div className="container">
        <header className="order-hero">
          <div className="order-mark" aria-hidden="true"><CheckIcon size={30} /></div>
          <p className="eyebrow"><span className="eyebrow-rule" aria-hidden="true" />订单确认 · ORDER CONFIRMED</p>
          <h1 className="order-title">窑火已记下，<br />您的器物已为您留好。</h1>
          <p className="order-lead">
            <span>订单号</span> <strong data-testid="order-id">{order.id}</strong>
            <span className="order-lead-sep" aria-hidden="true">·</span>
            <span>下单时间</span> {formatDateTime(order.createdAt)}
          </p>
          <p className="order-note">订单已确认。我们已按订单逐件扣减本地库存，并清空了购物袋。刷新本页，订单仍会保留。</p>
        </header>

        <div className="order-grid">
          <section className="order-card order-lines-card" aria-labelledby="order-lines-title">
            <div className="order-card-head">
              <h2 id="order-lines-title">器物清单</h2>
              <span className="order-status">已确认 · 已扣减库存</span>
            </div>
            <ul className="order-lines">
              {lines.map((line) => {
                const g = glazeOf(line.glazeCode);
                return (
                  <li key={line.sku} className="order-line" data-testid="order-line" data-sku={line.sku}>
                    <Link to={'/product/' + line.itemSlug} className="order-line-art" aria-label={'查看 ' + line.itemName} style={{ background: 'linear-gradient(140deg, ' + (g?.hex ?? '#EBE4D5') + '30 0%, #EFE8DA 100%)' }}>
                      {g && <VesselArt itemCode={line.itemCode} glaze={g} label={line.itemName + ' 插画'} />}
                    </Link>
                    <div className="order-line-info">
                      <Link to={'/product/' + line.itemSlug} className="order-line-name">{line.itemName}</Link>
                      <p className="order-line-meta">{line.glazeName}釉 · {line.specName}</p>
                      <p className="order-line-sku">{line.sku} · {formatYuan(line.unitPriceCents)} × {line.qty}</p>
                    </div>
                    <p className="order-line-total">{formatYuan(line.lineTotalCents)}</p>
                  </li>
                );
              })}
            </ul>
            <div className="order-card-foot">
              <span>共 {pricing.pieces} 件器物</span>
              <span>器物编号与下单时一致</span>
            </div>
          </section>

          <aside className="order-aside">
            <section className="order-card" aria-labelledby="order-price-title">
              <div className="order-card-head">
                <h2 id="order-price-title">金额明细</h2>
              </div>
              <dl className="summary-rows">
                <div><dt>商品金额（{pricing.pieces} 件）</dt><dd>{formatYuan(pricing.subtotalCents)}</dd></div>
                {pricing.discountCents > 0 && (
                  <div className="summary-discount"><dt>件数优惠 · {pricing.tierLabel}</dt><dd data-testid="order-discount">−{formatYuan(pricing.discountCents)}</dd></div>
                )}
              </dl>
              <dl className="summary-rows summary-rows-soft">
                <div><dt>折后商品额</dt><dd data-testid="order-discounted">{formatYuan(pricing.discountedMerchandiseCents)}</dd></div>
                <div><dt>{pricing.shippingLabel}</dt><dd data-testid="order-shipping">{formatYuan(pricing.shippingCents)}</dd></div>
              </dl>
              <div className="summary-total">
                <span>实付合计</span>
                <strong data-testid="order-total">{formatYuan(pricing.totalCents)}</strong>
              </div>
              <p className="summary-footnote">已按「{pricing.tierLabel}」核算；折扣按分四舍五入，运费以折后商品额计算。</p>
            </section>

            <section className="order-card order-delivery" aria-labelledby="order-delivery-title">
              <div className="order-card-head">
                <h2 id="order-delivery-title">{delivery.method === 'pickup' ? '自提信息' : '配送信息'}</h2>
                <span className="delivery-chip">
                  {delivery.method === 'pickup' ? <KilnIcon size={15} /> : <TruckIcon size={15} />}
                  {delivery.method === 'pickup' ? '窑口自提 · 免运费' : '快递配送'}
                </span>
              </div>
              {delivery.method === 'pickup' ? (
                <dl className="delivery-list">
                  <div><dt>取货窑口</dt><dd data-testid="order-pickup-name">{delivery.pickupPointName}</dd></div>
                  <div><dt>窑口地址</dt><dd>{delivery.pickupPointAddress}</dd></div>
                  <div><dt>营业时间</dt><dd>{delivery.pickupPointHours}</dd></div>
                  <div><dt>取货人</dt><dd>{delivery.recipient}</dd></div>
                  <div><dt>手机号</dt><dd>{maskPhone(delivery.phone)}</dd></div>
                </dl>
              ) : (
                <dl className="delivery-list">
                  <div><dt>收件人</dt><dd>{delivery.recipient}</dd></div>
                  <div><dt>手机号</dt><dd>{maskPhone(delivery.phone)}</dd></div>
                  <div><dt>收货地址</dt><dd>{delivery.address}</dd></div>
                </dl>
              )}
              {delivery.method === 'pickup' ? (
                <p className="order-pickup-tip"><LeafIcon size={16} />到窑取货请报订单号 <strong>{order.id}</strong>。{pickupNote ?? '请按窑口营业时间取货。'}</p>
              ) : (
                <p className="order-pickup-tip"><LeafIcon size={16} />本页为虚构品牌演示，不含真实物流；订单信息和配送信息只保存在当前浏览器。</p>
              )}
            </section>
          </aside>
        </div>

        <div className="order-actions">
          <Link to="/#catalog" className="btn btn-primary">继续逛逛本期器物</Link>
          <Link to="/" className="btn btn-ghost">回到首页</Link>
        </div>
        <p className="order-local-note">
          <LeafIcon size={16} />
          <span>订单与库存已一次性写入当前浏览器（localStorage）。刷新本页订单不会丢失；更换设备或清除浏览器数据后，本地订单将不再显示。本站不收集支付信息，也不会产生真实扣款。</span>
        </p>
      </div>
    </div>
  );
}

