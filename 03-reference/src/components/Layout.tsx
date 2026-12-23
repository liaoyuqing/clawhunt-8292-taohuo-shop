import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { Header } from './Header';
import { Footer } from './Footer';

export function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    // 路由切换回到顶部；同页仅查询参数变化（筛选/搜索）不打断阅读位置。
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return (
    <div className="site-shell">
      <a className="skip-link" href="#main">跳到主要内容</a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

