import { useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useShop } from '../state/shop';
import {
  DEFAULT_QUERY, SORT_OPTIONS, countAvailableSkus, filterAndSortItems, isQueryDefault,
  parseCatalogQuery, serializeCatalogQuery, type CatalogQuery, type SortKey,
} from '../lib/catalogView';
import { formatYuan } from '../lib/format';
import { VesselArt } from '../components/VesselArt';
import { ProductCard } from '../components/ProductCard';
import { ArrowRightIcon, SearchIcon, CloseIcon, LeafIcon } from '../components/Icons';

const KILN_NOTES = [
  { no: '01', title: '选土 · 陈腐', body: '青岚山脚下的高岭土与长石，配少量草木灰。陈腐一冬，让泥性慢慢松开，拉坯时才不容易裂。' },
  { no: '02', title: '拉坯 · 修足', body: '每件都由窑工手工拉坯。杯脚那一圈未施釉的胎骨，是修足刀留下的云脚，也是苔火器物最好认的记号。' },
  { no: '03', title: '落灰 · 开匣', body: '1280℃ 还原焰，松柴落灰随火路落下。同一款釉，也会因火痕不同而深浅各异——这是每件器物独有的窑签。' },
];

export function CatalogPage() {
  const { store, state } = useShop();
  const catalog = store.catalog;
  const [searchParams, setSearchParams] = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);

  const query = useMemo(() => parseCatalogQuery(searchParams, catalog), [searchParams, catalog]);
  const items = useMemo(
    () => filterAndSortItems(catalog, query, state.inventory),
    [catalog, query, state.inventory],
  );
  const availableSkuCount = useMemo(
    () => countAvailableSkus(items, query.glazes, state.inventory),
    [items, query.glazes, state.inventory],
  );
  const isDefault = isQueryDefault(query);

  function update(patch: Partial<CatalogQuery>, replace = false) {
    const next: CatalogQuery = { ...query, ...patch };
    setSearchParams(serializeCatalogQuery(next, catalog), { replace });
  }
  function clearAll() {
    setSearchParams(new URLSearchParams());
  }
  function toggleForm(code: string) {
    const forms = query.forms.includes(code) ? query.forms.filter((x) => x !== code) : [...query.forms, code];
    update({ forms });
  }
  function toggleGlaze(code: string) {
    const glazes = query.glazes.includes(code) ? query.glazes.filter((x) => x !== code) : [...query.glazes, code];
    update({ glazes });
  }

  const glazeOchre = catalog.glazes.find((g) => g.code === 'OC') ?? catalog.glazes[0];
  const glazeMoss = catalog.glazes.find((g) => g.code === 'MG') ?? catalog.glazes[0];
  const heroItem = catalog.items.find((i) => i.code === 'T01') ?? catalog.items[0];
  const heroSide = catalog.items.find((i) => i.code === 'C01') ?? catalog.items[0];
  const totalSkus = catalog.items.reduce((n, i) => n + i.skus.length, 0);
  const sortLabel = SORT_OPTIONS.find((o) => o.value === query.sort)?.label ?? '编辑推荐';

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-rule" aria-hidden="true" />青岚镇 · 苔火龙窑 · 冬窑手作</p>
            <h1 id="hero-title" className="hero-title">
              把一抔山土，<br />烧成<span className="hero-em">日用的光</span>。
            </h1>
            <p className="hero-lead">
              苔火陶社是山脚下的一间小窑。我们慢慢选土、拉坯、落灰、等火，把一整个冬天的窑温，烧进一只杯、一碗、一盘里。
            </p>
            <div className="hero-actions">
              <a href="#catalog" className="btn btn-primary">逛逛本期器物<ArrowRightIcon size={17} /></a>
              <a href="#kiln-notes" className="btn btn-ghost">窑事三则</a>
            </div>
            <dl className="hero-stats">
              <div><dt>{catalog.items.length}</dt><dd>款手作器型</dd></div>
              <div><dt>{catalog.glazes.length} × {catalog.items[0]?.specs.length ?? 2}</dt><dd>色釉与规格</dd></div>
              <div><dt>{totalSkus}</dt><dd>种可择组合</dd></div>
            </dl>
          </div>
          <div className="hero-art">
            <div className="hero-stage">
              <span className="hero-disc" aria-hidden="true" />
              <span className="hero-ring" aria-hidden="true" />
              <span className="hero-seal" aria-hidden="true">冬<br />窑</span>
              <VesselArt itemCode={heroSide.code} glaze={glazeMoss} className="hero-vessel hero-vessel-side" label={'原创器物插画 · ' + heroSide.name + ' · 苔绿釉'} />
              <VesselArt itemCode={heroItem.code} glaze={glazeOchre} className="hero-vessel hero-vessel-main" label={'原创器物插画 · ' + heroItem.name + ' · 赭石釉'} />
              <div className="hero-caption">
                <span className="hero-caption-kicker">本期主打</span>
                <span className="hero-caption-name">{heroItem.name}</span>
                <span className="hero-caption-meta">{glazeOchre.name}釉 · {formatYuan(heroItem.listPriceCents)} 起</span>
              </div>
              <span className="hero-vertical" aria-hidden="true">手作 · 小窑 · 日用</span>
            </div>
          </div>
        </div>
      </section>

      <section className="catalog" id="catalog" aria-labelledby="catalog-title">
        <div className="container">
          <header className="section-head">
            <div>
              <p className="eyebrow"><span className="eyebrow-rule" aria-hidden="true" />本期择器 · WINTER KILN</p>
              <h2 id="catalog-title" className="section-title">窑火落定，择一件日常</h2>
            </div>
            <p className="section-note">每款器型配四色釉、两种规格。挑一只顺手的杯，或为餐桌添一只盛汤的碗——它们会陪你把日子过得慢一点。</p>
          </header>

          <div className="filter-panel" aria-label="搜索与筛选">
            <div className="filter-top">
              <label className="search-box">
                <SearchIcon size={18} className="search-icon" />
                <span className="sr-only">搜索器物名或釉色</span>
                <input
                  ref={searchRef}
                  type="search"
                  value={query.q}
                  placeholder="搜索器物名或釉色，如「杯」「苔绿」"
                  aria-label="搜索器物名或釉色"
                  autoComplete="off"
                  onChange={(e) => update({ q: e.target.value }, true)}
                />
                {query.q && (
                  <button
                    type="button"
                    className="search-clear"
                    aria-label="清空搜索关键词"
                    onClick={() => { update({ q: '' }, true); searchRef.current?.focus(); }}
                  >
                    <CloseIcon size={15} />
                  </button>
                )}
              </label>
              <div className="sort-box">
                <label htmlFor="sort-select">排序</label>
                <div className="select-wrap">
                  <select id="sort-select" value={query.sort} onChange={(e) => update({ sort: e.target.value as SortKey })}>
                    {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="filter-bottom">
              <div className="chip-group" role="group" aria-label="按器型筛选">
                <span className="chip-label">器型</span>
                <button type="button" className="chip" aria-pressed={query.forms.length === 0} onClick={() => update({ forms: [] })}>全部</button>
                {catalog.categories.map((c) => (
                  <button key={c.code} type="button" className="chip" aria-pressed={query.forms.includes(c.code)} onClick={() => toggleForm(c.code)}>{c.name}</button>
                ))}
              </div>
              <div className="chip-group" role="group" aria-label="按釉色筛选，可多选">
                <span className="chip-label">釉色</span>
                <button type="button" className="chip" aria-pressed={query.glazes.length === 0} onClick={() => update({ glazes: [] })}>全部</button>
                {catalog.glazeOrder.map((code) => {
                  const g = catalog.glazes.find((x) => x.code === code)!;
                  const active = query.glazes.includes(code);
                  return (
                    <button key={code} type="button" className="chip chip-glaze" aria-pressed={active} onClick={() => toggleGlaze(code)}>
                      <span className="glaze-dot" style={{ background: g.hex }} aria-hidden="true" />
                      {g.name}釉
                    </button>
                  );
                })}
              </div>
              <label className="switch">
                <input type="checkbox" checked={query.inStockOnly} onChange={(e) => update({ inStockOnly: e.target.checked })} />
                <span className="switch-ui" aria-hidden="true"><span className="switch-knob" /></span>
                <span className="switch-text">仅看有货</span>
              </label>
            </div>
          </div>

          <div className="results-bar">
            <p className="results-count" role="status" aria-live="polite" data-testid="results-count">
              共 <strong>{items.length}</strong> 款器物<span className="results-dot" aria-hidden="true">·</span>可选规格 <strong>{availableSkuCount}</strong> 件
            </p>
            <div className="results-tools">
              <span className="results-sort">当前排序：{sortLabel}</span>
              {!isDefault && (
                <button type="button" className="link-btn" onClick={clearAll} data-testid="clear-filters">清空全部筛选</button>
              )}
            </div>
          </div>

          {items.length > 0 ? (
            <ul className="card-grid">
              {items.map((item) => (
                <li key={item.code}>
                  <ProductCard item={item} catalog={catalog} inventory={state.inventory} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-state" role="status" data-testid="catalog-empty">
              <LeafIcon size={44} className="empty-icon" />
              <h3>这一窑里，暂时没找到合意的器物</h3>
              <p>换个关键词，或放宽一点筛选条件。手作数量有限，没找到也不妨常回来看看。</p>
              <div className="empty-actions">
                <button type="button" className="btn btn-primary" onClick={clearAll}>清空全部筛选</button>
              </div>
              <p className="empty-suggest">不妨试试：
                {['杯', '苔绿', '雪白', '茶器'].map((word) => (
                  <button key={word} type="button" className="suggest-chip" onClick={() => { setSearchParams(serializeCatalogQuery({ ...DEFAULT_QUERY, q: word }, catalog)); }}>「{word}」</button>
                ))}
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="kiln-notes" id="kiln-notes" aria-labelledby="kiln-title">
        <div className="container">
          <header className="section-head section-head-light">
            <div>
              <p className="eyebrow"><span className="eyebrow-rule" aria-hidden="true" />窑事三则 · FROM CLAY TO KILN</p>
              <h2 id="kiln-title" className="section-title">一件器物，要过三遍手</h2>
            </div>
            <p className="section-note">从山脚的泥到案头的器，中间隔着整个冬天的等待。</p>
          </header>
          <div className="notes-grid">
            {KILN_NOTES.map((note) => (
              <article key={note.no} className="note-card">
                <span className="note-no" aria-hidden="true">{note.no}</span>
                <h3>{note.title}</h3>
                <p>{note.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

