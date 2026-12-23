import { describe, it, expect } from 'vitest';
import { PHONE_RE, emptyCheckoutForm, fieldLabel, hasErrors, validateCheckout, type CheckoutForm } from './checkout';
import type { Catalog } from './types';
import catalogJson from '../data/catalog.json';

const CATALOG = catalogJson as unknown as Catalog;

function form(patch: Partial<CheckoutForm> = {}): CheckoutForm {
  return {
    recipient: '林知夏',
    phone: '13800001234',
    address: '浙江省杭州市余杭区瓶窑镇窑火路 18 号',
    pickupPointId: 'longyao',
    ...patch,
  };
}

describe('checkout.ts：手机号与表单校验', () => {
  it('PHONE_RE：11 位大陆手机，1[3-9] 开头', () => {
    for (const ok of ['13800001234', '19912345678', '15000000000', '18888888888']) expect(PHONE_RE.test(ok)).toBe(true);
    for (const bad of ['', '1380000123', '138000012345', '12800001234', '23800001234', '1380000123a', '138 0000 1234', '+8613800001234', '00000000000', '1380000123４']) {
      expect(PHONE_RE.test(bad)).toBe(false);
    }
  });

  it('emptyCheckoutForm 默认空值并可预置取货窑口', () => {
    expect(emptyCheckoutForm()).toEqual({ recipient: '', phone: '', address: '', pickupPointId: '' });
    expect(emptyCheckoutForm('longyao')).toEqual({ recipient: '', phone: '', address: '', pickupPointId: 'longyao' });
  });

  it('快递：收件人、手机、地址均必填', () => {
    expect(validateCheckout('express', form(), CATALOG)).toEqual({});
    const errors = validateCheckout('express', form({ recipient: '   ', phone: '', address: '' }), CATALOG);
    expect(Object.keys(errors).sort()).toEqual(['address', 'phone', 'recipient']);
    expect(errors.recipient).toContain('收件人');
    expect(errors.phone).toContain('手机号');
    expect(errors.address).toContain('地址');
    expect(hasErrors(errors)).toBe(true);
    expect(hasErrors({})).toBe(false);
  });

  it('快递：手机格式与姓名字数', () => {
    const badPhone = validateCheckout('express', form({ phone: '12345' }), CATALOG);
    expect(Object.keys(badPhone)).toEqual(['phone']);
    expect(badPhone.phone).toMatch(/手机号格式不正确/);
    // 10 位、第二位数是 2 都不合法
    expect(validateCheckout('express', form({ phone: '1380000123' }), CATALOG).phone).toBeTruthy();
    expect(validateCheckout('express', form({ phone: '12800001234' }), CATALOG).phone).toBeTruthy();
    // 30 字合法，31 字不合法
    expect(validateCheckout('express', form({ recipient: '林'.repeat(30) }), CATALOG).recipient).toBeUndefined();
    expect(validateCheckout('express', form({ recipient: '林'.repeat(31) }), CATALOG).recipient).toContain('30');
  });

  it('快递：地址至少 5 字、至多 120 字', () => {
    expect(validateCheckout('express', form({ address: '短' }), CATALOG).address).toContain('地址太短');
    expect(validateCheckout('express', form({ address: '一二三四' }), CATALOG).address).toContain('地址太短');
    expect(validateCheckout('express', form({ address: '一二三四五' }), CATALOG).address).toBeUndefined();
    expect(validateCheckout('express', form({ address: '窑'.repeat(120) }), CATALOG).address).toBeUndefined();
    expect(validateCheckout('express', form({ address: '窑'.repeat(121) }), CATALOG).address).toContain('120');
    // 全空格地址按空值报错
    expect(validateCheckout('express', form({ address: '        ' }), CATALOG).address).toContain('详细收货地址');
  });

  it('自提：取货人、手机必填且手机合法；地址不必填；窑口须为两家之一', () => {
    const pickupValid = validateCheckout('pickup', form({ address: '', pickupPointId: 'songfeng' }), CATALOG);
    expect(pickupValid).toEqual({});
    const missing = validateCheckout('pickup', form({ recipient: '  ', phone: '', address: '', pickupPointId: 'longyao' }), CATALOG);
    expect(Object.keys(missing).sort()).toEqual(['phone', 'recipient']);
    expect(missing.recipient).toContain('取货人');
    expect(missing.address).toBeUndefined();
    expect(validateCheckout('pickup', form({ address: '', phone: '12345678901', pickupPointId: 'longyao' }), CATALOG).phone).toMatch(/手机号格式不正确/);
    expect(validateCheckout('pickup', form({ address: '', recipient: '林'.repeat(31) }), CATALOG).recipient).toBeTruthy();
  });

  it('自提：未选或伪造取货窑口报错；地址超长不参与自提校验', () => {
    expect(validateCheckout('pickup', form({ address: '', pickupPointId: '' }), CATALOG).pickupPointId).toContain('取货窑口');
    expect(validateCheckout('pickup', form({ address: '', pickupPointId: 'not-a-point' }), CATALOG).pickupPointId).toBeTruthy();
    expect(validateCheckout('pickup', form({ address: '', pickupPointId: 'longyao' }), CATALOG).pickupPointId).toBeUndefined();
    // 自提时地址字段不参与校验（即便填了非法短地址也不报错）
    expect(validateCheckout('pickup', form({ address: '短' }), CATALOG).address).toBeUndefined();
    expect(validateCheckout('pickup', form({ address: '窑'.repeat(200) }), CATALOG).address).toBeUndefined();
    // 两家虚构窑口都在目录中
    expect(CATALOG.pickupPoints.map((p) => p.id).sort()).toEqual(['longyao', 'songfeng']);
  });

  it('首尾空格不计入长度、返回的错误只含当前配送方式相关字段', () => {
    expect(validateCheckout('express', form({ recipient: '  林知夏  ', phone: ' 13800001234 ', address: '  浙江省杭州市余杭区瓶窑镇窑火路 18 号  ' }), CATALOG)).toEqual({});
    expect(Object.keys(validateCheckout('pickup', form({ address: '', pickupPointId: '' }), CATALOG))).toEqual(['pickupPointId']);
    expect(Object.keys(validateCheckout('express', form({ pickupPointId: 'bad' }), CATALOG))).toEqual([]);
  });

  it('fieldLabel 随配送方式切换收件人/取货人', () => {
    expect(fieldLabel('recipient', 'express')).toBe('收件人');
    expect(fieldLabel('recipient', 'pickup')).toBe('取货人');
    expect(fieldLabel('phone', 'express')).toBe('手机号');
    expect(fieldLabel('address', 'express')).toBe('详细地址');
    expect(fieldLabel('pickupPointId', 'pickup')).toBe('取货窑口');
  });
});
