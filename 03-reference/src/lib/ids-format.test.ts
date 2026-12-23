import { describe, it, expect } from 'vitest';
import { makeOrderId, makeRequestKey } from './ids';
import { formatDate, formatDateTime, formatYuan, formatYuanNumber } from './format';
import { STORAGE_KEYS, createMemoryStorage } from './storage';

describe('ids.ts', () => {
  it('makeRequestKey 生成高熵且不同的请求键', () => {
    const keys = new Set(Array.from({ length: 50 }, () => makeRequestKey()));
    expect(keys.size).toBe(50);
    for (const k of keys) { expect(k.startsWith('req-')).toBe(true); expect(k.length).toBeGreaterThan(20); }
  });

  it('makeOrderId 格式 TF-YYYYMMDD-XXXX', () => {
    const id = makeOrderId(new Date(2026, 11, 23, 10, 0, 0), [], () => 0);
    expect(id).toBe('TF-20261223-2222');
    expect(makeOrderId(new Date(2026, 0, 5), [], () => 0.999999)).toBe('TF-20260105-ZZZZ');
  });

  it('makeOrderId 避开已有订单号，64 次全冲突抛错', () => {
    const seq = [0.0, 0.0, 0.0, 0.0, 0.5, 0.0, 0.0, 0.0];
    let i = 0;
    const rand = () => seq[i++ % seq.length] as number;
    const first = makeOrderId(new Date(2026, 11, 23), [], () => 0);
    const second = makeOrderId(new Date(2026, 11, 23), [first], (() => {
      let n = 0;
      // 前 4 次给 0（产生被占用的号），之后一次给 0.5 的索引生成新号
      return () => (n++ < 4 ? 0 : 0.25);
    })());
    expect(second).not.toBe(first);
    expect(second).toMatch(/^TF-20261223-[2-9A-HJ-NP-Z]{4}$/);
    expect(() => makeOrderId(new Date(2026, 11, 23), ['TF-20261223-2222'], () => 0)).toThrow(/订单号生成失败/);
    void rand;
  });
});

describe('format.ts', () => {
  it('formatYuan 两位小数并保留负号', () => {
    expect(formatYuan(19000)).toBe('¥190.00');
    expect(formatYuan(39375)).toBe('¥393.75');
    expect(formatYuan(5)).toBe('¥0.05');
    expect(formatYuan(0)).toBe('¥0.00');
    expect(formatYuan(-1200)).toBe('-¥12.00');
    expect(formatYuan(46538)).toBe('¥465.38');
    expect(formatYuan(12100)).toBe('¥121.00');
  });
  it('formatYuanNumber 不带 ¥ 且补零（供表单与导出使用）', () => {
    expect(formatYuanNumber(10950)).toBe('109.50');
    expect(formatYuanNumber(5)).toBe('0.05');
    expect(formatYuanNumber(0)).toBe('0.00');
  });
  it('formatDate 把日期渲染为中文', () => {
    expect(formatDate('2026-11-28')).toBe('2026 年 11 月 28 日');
    expect(formatDate('2026-09-02')).toBe('2026 年 9 月 2 日');
    expect(formatDate('not-a-date')).toBe('not-a-date');
  });
  it('formatDateTime 输出本地 YYYY-MM-DD HH:mm；非法值原样返回', () => {
    const d = new Date(2026, 11, 23, 9, 5, 0);
    expect(formatDateTime(d.toISOString())).toBe('2026-12-23 09:05');
    expect(formatDateTime('nonsense')).toBe('nonsense');
  });
});

describe('storage.ts', () => {
  it('createMemoryStorage 可预置并可 dump', () => {
    const s = createMemoryStorage({ a: '1' });
    expect(s.getItem('a')).toBe('1');
    expect(s.getItem('b')).toBeNull();
    s.setItem('b', '2');
    expect(s.dump()).toEqual({ a: '1', b: '2' });
    s.removeItem('a');
    expect(s.dump()).toEqual({ b: '2' });
  });
  it('STORAGE_KEYS 固定为 v1 命名空间', () => {
    expect(STORAGE_KEYS).toEqual({ cart: 'taohuo.cart.v1', inventory: 'taohuo.inventory.v1', orders: 'taohuo.orders.v1', delivery: 'taohuo.delivery.v1' });
  });
});
