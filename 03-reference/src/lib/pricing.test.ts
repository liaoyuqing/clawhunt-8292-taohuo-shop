import { describe, it, expect } from 'vitest';
import { computePricing, nextTierForPieces, roundHalfUpPercent, tierForPieces, tierLabelFor } from './pricing';
import type { Catalog, GoldenScenario } from './types';
import catalogJson from '../data/catalog.json';

const CATALOG = catalogJson as unknown as Catalog;
const RULES = CATALOG.rules;
const golden: GoldenScenario[] = CATALOG.goldenScenarios;

describe('roundHalfUpPercent（整数分四舍五入）', () => {
  it('恰好 0.5 分向上进位', () => {
    expect(roundHalfUpPercent(10, 85)).toBe(9); // 8.5 → 9
    expect(roundHalfUpPercent(10, 50)).toBe(5); // 5.0 → 5
    expect(roundHalfUpPercent(3, 50)).toBe(2); // 1.5 → 2
  });

  it('低于 0.5 分舍去、高于 0.5 分进位', () => {
    expect(roundHalfUpPercent(333, 85)).toBe(283); // 283.05
    expect(roundHalfUpPercent(333, 90)).toBe(300); // 299.7
  });

  it('非负整数边界', () => {
    expect(roundHalfUpPercent(0, 85)).toBe(0);
    expect(roundHalfUpPercent(1, 85)).toBe(1); // 0.85 → 1
  });

  it('全程整数运算，结果恒为整数且等于整数除法式', () => {
    for (let cents = 0; cents < 2000; cents += 1) {
      const r = roundHalfUpPercent(cents, 85);
      expect(Number.isInteger(r)).toBe(true);
      expect(r).toBe(Math.floor((cents * 85 + 50) / 100));
    }
  });

  it('拒绝非整数入参', () => {
    expect(() => roundHalfUpPercent(1.5, 85)).toThrow();
    expect(() => roundHalfUpPercent(100, 85.5)).toThrow();
  });
});

describe('tierForPieces / tierLabelFor / nextTierForPieces', () => {
  it('0–2 件原价', () => {
    for (const n of [0, 1, 2]) {
      expect(tierForPieces(n, RULES).percentOff).toBe(0);
      expect(tierForPieces(n, RULES).label).toBe('不足 3 件原价');
    }
    expect(tierLabelFor(0, RULES)).toBe('不足 3 件原价');
  });
  it('3–4 件 9 折（减 10%）', () => {
    for (const n of [3, 4]) {
      const t = tierForPieces(n, RULES);
      expect(t.minPieces).toBe(3);
      expect(t.percentOff).toBe(10);
      expect(t.label).toBe('满 3 件 9 折');
    }
    expect(tierLabelFor(10, RULES)).toBe('满 3 件 9 折');
  });
  it('≥5 件 85 折（减 15%）', () => {
    for (const n of [5, 8, 20]) {
      const t = tierForPieces(n, RULES);
      expect(t.minPieces).toBe(5);
      expect(t.percentOff).toBe(15);
      expect(t.label).toBe('满 5 件 85 折');
    }
    expect(tierLabelFor(15, RULES)).toBe('满 5 件 85 折');
    expect(tierLabelFor(7, RULES)).toBe('造物折扣');
  });
  it('下一档提示', () => {
    expect(nextTierForPieces(0, RULES)).toBeNull();
    expect(nextTierForPieces(1, RULES)).toEqual({ needPieces: 2, percentOff: 10, label: '满 3 件 9 折' });
    expect(nextTierForPieces(2, RULES)).toEqual({ needPieces: 1, percentOff: 10, label: '满 3 件 9 折' });
    expect(nextTierForPieces(3, RULES)).toEqual({ needPieces: 2, percentOff: 15, label: '满 5 件 85 折' });
    expect(nextTierForPieces(4, RULES)).toEqual({ needPieces: 1, percentOff: 15, label: '满 5 件 85 折' });
    expect(nextTierForPieces(5, RULES)).toBeNull();
  });
});

describe('computePricing 与目录黄金场景逐字段一致', () => {
  it('至少 5 个黄金场景', () => {
    expect(golden.length).toBeGreaterThanOrEqual(5);
  });

  for (const scenario of golden) {
    it(scenario.id + '：快递与自提金额均等于期望', () => {
      const e = scenario.expected;
      const express = computePricing(e.subtotalCents, e.pieces, 'express', RULES);
      expect(express).toMatchObject({
        method: 'express',
        pieces: e.pieces,
        subtotalCents: e.subtotalCents,
        percentOff: e.percentOff,
        tierLabel: e.tierLabel,
        discountCents: e.discountCents,
        discountedMerchandiseCents: e.discountedMerchandiseCents,
        shippingCents: e.expressShippingCents,
        totalCents: e.expressTotalCents,
        thresholdCents: 39900,
      });
      const pickup = computePricing(e.subtotalCents, e.pieces, 'pickup', RULES);
      expect(pickup).toMatchObject({
        method: 'pickup',
        shippingCents: e.pickupShippingCents,
        totalCents: e.pickupTotalCents,
        discountCents: e.discountCents,
        discountedMerchandiseCents: e.discountedMerchandiseCents,
        freeShippingGapCents: 0,
      });
      // 行级金额：数量 × 单价，逐行相加等于小计
      let subtotal = 0;
      let pieces = 0;
      for (const line of e.lines) {
        subtotal += line.unitPriceCents * line.qty;
        pieces += line.qty;
        expect(line.lineTotalCents).toBe(line.unitPriceCents * line.qty);
      }
      expect(subtotal).toBe(e.subtotalCents);
      expect(pieces).toBe(e.pieces);
    });
  }
});

