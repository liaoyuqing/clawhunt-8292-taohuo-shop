import type { DeliveryMethod, PricingBreakdown, Rules } from './types';

/** 按分四舍五入（half-up）：只使用整数运算，避免浮点误差。 */
export function roundHalfUpPercent(cents: number, keepPercent: number): number {
  if (!Number.isInteger(cents) || !Number.isInteger(keepPercent)) {
    throw new Error('roundHalfUpPercent 只接受整数分与整数百分比');
  }
  return Math.floor((cents * keepPercent + 50) / 100);
}

export function tierForPieces(pieces: number, rules: Rules) {
  const tiers = [...rules.discountTiers].sort((a, b) => b.minPieces - a.minPieces);
  return tiers.find((t) => pieces >= t.minPieces) ?? tiers[tiers.length - 1];
}

export function nextTierForPieces(pieces: number, rules: Rules) {
  if (pieces <= 0) return null;
  const upcoming = rules.discountTiers
    .filter((t) => t.percentOff > 0 && pieces < t.minPieces)
    .sort((a, b) => a.minPieces - b.minPieces)[0];
  if (!upcoming) return null;
  return { needPieces: upcoming.minPieces - pieces, percentOff: upcoming.percentOff, label: upcoming.label };
}

export function tierLabelFor(percentOff: number, rules: Rules): string {
  const t = rules.discountTiers.find((x) => x.percentOff === percentOff);
  return t ? t.label : '造物折扣';
}

/**
 * 完整的结算金额推导（R3 基线）：
 * 1) 按总件数确定折扣档：<3 原价；3–4 九折；≥5 八五折；
 * 2) 折后商品额 = roundHalfUp(小计 × (100 - 折扣)/100)，折扣额 = 小计 − 折后商品额；
 * 3) 运费只看「折后商品额」：快递满 ¥399 免运，否则 ¥12；窑口自提恒为 ¥0；
 * 4) 应付 = 折后商品额 + 运费。
 */
export function computePricing(
  subtotalCents: number,
  pieces: number,
  method: DeliveryMethod,
  rules: Rules,
): PricingBreakdown {
  if (!Number.isInteger(subtotalCents) || subtotalCents < 0) throw new Error('subtotalCents 必须是非负整数分');
  if (!Number.isInteger(pieces) || pieces < 0) throw new Error('pieces 必须是非负整数');
  const tier = tierForPieces(pieces, rules);
  const keepPercent = 100 - tier.percentOff;
  const discountedMerchandiseCents = roundHalfUpPercent(subtotalCents, keepPercent);
  const discountCents = subtotalCents - discountedMerchandiseCents;
  let shippingCents: number;
  let shippingLabel: string;
  if (method === 'pickup') {
    shippingCents = rules.pickupFeeCents;
    shippingLabel = '窑口自提 · 免运费';
  } else if (discountedMerchandiseCents >= rules.freeExpressThresholdCents) {
    shippingCents = 0;
    shippingLabel = '快递配送 · 免运费';
  } else {
    shippingCents = rules.expressFeeCents;
    shippingLabel = '快递配送';
  }
  const totalCents = discountedMerchandiseCents + shippingCents;
  const freeShippingGapCents =
    method === 'express' ? Math.max(0, rules.freeExpressThresholdCents - discountedMerchandiseCents) : 0;
  return {
    method,
    pieces,
    subtotalCents,
    percentOff: tier.percentOff,
    tierLabel: tierLabelFor(tier.percentOff, rules),
    discountCents,
    discountedMerchandiseCents,
    shippingCents,
    shippingLabel,
    totalCents,
    freeShippingGapCents,
    thresholdCents: rules.freeExpressThresholdCents,
    nextTier: nextTierForPieces(pieces, rules),
  };
}
