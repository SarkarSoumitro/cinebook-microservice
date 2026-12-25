import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import Poster from '../components/Poster';
import { bookingApi, catalogApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { FONT, chip, btnPrimary, btnOutline, pillOn, pillOff } from '../components/styles';

export default function Bookings() {
  const { user } = useAuth();
  const [t, setT] = useState('up');
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [posters, setPosters] = useState({});

  useEffect(() => {
    if (!user) return;
    bookingApi.getMyBookings()
      .then(setBookings)
      .catch((err) => setError(err.message || 'Could not load bookings'));
  }, [user]);

  useEffect(() => {
    catalogApi.getMovies()
      .then((list) => setPosters(Object.fromEntries((Array.isArray(list) ? list : []).map((m) => [m.title, m.posterUrl]))))
      .catch(() => {});
  }, []);

  async function handleCancel(id) {
    try {
      const updated = await bookingApi.cancelBooking(id);
      setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
    } catch (err) {
      setError(err.message);
    }
  }

  const now = new Date();
  const upcoming = bookings.filter((b) => b.status === 'CONFIRMED' && new Date(b.showTime) >= now);
  const past = bookings.filter((b) => b.status !== 'CONFIRMED' || new Date(b.showTime) < now);
  const shown = t === 'up' ? upcoming : past;
  const pill = (on) => ({ minHeight: 44, padding: '0 22px', border: 0, borderRadius: 980, fontSize: 15, ...(on ? pillOn : pillOff) });

  return (
    <div className="page" style={{ minHeight: 1100, background: '#fff', color: '#1d1d1f', fontFamily: FONT }}>
      <Header active="bookings" />
      <section className="c" style={{ paddingTop: 64, maxWidth: 860 }}>
        <div style={{ textAlign: 'left' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 15, color: '#0066cc' }}>‹ Home</Link>
        </div>
        <h1 style={{ margin: 0, fontSize: 48, lineHeight: 1.08, fontWeight: 600, letterSpacing: '-.02em' }}>My bookings</h1>
        <p style={{ margin: '12px 0 28px', fontSize: 19, color: '#6e6e73' }}>{user ? user.email : 'Sign in to view your bookings'}</p>
        {!user ? (
          <Link to="/signin" style={btnPrimary}>Sign in</Link>
        ) : (
          <>
            {error && (
              <div style={{ marginBottom: 16, padding: '12px 16px', borderRadius: 12, background: '#fff1f0', color: '#cf1322', fontSize: 14 }}>{error}</div>
            )}
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" onClick={() => setT('up')} style={pill(t === 'up')}>Upcoming ({upcoming.length})</button>
              <button type="button" onClick={() => setT('past')} style={pill(t === 'past')}>Past / Cancelled ({past.length})</button>
            </div>
            <div style={{ borderTop: '1px solid #e8e8ed', marginTop: 24 }}>
              {shown.length === 0 && (
                <p style={{ padding: '24px 0', color: '#6e6e73' }}>No bookings in this tab.</p>
              )}
              {shown.map((b) => {
                const seatsText = (b.bookingSeats || []).map((s) => `${s.seatRow}${s.seatNumber}`).join(', ');
                return (
                  <div key={b.id} style={{ display: 'flex', gap: 24, alignItems: 'center', padding: '24px 0', borderBottom: '1px solid #e8e8ed', flexWrap: 'wrap' }}>
                    <div style={{ width: 72, flex: 'none' }}><Poster id={b.movieTitle} title={b.movieTitle} posterUrl={posters[b.movieTitle]} titleFontSize={9} radius={10} /></div>
                    <div style={{ flex: '1 1 260px' }}>
                      <div style={{ fontSize: 21, fontWeight: 600 }}>{b.movieTitle}</div>
                      <div style={{ fontSize: 15, color: '#6e6e73', marginTop: 6 }}>
                        {new Date(b.showTime).toLocaleString()} · {b.theaterName} · {b.screenName}
                      </div>
                      <div style={{ fontSize: 15, color: '#6e6e73', marginTop: 2 }}>
                        Seats {seatsText} · ${Number(b.totalAmount).toFixed(2)} · Ref: {b.bookingReference}
                      </div>
                    </div>
                    <div style={{ minWidth: 96 }}><span style={chip}>{b.status}</span></div>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <Link to="/confirmation" state={{ booking: b }} style={{ fontSize: 15, color: '#0066cc' }}>View ticket ›</Link>
                      {b.status === 'CONFIRMED' && (
                        <button type="button" onClick={() => handleCancel(b.id)} style={{ ...btnOutline, minHeight: 36, padding: '0 14px', fontSize: 13 }}>Cancel</button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop: 36 }}>
              <Link to="/movies" style={btnPrimary}>Book another movie</Link>
            </div>
          </>
        )}
      </section>
      <Footer />
    </div>
  );
}
