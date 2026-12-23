import type { Catalog, DeliveryMethod } from './types';

export interface CheckoutForm {
  recipient: string;
  phone: string;
  address: string;
  pickupPointId: string;
}

export type CheckoutField = 'recipient' | 'phone' | 'address' | 'pickupPointId';
export type FieldErrors = Partial<Record<CheckoutField, string>>;

export const PHONE_RE = /^1[3-9]\d{9}$/;

export function emptyCheckoutForm(pickupPointId = ''): CheckoutForm {
  return { recipient: '', phone: '', address: '', pickupPointId };
}

/**
 * 结算表单校验（R3）：
 * - 快递：收件人、手机、详细地址均必填，手机为 11 位大陆手机号；
 * - 自提：取货窑口必须为两家虚构窑口之一，取货人、手机必填，手机同规则。
 */
export function validateCheckout(method: DeliveryMethod, form: CheckoutForm, catalog: Catalog): FieldErrors {
  const errors: FieldErrors = {};
  const recipient = form.recipient.trim();
  const phone = form.phone.trim();
  const address = form.address.trim();
  if (!recipient) errors.recipient = method === 'pickup' ? '请填写取货人姓名' : '请填写收件人姓名';
  else if (recipient.length > 30) errors.recipient = '姓名请控制在 30 个字以内';
  if (!phone) errors.phone = '请填写手机号';
  else if (!PHONE_RE.test(phone)) errors.phone = '手机号格式不正确，请填写 11 位大陆手机号';
  if (method === 'express') {
    if (!address) errors.address = '请填写详细收货地址（省市区与街道门牌）';
    else if (address.length < 5) errors.address = '地址太短了，请补充到街道门牌';
    else if (address.length > 120) errors.address = '地址请控制在 120 个字以内';
  } else if (!catalog.pickupPoints.some((p) => p.id === form.pickupPointId)) {
    errors.pickupPointId = '请选择取货窑口';
  }
  return errors;
}

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function fieldLabel(field: CheckoutField, method: DeliveryMethod): string {
  if (field === 'recipient') return method === 'pickup' ? '取货人' : '收件人';
  if (field === 'phone') return '手机号';
  if (field === 'address') return '详细地址';
  return '取货窑口';
}

