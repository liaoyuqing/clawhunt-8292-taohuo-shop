// 共享类型：与 02-inputs/schema/catalog.schema.json 对应。
export type DeliveryMethod = 'express' | 'pickup';

export interface Glaze {
  code: string;
  slug: string;
  name: string;
  craft: string;
  hex: string;
  deep: string;
  ink: string;
  description: string;
  story: string;
  pairing: string;
}

export interface Category {
  code: string;
  name: string;
  blurb: string;
}

export interface Spec {
  code: string;
  name: string;
  short: string;
  size: string;
  priceCents: number;
  priceLabel: string;
}

export interface Sku {
  code: string;
  itemCode: string;
  glazeCode: string;
  specCode: string;
  priceCents: number;
  stock: number;
}

export interface Item {
  code: string;
  slug: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  story: string;
  material: string;
  care: string;
  editorialRank: number;
  launchedAt: string;
  isNew: boolean;
  listPriceCents: number;
  totalStock: number;
  specs: Spec[];
  skus: Sku[];
}

export interface DiscountTier {
  minPieces: number;
  percentOff: number;
  label: string;
}

export interface Rules {
  currency: string;
  minorUnit: string;
  rounding: string;
  discountTiers: DiscountTier[];
  freeExpressThresholdCents: number;
  expressFeeCents: number;
  pickupFeeCents: number;
  shippingBasis: string;
  phonePattern: string;
}

export interface PickupPoint {
  id: string;
  name: string;
  address: string;
  hours: string;
  note: string;
}

export interface GoldenScenario {
  id: string;
  title: string;
  lines: CartLine[];
  method: DeliveryMethod;
  expected: {
    pieces: number;
    subtotalCents: number;
    tierLabel: string;
    percentOff: number;
    discountCents: number;
    discountedMerchandiseCents: number;
    expressShippingCents: number;
    expressTotalCents: number;
    pickupShippingCents: number;
    pickupTotalCents: number;
    lines: { sku: string; qty: number; unitPriceCents: number; lineTotalCents: number }[];
  };
}

export interface Catalog {
  meta: {
    brand: string;
    title: string;
    version: string;
    seed: number;
    generatedBy: string;
    generatedAt: string;
    currency: string;
    itemCount: number;
    glazeCount: number;
    specCount: number;
    skuCount: number;
    license: string;
    notice: string;
  };
  glazeOrder: string[];
  glazes: Glaze[];
  categories: Category[];
  items: Item[];
  rules: Rules;
  goldenScenarios: GoldenScenario[];
  pickupPoints: PickupPoint[];
}

export interface CartLine {
  sku: string;
  qty: number;
}

export interface PricingBreakdown {
  method: DeliveryMethod;
  pieces: number;
  subtotalCents: number;
  percentOff: number;
  tierLabel: string;
  discountCents: number;
  discountedMerchandiseCents: number;
  shippingCents: number;
  shippingLabel: string;
  totalCents: number;
  freeShippingGapCents: number;
  thresholdCents: number;
  nextTier: { needPieces: number; percentOff: number; label: string } | null;
}

export interface EnrichedCartLine {
  sku: string;
  qty: number;
  stock: number;
  unitPriceCents: number;
  lineTotalCents: number;
  itemCode: string;
  itemName: string;
  itemSlug: string;
  category: string;
  glazeCode: string;
  glazeName: string;
  glazeHex: string;
  glazeDeep: string;
  specCode: string;
  specName: string;
  specShort: string;
  lowStock: boolean;
  atLimit: boolean;
}

export interface OrderLine {
  sku: string;
  itemCode: string;
  itemName: string;
  itemSlug: string;
  category: string;
  glazeCode: string;
  glazeName: string;
  specCode: string;
  specName: string;
  specShort: string;
  unitPriceCents: number;
  qty: number;
  lineTotalCents: number;
}

export interface DeliveryInfo {
  method: DeliveryMethod;
  recipient: string;
  phone: string;
  address: string;
  pickupPointId: string | null;
  pickupPointName: string | null;
  pickupPointAddress: string | null;
  pickupPointHours: string | null;
}

export interface Order {
  id: string;
  requestKey: string;
  createdAt: string;
  status: 'confirmed';
  catalogVersion: string;
  lines: OrderLine[];
  pricing: PricingBreakdown;
  delivery: DeliveryInfo;
}

export interface StockConflict {
  sku: string;
  itemName: string;
  glazeName: string;
  specShort: string;
  requested: number;
  available: number;
  reason: 'sold-out' | 'exceeds-stock' | 'unknown-sku';
}

