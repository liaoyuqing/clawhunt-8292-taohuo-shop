import { Link } from 'react-router-dom';
import type { Catalog, Glaze, Item } from '../lib/types';
import type { InventoryMap } from '../lib/catalogView';
import { effectiveStock } from '../lib/catalogView';
import { formatYuan } from '../lib/format';
import { VesselArt } from './VesselArt';

/** 选择卡片主视觉釉色：从编辑排序错开的釉色起，挑第一个仍有库存的釉；全售罄时保留品牌赭色。 */
export function pickFeaturedGlaze(catalog: Catalog, item: Item, inventory: InventoryMap): Glaze {
  const starts = (item.editorialRank + 1) % catalog.glazeOrder.length;
  const order = [...catalog.glazeOrder.slice(starts), ...catalog.glazeOrder.slice(0, starts)];
  for (const code of order) {
    const stock = item.skus.filter((s) => s.glazeCode === code).reduce((n, s) => n + effectiveStock(inventory, s.code, s.stock), 0);
    if (stock > 0) {
      const g = catalog.glazes.find((x) => x.code === code);
      if (g) return g;
    }
  }
  return catalog.glazes.find((g) => g.code === 'OC') ?? catalog.glazes[0];
}

export function liveItemStock(item: Item, inventory: InventoryMap): number {
  return item.skus.reduce((n, s) => n + effectiveStock(inventory, s.code, s.stock), 0);
}

interface Props {
  item: Item;
  catalog: Catalog;
  inventory: InventoryMap;
}

export function ProductCard({ item, catalog, inventory }: Props) {
  const stock = liveItemStock(item, inventory);
  const soldOut = stock <= 0;
  const featured = pickFeaturedGlaze(catalog, item, inventory);
  const category = catalog.categories.find((c) => c.code === item.category);
  const low = stock > 0 && stock <= 8;
  return (
    <article className={'product-card' + (soldOut ? ' is-soldout' : '')} data-testid="product-card" data-item={item.code} data-stock={stock}>
      <Link to={'/product/' + item.slug} className="card-link" aria-label={item.name + '，' + category?.name + '，' + formatYuan(item.listPriceCents) + ' 起，' + (soldOut ? '本期已售罄，查看详情' : '查看详情')}>
        <div className="card-art" style={{ background: 'linear-gradient(150deg, ' + featured.hex + '22 0%, ' + featured.hex + '0d 46%, #EFE8DA 100%)' }}>
          <span className="card-art-ring" aria-hidden="true" style={{ borderColor: featured.hex + '55' }} />
          <div className="card-badges">
            {item.isNew && <span className="badge badge-new">冬窑新作</span>}
            {soldOut ? <span className="badge badge-sold">本期售罄</span> : low && <span className="badge badge-low">所剩不多</span>}
          </div>
          <span className="card-index" aria-hidden="true">{item.code}</span>
          <VesselArt itemCode={item.code} glaze={featured} className="card-vessel" label={item.name + ' · ' + featured.name + '釉原创器物插画'} />
          <span className="card-cta" aria-hidden="true">查看器物 <span className="card-cta-arrow">→</span></span>
        </div>
        <div className="card-body">
          <div className="card-title-row">
            <h3 className="card-name">{item.name}</h3>
            <p className="card-price">
              <span className="card-price-from">列表价</span>
              {formatYuan(item.listPriceCents)}<span className="card-price-qi"> 起</span>
            </p>
          </div>
          <p className="card-tagline">{item.tagline}</p>
          <div className="card-meta">
            <span className="glaze-dots" aria-hidden="true">
              {catalog.glazeOrder.map((code) => {
                const g = catalog.glazes.find((x) => x.code === code)!;
                return <span key={code} className="glaze-dot" style={{ background: g.hex }} />;
              })}
            </span>
            <span className="card-meta-text">四色釉 · 两规格</span>
            <span className={'card-stock' + (soldOut ? ' is-sold' : low ? ' is-low' : '')}>
              {soldOut ? '等待下一窑' : low ? '仅余 ' + stock + ' 件' : '在库 ' + stock + ' 件'}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}

