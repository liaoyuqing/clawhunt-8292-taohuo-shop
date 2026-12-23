import { APP_CATALOG } from '../state/shop';

export function Footer() {
  const catalog = APP_CATALOG;
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <p className="footer-wordmark">苔火陶社</p>
          <p className="footer-roman">TAOHUO ATELIER · SINCE THE FIRST KILN</p>
          <p className="footer-story">青岚山脚下的一间小窑。我们相信，器物不必完美无瑕——釉面的开片、杯脚的云痕、火走过的细微色差，都是它被认真做过的证明。</p>
          <p className="footer-stamp" aria-hidden="true">苔火</p>
        </div>
        <div className="footer-col">
          <h3>择器须知</h3>
          <ul>
            <li>整袋满 3 件享 9 折，满 5 件享 85 折。</li>
            <li>折扣按整数分四舍五入；快递免运门槛按折后商品额计算，满 ¥399 免运，否则 ¥12。</li>
            <li>窑口自提免运费，请按窑口营业时间取货。</li>
            <li>手作器物每窑数量有限，库存以结算时的复核结果为准。</li>
          </ul>
        </div>
        <div className="footer-col">
          <h3>窑口自提</h3>
          {catalog.pickupPoints.map((p) => (
            <div key={p.id} className="footer-pickup">
              <p className="footer-pickup-name">{p.name}</p>
              <p>{p.address} · {p.hours}</p>
            </div>
          ))}
          <p className="footer-hint">取货请报订单号；两处窑口均不设现场零售。</p>
        </div>
      </div>
      <div className="container footer-bottom">
        <p>© 2026 苔火陶社 · 原创虚构品牌 · 本站为手作陶器电商视觉编码演示，订单仅保存在当前浏览器，不产生真实交易与配送。</p>
        <p className="footer-meta">内容 CC BY 4.0 · 代码 MIT · 字体 Noto Serif SC / Noto Sans SC（OFL 1.1）</p>
      </div>
    </footer>
  );
}

