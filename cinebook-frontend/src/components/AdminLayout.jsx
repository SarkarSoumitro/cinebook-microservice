import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FONT } from './styles';
import { stayOnPageScroll } from './nav';

const ITEMS = [
  ['Dashboard', '/admin'],
  ['Movies', '/admin/movies'],
  ['Showtimes', '/admin/showtimes'],
  ['Halls & seats', '/admin/halls'],
  ['Bookings', '/admin/bookings'],
  ['Users & roles', '/admin/users'],
];

// Admin shell: grey sidebar + content column, exactly as in the prototype.
// `active` is the sidebar label shown highlighted; `minHeight` matches each prototype page.
export default function AdminLayout({ active, minHeight, children }) {
  const loc = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  function signOut() {
    logout();
    navigate('/signin', { replace: true });
  }
  return (
    <div className="page" style={{ minHeight, display: 'flex', flexWrap: 'wrap', background: '#fff', color: '#1d1d1f', fontFamily: FONT }}>
      <aside className="admin-aside" style={{ flex: '0 0 240px', background: '#f5f5f7', padding: '28px 16px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ padding: '0 14px 20px' }}>
          <div style={{ fontSize: 19, fontWeight: 600 }}>Cinebook</div>
          <div style={{ fontSize: 13, color: '#6e6e73', marginTop: 2 }}>Admin console</div>
        </div>
        {ITEMS.map(([label, href]) => (
          <Link key={label} to={href} onClick={stayOnPageScroll(loc.pathname, href)} style={{
            display: 'flex', alignItems: 'center', minHeight: 44, padding: '0 14px', borderRadius: 12, fontSize: 15, color: '#1d1d1f',
            ...(active === label ? { background: '#e8e8ed', fontWeight: 600 } : {}),
          }}>{label}</Link>
        ))}
        <div style={{ marginTop: 24, padding: '0 14px', fontSize: 13, color: '#6e6e73' }}>Signed in as {user?.email || 'Admin'}</div>
        <Link to="/" onClick={stayOnPageScroll(loc.pathname, '/')} style={{ display: 'flex', alignItems: 'center', minHeight: 44, padding: '0 14px', fontSize: 15, color: '#0066cc' }}>‹ View website</Link>
        <button type="button" onClick={signOut} style={{ display: 'flex', alignItems: 'center', minHeight: 44, padding: '0 14px', border: 0, background: 'transparent', fontSize: 15, color: '#0066cc', cursor: 'pointer' }}>Sign out</button>
      </aside>
      <main className="admin-main" style={{ flex: '999 1 560px', minWidth: 0, padding: '40px 48px', boxSizing: 'border-box' }}>{children}</main>
    </div>
  );
}

// Page heading block shared by admin pages (optional back-link + title/subtitle + actions)
export function AdminHead({ title, sub, backLabel, backTo, actions }) {
  return (
    <>
      {backLabel && (
        <div style={{ margin: '-12px 0 12px' }}>
          <div style={{ textAlign: 'left' }}>
            <Link to={backTo} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 15, color: '#0066cc' }}>‹ {backLabel}</Link>
          </div>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap', marginBottom: 32 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 40, fontWeight: 600, letterSpacing: '-.02em' }}>{title}</h1>
          <div style={{ fontSize: 17, color: '#6e6e73', marginTop: 8 }}>{sub}</div>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>{actions}</div>
      </div>
    </>
  );
}

