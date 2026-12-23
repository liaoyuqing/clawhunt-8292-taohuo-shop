/** 每次进入结算页生成一个请求键；同一请求键只会成单一次。 */
export function makeRequestKey(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c && typeof c.randomUUID === 'function') return 'req-' + c.randomUUID();
  const rand = Math.random().toString(36).slice(2) + Date.now().toString(36);
  return 'req-' + rand;
}

const ORDER_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/** 订单号：TF-YYYYMMDD-XXXX（4 位大写字母数字，避开易混字符）。 */
export function makeOrderId(now: Date, existingIds: Iterable<string>, random: () => number = Math.random): string {
  const taken = new Set(existingIds);
  const p = (n: number) => String(n).padStart(2, '0');
  const datePart = String(now.getFullYear()) + p(now.getMonth() + 1) + p(now.getDate());
  for (let attempt = 0; attempt < 64; attempt += 1) {
    let suffix = '';
    for (let i = 0; i < 4; i += 1) {
      const idx = Math.min(ORDER_ALPHABET.length - 1, Math.floor(random() * ORDER_ALPHABET.length));
      suffix += ORDER_ALPHABET[idx];
    }
    const id = 'TF-' + datePart + '-' + suffix;
    if (!taken.has(id)) return id;
  }
  throw new Error('订单号生成失败：请重试');
}

