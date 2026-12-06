import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="screen-center">
      <div className="col" style={{ alignItems: 'center' }}>
        <div className="float" style={{ fontSize: '5rem', fontWeight: 800, color: 'var(--accent)', lineHeight: 1 }}>404</div>
        <h1 style={{ fontSize: '1.5rem' }}>Page not found · Page introuvable · Página no encontrada</h1>
        <Link className="btn btn-lg" href="/">KoLelouShop</Link>
      </div>
    </div>
  );
}
