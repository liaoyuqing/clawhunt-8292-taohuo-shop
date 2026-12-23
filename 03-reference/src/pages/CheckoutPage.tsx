import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useShop } from '../state/shop';
import { enrichCart, totalPieces } from '../lib/cart';
import { computePricing } from '../lib/pricing';
import {
  emptyCheckoutForm, fieldLabel, hasErrors, validateCheckout,
  type CheckoutField, type CheckoutForm, type FieldErrors,
} from '../lib/checkout';
import { makeRequestKey } from '../lib/ids';
import { formatYuan } from '../lib/format';
import type { DeliveryMethod, StockConflict } from '../lib/types';
import { VesselArt } from '../components/VesselArt';
import { EmptyBagArt, KilnIcon, LeafIcon, TruckIcon, ArrowRightIcon, ArrowLeftIcon } from '../components/Icons';

const FIELD_ORDER: CheckoutField[] = ['recipient', 'phone', 'address', 'pickupPointId'];
const CONFLICT_REASON: Record<StockConflict['reason'], string> = {
  'sold-out': '已售罄',
  'exceeds-stock': '库存不足',
  'unknown-sku': '该组合已下架',
};

export function CheckoutPage() {
  const { store, state } = useShop();
  const catalog = store.catalog;
  const navigate = useNavigate();
  const lines = enrichCart(catalog, state.cart, state.inventory);
  const pieces = totalPieces(state.cart);
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotalCents, 0);
  const method = state.delivery.method;
  const pricing = computePricing(subtotal, pieces, method, catalog.rules);
  const expressFee = catalog.rules.expressFeeCents;

  const [form, setForm] = useState<CheckoutForm>(() =>
    emptyCheckoutForm(state.delivery.pickupPointId || catalog.pickupPoints[0]?.id || ''),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [conflicts, setConflicts] = useState<StockConflict[]>([]);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // 一次结算只生成一个幂等键：双击、回车连发、重试都复用同一个键。
  const [requestKey] = useState(() => makeRequestKey());
  const lockRef = useRef(false);
  const conflictRef = useRef<HTMLDivElement>(null);

  function focusField(field: CheckoutField, currentForm: CheckoutForm) {
    window.requestAnimationFrame(() => {
      const id = field === 'pickupPointId'
        ? 'pickup-option-' + (currentForm.pickupPointId || catalog.pickupPoints[0]?.id || '')
        : 'field-' + field;
      const el = document.getElementById(id);
      el?.focus();
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  }

  function updateField(field: CheckoutField, value: string) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      return next;
    });
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function handleBlur(field: CheckoutField) {
    // 失焦时只提示当前这一项，避免刚进页面就满屏报错。
    const all = validateCheckout(method, form, catalog);
    setErrors((prev) => {
      const next = { ...prev };
      if (all[field]) next[field] = all[field];
      else delete next[field];
      return next;
    });
  }

  function chooseMethod(next: DeliveryMethod) {
    if (next === method) return;
    store.setDeliveryMethod(next);
    setErrors({});
    if (conflicts.length === 0) setSubmitMessage(null);
    if (next === 'pickup') {
      const valid = catalog.pickupPoints.some((p) => p.id === form.pickupPointId);
      if (!valid) setForm((prev) => ({ ...prev, pickupPointId: catalog.pickupPoints[0]?.id ?? '' }));
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lockRef.current) return;
    const currentErrors = validateCheckout(method, form, catalog);
    const errorFields = FIELD_ORDER.filter((f) => currentErrors[f]);
    if (errorFields.length > 0) {
      setErrors(currentErrors);
      setSubmitMessage('还有 ' + errorFields.length + ' 项信息需要补充或更正，请查看标红的输入项。');
      focusField(errorFields[0], form);
      return;
    }
    if (lines.length === 0) {
      setSubmitMessage('购物袋里没有可结算的器物。');
      return;
    }
    lockRef.current = true;
    setSubmitting(true);
    setErrors({});
    setConflicts([]);
    setSubmitMessage(null);
    const snapshot = lines.map((l) => ({ sku: l.sku, qty: l.qty }));
    const result = store.placeOrder({ requestKey, lines: snapshot, form, method });
    if (result.status === 'ok' || result.status === 'duplicate') {
      // 成功后以 replace 方式进入确认页：浏览器回退不会回到已提交的结算表单。
      navigate('/order/' + result.order.id, { replace: true });
      return;
    }
    lockRef.current = false;
    setSubmitting(false);
    if (result.status === 'conflict') {
      setConflicts(result.conflicts);
      setSubmitMessage('库存刚刚发生变化，订单未成立，也没有扣减任何库存。请核对下方差异后再提交。');
      window.requestAnimationFrame(() => conflictRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
    } else if (result.status === 'invalid') {
      setErrors(result.errors);
      setSubmitMessage('请先修正配送信息后再提交。');
      const first = FIELD_ORDER.find((f) => result.errors[f]);
      if (first) focusField(first, form);
    } else if (result.status === 'empty') {
      setSubmitMessage('购物袋里没有可结算的器物，订单未成立。');
    }
  }

  function handleAdjustCart() {
    // 仅根据冲突面板里列出的最新可售量调整购物袋；未涉及的行保持不动。
    for (const c of conflicts) {
      const known = catalog.items.some((i) => i.skus.some((s) => s.code === c.sku));
      if (!known) store.removeLine(c.sku);
      else store.setQty(c.sku, Math.max(0, c.available));
    }
    setConflicts([]);
    setSubmitMessage('已按最新库存调整购物袋，请核对新的数量与金额后再提交。');
    lockRef.current = false;
    setSubmitting(false);
  }

  if (lines.length === 0) {
    return (
      <div className="checkout-page">
        <div className="container">
          <header className="page-head">
            <p className="eyebrow"><span className="eyebrow-rule" aria-hidden="true" />结算 · CHECKOUT</p>
            <h1 className="page-title">确认订单</h1>
          </header>
          <div className="empty-state" data-testid="checkout-empty" role="status">
            <EmptyBagArt className="empty-bag-art" />
            <h2>购物袋是空的，暂时无法结算</h2>
            <p>先挑一件顺手的器物放进购物袋，再回来填写配送信息。若您刚刚完成下单，订单已保存在确认页。</p>
            <Link to="/#catalog" className="btn btn-primary">去器物目录挑选<ArrowRightIcon size={17} /></Link>
          </div>
        </div>
      </div>
    );
  }

  const isPickup = method === 'pickup';
  const inputClass = (f: CheckoutField) => 'text-input' + (errors[f] ? ' has-error' : '');
  const deliverySummary = isPickup
    ? catalog.pickupPoints.find((p) => p.id === form.pickupPointId)?.name ?? '窑口自提'
    : '快递配送 · ' + (pricing.shippingCents === 0 ? '已免运' : '运费 ' + formatYuan(pricing.shippingCents));
  const chargeField = (f: CheckoutField) => errors[f]
    ? <p className="field-error" id={'err-' + f} role="alert">{errors[f]}</p>
    : null;

  return (
    <div className="checkout-page">
      <div className="container">
        <header className="page-head page-head-row">
          <div>
            <p className="eyebrow"><span className="eyebrow-rule" aria-hidden="true" />结算 · CHECKOUT</p>
            <h1 className="page-title">确认订单</h1>
            <p className="page-lead">最后一步：核对器物并填写{isPickup ? '取货' : '收货'}信息。提交时我们会逐件复核最新库存。</p>
          </div>
          <ol className="checkout-steps" aria-label="结算进度">
            <li className="is-done"><span>01</span>购物袋</li>
            <li className="is-current" aria-current="step"><span>02</span>确认订单</li>
            <li><span>03</span>完成</li>
          </ol>
        </header>

        <form className="checkout-layout" noValidate onSubmit={handleSubmit} aria-label="结算表单" data-testid="checkout-form">
          <div className="checkout-main">
            {submitMessage && (
              <div className={'form-alert' + (conflicts.length > 0 ? ' is-error' : '')} role="alert" data-testid="form-alert">
                <span className="form-alert-mark" aria-hidden="true">!</span>
                <p>{submitMessage}</p>
              </div>
            )}
            {conflicts.length > 0 && (
              <div className="conflict-panel" role="alert" data-testid="stock-conflict" ref={conflictRef}>
                <h2>库存复核未通过，本单未成立</h2>
                <p>以下器物的可售数量刚刚发生变化。订单没有生成，库存没有扣减，购物袋也保持提交前的原样。</p>
                <ul className="conflict-list">
                  {conflicts.map((c) => (
                    <li key={c.sku} data-testid="conflict-line">
                      <span className="conflict-name"><strong>{c.itemName}</strong> · {c.glazeName}釉 · {c.specShort}</span>
                      <span className="conflict-count">需要 <b>{c.requested}</b> 件，当前仅余 <b>{c.available}</b> 件 <em>{CONFLICT_REASON[c.reason]}</em></span>
                    </li>
                  ))}
                </ul>
                <div className="conflict-actions">
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleAdjustCart} data-testid="adjust-cart">按最新库存调整购物袋</button>
                  <Link to="/cart" className="btn btn-ghost btn-sm">返回购物袋修改</Link>
                </div>
              </div>
            )}

            <section className="form-section" aria-labelledby="method-title">
              <div className="form-section-head">
                <span className="step-index" aria-hidden="true">01</span>
                <div>
                  <h2 id="method-title">配送方式</h2>
                  <p>折后商品额满 ¥399 快递免运；窑口自提免运费。</p>
                </div>
              </div>
              <div className="method-options" role="radiogroup" aria-label="配送方式">
                <button
                  type="button" role="radio" aria-checked={!isPickup} className={'method-option' + (!isPickup ? ' is-selected' : '')}
                  onClick={() => chooseMethod('express')} data-testid="checkout-method-express"
                >
                  <span className="method-icon" aria-hidden="true"><TruckIcon size={23} /></span>
                  <span className="method-body">
                    <span className="method-name">快递配送</span>
                    <span className="method-desc">送到家门口 · 运费 {formatYuan(expressFee)}，折后商品额满 ¥399 免运</span>
                  </span>
                  <span className="radio-dot" aria-hidden="true" />
                </button>
                <button
                  type="button" role="radio" aria-checked={isPickup} className={'method-option' + (isPickup ? ' is-selected' : '')}
                  onClick={() => chooseMethod('pickup')} data-testid="checkout-method-pickup"
                >
                  <span className="method-icon" aria-hidden="true"><KilnIcon size={23} /></span>
                  <span className="method-body">
                    <span className="method-name">窑口自提</span>
                    <span className="method-desc">免运费 · 按窑口营业时间到窑，报订单号取货</span>
                  </span>
                  <span className="radio-dot" aria-hidden="true" />
                </button>
              </div>
            </section>

            <section className="form-section" aria-labelledby="contact-title">
              <div className="form-section-head">
                <span className="step-index" aria-hidden="true">02</span>
                <div>
                  <h2 id="contact-title">{isPickup ? '取货信息' : '收货信息'}</h2>
                  <p>{isPickup ? '到窑取货时，请报订单号与取货人姓名。两处窑口均不设现场零售。' : '请填写真实可联系的信息。本演示不会产生真实配送，信息只保存在当前浏览器。'}</p>
                </div>
              </div>

              <div className="field-grid">
                <div className="field">
                  <label htmlFor="field-recipient">{fieldLabel('recipient', method)}<span className="req">必填</span></label>
                  <input
                    id="field-recipient" name="recipient" type="text" className={inputClass('recipient')} value={form.recipient}
                    onChange={(e) => updateField('recipient', e.target.value)} onBlur={() => handleBlur('recipient')}
                    maxLength={30} autoComplete="name" placeholder={isPickup ? '请填写取货人姓名' : '请填写收件人姓名'}
                    aria-invalid={Boolean(errors.recipient)} aria-describedby={errors.recipient ? 'err-recipient' : undefined} required
                  />
                  {chargeField('recipient')}
                </div>
                <div className="field">
                  <label htmlFor="field-phone">手机号<span className="req">必填</span></label>
                  <input
                    id="field-phone" name="phone" type="tel" inputMode="numeric" className={inputClass('phone')} value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)} onBlur={() => handleBlur('phone')}
                    maxLength={11} autoComplete="tel" placeholder="11 位大陆手机号，如 13800001234"
                    aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'err-phone' : 'phone-hint'} required
                  />
                  {errors.phone ? chargeField('phone') : <p className="field-hint" id="phone-hint">仅支持 11 位大陆手机号，用于取货或配送联系。</p>}
                </div>
              </div>

              {isPickup ? (
                <div className="field">
                  <span className="field-label" id="pickup-label">{fieldLabel('pickupPointId', method)}<span className="req">必填</span></span>
                  <div className="pickup-options" role="radiogroup" aria-labelledby="pickup-label" aria-invalid={Boolean(errors.pickupPointId)} aria-describedby={errors.pickupPointId ? 'err-pickupPointId' : undefined}>
                    {catalog.pickupPoints.map((p) => {
                      const checked = form.pickupPointId === p.id;
                      return (
                        <button
                          key={p.id} id={'pickup-option-' + p.id} type="button" role="radio" aria-checked={checked}
                          className={'pickup-option' + (checked ? ' is-selected' : '')} data-testid={'pickup-' + p.id}
                          onClick={() => { updateField('pickupPointId', p.id); store.setPickupPoint(p.id); }}
                        >
                          <span className="radio-dot" aria-hidden="true" />
                          <span className="pickup-body">
                            <span className="pickup-name">{p.name}</span>
                            <span className="pickup-addr">{p.address}</span>
                            <span className="pickup-hours">营业时间 · {p.hours}</span>
                            <span className="pickup-note">{p.note}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {chargeField('pickupPointId')}
                </div>
              ) : (
                <div className="field">
                  <label htmlFor="field-address">{fieldLabel('address', method)}<span className="req">必填</span></label>
                  <textarea
                    id="field-address" name="address" rows={3} className={inputClass('address') + ' text-area'} value={form.address}
                    onChange={(e) => updateField('address', e.target.value)} onBlur={() => handleBlur('address')}
                    maxLength={120} autoComplete="street-address" placeholder="请填写省市区、街道与门牌号，例如：浙江省杭州市青岚镇龙窑路八号"
                    aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? 'err-address' : undefined} required
                  />
                  {chargeField('address')}
                </div>
              )}
            </section>

            <div className="checkout-back-row">
              <Link to="/cart" className="back-link"><ArrowLeftIcon size={15} />返回购物袋修改</Link>
              <span className="checkout-safe"><LeafIcon size={15} />本页不收集任何支付信息，不会产生真实扣款。</span>
            </div>
          </div>

          <aside className="checkout-aside" aria-labelledby="checkout-summary-title">
            <div className="summary-card">
              <div className="summary-head-row">
                <h2 id="checkout-summary-title" className="summary-title">订单摘要</h2>
                <Link to="/cart" className="summary-edit">修改购物袋</Link>
              </div>
              <ul className="summary-lines" aria-label="订单内器物">
                {lines.map((line) => {
                  const g = catalog.glazes.find((x) => x.code === line.glazeCode)!;
                  return (
                    <li key={line.sku} className="summary-line" data-testid="summary-line">
                      <span className="summary-line-art" style={{ background: 'linear-gradient(140deg, ' + line.glazeHex + '30 0%, #EFE8DA 100%)' }} aria-hidden="true">
                        <VesselArt itemCode={line.itemCode} glaze={g} />
                      </span>
                      <span className="summary-line-info">
                        <span className="summary-line-name">{line.itemName}</span>
                        <span className="summary-line-meta">{line.glazeName}釉 · {line.specShort} × {line.qty}</span>
                      </span>
                      <span className="summary-line-total">{formatYuan(line.lineTotalCents)}</span>
                    </li>
                  );
                })}
              </ul>
              <dl className="summary-rows">
                <div><dt>商品金额（{pieces} 件）</dt><dd data-testid="checkout-subtotal">{formatYuan(pricing.subtotalCents)}</dd></div>
                {pricing.discountCents > 0 && (
                  <div className="summary-discount"><dt>件数优惠 · {pricing.tierLabel}</dt><dd data-testid="checkout-discount">−{formatYuan(pricing.discountCents)}</dd></div>
                )}
              </dl>
              <div className="summary-delivery">
                <p className="summary-label">配送方式</p>
                <p className="checkout-delivery-name">{deliverySummary}</p>
                <p className="delivery-hint">
                  {isPickup
                    ? deliverySummary + ' · 到窑请报订单号取货'
                    : pricing.freeShippingGapCents > 0
                      ? '折后商品额再购 ' + formatYuan(pricing.freeShippingGapCents) + ' 可免快递费'
                      : '折后商品额已满 ¥399，本单快递免运'}
                </p>
              </div>
              <dl className="summary-rows summary-rows-soft">
                <div><dt>折后商品额</dt><dd data-testid="checkout-discounted">{formatYuan(pricing.discountedMerchandiseCents)}</dd></div>
                <div><dt>{pricing.shippingLabel}</dt><dd data-testid="checkout-shipping">{formatYuan(pricing.shippingCents)}</dd></div>
              </dl>
              <div className="summary-total">
                <span>应付合计</span>
                <strong data-testid="checkout-total">{formatYuan(pricing.totalCents)}</strong>
              </div>
              <button type="submit" className="btn btn-primary btn-block btn-submit" disabled={submitting} data-testid="submit-order" aria-busy={submitting}>
                {submitting ? '正在核对库存并落单…' : '提交订单'}
                {!submitting && <span className="btn-add-price">{formatYuan(pricing.totalCents)}</span>}
              </button>
              <p className="summary-secure"><LeafIcon size={15} />提交时逐件复核库存；任一件不足，整单不成立、不扣库存。同一订单只会成立一次。</p>
              <p className="summary-footnote">点击提交即按上方数量生成订单，并保存至当前浏览器。</p>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}