describe('快递免运按折后商品额判定', () => {
  it('折前 ≥ ¥399 但 9 折后只有 ¥393.75 时仍收 ¥12 快递费', () => {
    const p = computePricing(43750, 4, 'express', RULES);
    expect(p.discountedMerchandiseCents).toBe(39375);
    expect(p.shippingCents).toBe(1200);
    expect(p.totalCents).toBe(40575);
    expect(p.freeShippingGapCents).toBe(525);
    expect(p.shippingLabel).toBe('快递配送');
    expect(p.nextTier).toEqual({ needPieces: 1, percentOff: 15, label: '满 5 件 85 折' });
  });

  it('折前 ¥450 5 件 85 折后 ¥382.50 < ¥399 收 ¥12；自提 0', () => {
    const p = computePricing(45000, 5, 'express', RULES);
    expect(p.discountCents).toBe(6750);
    expect(p.discountedMerchandiseCents).toBe(38250);
    expect(p.shippingCents).toBe(1200);
    expect(p.totalCents).toBe(39450);
    expect(p.freeShippingGapCents).toBe(1650);
    const pick = computePricing(45000, 5, 'pickup', RULES);
    expect(pick.shippingCents).toBe(0);
    expect(pick.totalCents).toBe(38250);
    expect(pick.shippingLabel).toBe('窑口自提 · 免运费');
    expect(pick.freeShippingGapCents).toBe(0);
  });

  it('折后商品额恰好 ¥399.00 免运，差 1 分收 ¥12', () => {
    // 3 件 9 折：44333*90 = 3,989,970 → (3,989,970+50)/100 = 39900.2 → 39900
    const exact = computePricing(44333, 3, 'express', RULES);
    expect(exact.discountedMerchandiseCents).toBe(39900);
    expect(exact.shippingCents).toBe(0);
    expect(exact.totalCents).toBe(39900);
    expect(exact.shippingLabel).toBe('快递配送 · 免运费');
    // 44332 → 3,989,880 → 39899.3 → 39899，差 1 分
    const oneShort = computePricing(44332, 3, 'express', RULES);
    expect(oneShort.discountedMerchandiseCents).toBe(39899);
    expect(oneShort.shippingCents).toBe(1200);
    expect(oneShort.totalCents).toBe(41099);
    expect(oneShort.freeShippingGapCents).toBe(1);
  });

  it('不足 3 件原价：¥398 收 ¥12，¥399 免运，自提永远 ¥0', () => {
    expect(computePricing(39800, 2, 'express', RULES).shippingCents).toBe(1200);
    expect(computePricing(39800, 2, 'express', RULES).freeShippingGapCents).toBe(100);
    const free = computePricing(39900, 2, 'express', RULES);
    expect(free.shippingCents).toBe(0);
    expect(free.totalCents).toBe(39900);
    const pick = computePricing(38000, 2, 'pickup', RULES);
    expect(pick.shippingCents).toBe(0);
    expect(pick.totalCents).toBe(38000);
    expect(pick.nextTier).toEqual({ needPieces: 1, percentOff: 10, label: '满 3 件 9 折' });
  });

  it('折扣额 = 小计 − 折后商品额；应付 = 折后商品额 + 运费', () => {
    for (const [subtotal, pieces] of [[38000, 2], [43750, 4], [54750, 5], [44333, 3], [12345, 7], [99999, 3]] as const) {
      const p = computePricing(subtotal, pieces, 'express', RULES);
      expect(p.subtotalCents - p.discountCents).toBe(p.discountedMerchandiseCents);
      expect(p.discountedMerchandiseCents + p.shippingCents).toBe(p.totalCents);
    }
  });

  it('负小计、非整数金额或件数被拒绝', () => {
    expect(() => computePricing(-1, 2, 'express', RULES)).toThrow();
    expect(() => computePricing(1.5, 2, 'express', RULES)).toThrow();
    expect(() => computePricing(100, -1, 'express', RULES)).toThrow();
    expect(() => computePricing(100, 1.5, 'express', RULES)).toThrow();
  });
});
