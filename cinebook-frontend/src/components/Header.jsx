import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SHOWTIMES_TO, stayOnPageScroll } from './nav';

export default function Header({ active }) {
  const loc = useLocation();
  const { user, logout } = useAuth();
  const link = (key, label, href) => (
    <Link to={href} onClick={stayOnPageScroll(loc.pathname, href)} style={{ padding: '14px 0', color: active === key ? '#1d1d1f' : '#424245', fontWeight: active === key ? 600 : 400 }}>{label}</Link>
  );
  return (
    <header className="site-header" style={{ borderBottom: '1px solid #e8e8ed', background: '#fff' }}>
      <div className="c" style={{ height: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link to="/" onClick={stayOnPageScroll(loc.pathname, '/')} style={{ fontWeight: 600, fontSize: 19, color: '#1d1d1f' }}>Cinebook</Link>
        <nav style={{ display: 'flex', gap: 28, fontSize: 14, alignItems: 'center' }}>
          {link('movies', 'Movies', '/movies')}
          {link('showtimes', 'Showtimes', SHOWTIMES_TO)}
          {link('bookings', 'My bookings', '/bookings')}
          {user ? (
            <button type="button" onClick={logout} style={{ background: 'none', border: 0, padding: '14px 0', fontSize: 14, color: '#424245', cursor: 'pointer' }}>
              Sign out ({user.email?.split('@')[0]})
            </button>
          ) : (
            link('signin', 'Sign in', '/signin')
          )}
        </nav>
      </div>
    </header>
  );
}
