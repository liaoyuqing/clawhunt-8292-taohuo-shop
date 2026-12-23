import { Link, NavLink } from 'react-router-dom';
import { useShop } from '../state/shop';
import { totalPieces } from '../lib/cart';
import { BagIcon } from './Icons';

function BrandMark() {
  return (
    <svg viewBox="0 0 44 44" className="brand-mark" aria-hidden="true">
      <rect width="44" height="44" rx="4" fill="var(--moss)" />
      <path d="M22 8c3.5 5 7.5 7.5 7.5 14.5A7.5 7.5 0 0 1 22 30a7.5 7.5 0 0 1-7.5-7.5C14.5 15.5 18.5 13 22 8Z" fill="none" stroke="#F5F0E6" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M22 20c1.6 2.4 3 3.8 3 6a3 3 0 0 1-6 0c0-2.2 1.4-3.6 3-6Z" fill="#F5F0E6" />
      <path d="M12 34.5h20M15 37.5h14" stroke="#F5F0E6" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="36" cy="8" r="2.2" fill="#D99A7A" />
    </svg>
  );
}

export function Header() {
  const { state } = useShop();
  const count = totalPieces(state.cart);
  return (
    <>
      <div className="promo-bar">
        <div className="container promo-inner">
          <span className="promo-dot" aria-hidden="true" />
          <p>冬窑开匣 · 满 3 件 9 折 · 满 5 件 85 折<span className="promo-extra"> · 折后满 ¥399 快递免运 · 窑口自提免运</span></p>
          <span className="promo-dot" aria-hidden="true" />
        </div>
      </div>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand" aria-label="苔火陶社 · 回到器物目录">
            <BrandMark />
            <span className="brand-text">
              <span className="brand-name">苔火陶社</span>
              <span className="brand-roman">TAOHUO ATELIER</span>
            </span>
          </Link>
          <nav className="main-nav" aria-label="主导航">
            <NavLink to="/" end className={({ isActive }) => 'nav-link' + (isActive ? ' is-active' : '')}>
              器物目录
            </NavLink>
            <span className="nav-sep" aria-hidden="true">/</span>
            <span className="nav-note">手作 · 小窑 · 日用</span>
          </nav>
          <NavLink to="/cart" className={({ isActive }) => 'bag-link' + (isActive ? ' is-active' : '')} aria-label={'购物袋，当前 ' + count + ' 件'} data-testid="bag-link">
            <BagIcon size={20} />
            <span className="bag-link-text">购物袋</span>
            <span className="bag-count" data-testid="bag-count" aria-hidden="true">{count}</span>
          </NavLink>
        </div>
      </header>
    </>
  );
}