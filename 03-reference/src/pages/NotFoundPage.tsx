import { Link } from 'react-router-dom';
import { ArrowLeftIcon, LeafIcon } from '../components/Icons';

export function NotFoundPage({ title, message }: { title?: string; message?: string }) {
  return (
    <div className="container not-found-page">
      <div className="not-found-card">
        <span className="not-found-code" aria-hidden="true">404</span>
        <LeafIcon size={40} className="not-found-icon" />
        <h1>{title ?? '这一页，已随窑烟散去'}</h1>
        <p>{message ?? '您要找的页面不在这里。也许是窑火换了地址，也许只是链接写错了一个字。'}</p>
        <Link to="/" className="btn btn-primary"><ArrowLeftIcon size={16} />回到器物目录</Link>
      </div>
    </div>
  );
}

