import { Link, useLocation } from 'react-router-dom';
import { SHOWTIMES_TO, COMING_SOON_TO, stayOnPageScroll } from './nav';

const linkStyle = { color: '#424245', display: 'block', padding: '6px 0' };

function FLink({ to, onClick, children }) {
  return <Link to={to} onClick={onClick} style={linkStyle}>{children}</Link>;
}

export default function Footer() {
  const loc = useLocation();
  const click = (to) => stayOnPageScroll(loc.pathname, to);
  return (
    <footer style={{ background: '#f5f5f7', marginTop: 96, padding: '48px 0 28px', fontSize: 13, color: '#6e6e73' }}>
      <div className="c">
        <div style={{ display: 'flex', gap: 48, flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <div style={{ maxWidth: 280 }}>
            <div style={{ fontWeight: 600, fontSize: 17, color: '#1d1d1f' }}>Cinebook</div>
            <p style={{ lineHeight: 1.5 }}>Book movie tickets online in a few taps. Pick a film, choose your seats, pay and go.</p>
          </div>
          <div>
            <div style={{ fontWeight: 600, color: '#1d1d1f', marginBottom: 6 }}>Browse</div>
            <FLink to="/movies" onClick={click('/movies')}>All movies</FLink>
            <FLink to={SHOWTIMES_TO} onClick={click(SHOWTIMES_TO)}>Showtimes</FLink>
            <FLink to={COMING_SOON_TO} onClick={click(COMING_SOON_TO)}>Coming soon</FLink>
          </div>
          <div>
            <div style={{ fontWeight: 600, color: '#1d1d1f', marginBottom: 6 }}>Account</div>
            <FLink to="/signin" onClick={click('/signin')}>Sign in</FLink>
            <FLink to="/bookings" onClick={click('/bookings')}>My bookings</FLink>
          </div>
        </div>
        <div style={{ borderTop: '1px solid #d2d2d7', marginTop: 32, paddingTop: 20 }}>© 2026 Cinebook. All rights reserved. Demo content.</div>
      </div>
    </footer>
  );
}
