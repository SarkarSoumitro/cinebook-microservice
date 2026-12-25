import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import Poster from '../components/Poster';
import { bookingApi, catalogApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { FONT, btnPrimary } from '../components/styles';

const money = (x) => '$' + Number(x).toFixed(2);

export function OrderSummary({ show, movie, seatText, countText, sub, total, ctaLabel, onCta, ctaTo, loading }) {
  return (
    <div style={{ flex: '0 0 340px', maxWidth: '100%', background: '#f5f5f7', borderRadius: 24, padding: 28, boxSizing: 'border-box', alignSelf: 'flex-start' }}>
      <div style={{ display: 'flex', gap: 16 }}>
        <div style={{ width: 72, flex: 'none' }}>
          <Poster id={movie?.id || 'midnight-harbor'} title={show?.movieTitle || movie?.title} posterUrl={movie?.posterUrl} titleFontSize={9} radius={10} />
        </div>
        <div>
          <div style={{ fontSize: 19, fontWeight: 600 }}>{show?.movieTitle || movie?.title || 'Midnight Harbor'}</div>
          <div style={{ fontSize: 14, color: '#6e6e73', marginTop: 4 }}>
            {show ? `${new Date(show.startTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}` : 'Today · 8:00 PM'}
            <br />
            {show ? `${show.theaterName} · ${show.screenName}` : 'Cinebook Downtown · Hall 1'}
          </div>
        </div>
      </div>
      <div style={{ borderTop: '1px solid #d2d2d7', margin: '20px 0 4px' }} />
      <div style={{ fontSize: 14, color: '#6e6e73', marginTop: 14 }}>Seats</div>
      <div style={{ fontSize: 17, marginTop: 4 }}>{seatText}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, color: '#424245', marginTop: 12 }}><span>{countText}</span><span>{sub}</span></div>
      <div style={{ borderTop: '1px solid #d2d2d7', marginTop: 16 }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 19, fontWeight: 600, marginTop: 12 }}><span>Total</span><span>{total}</span></div>
      <div style={{ marginTop: 24 }}>
        {onCta ? (
          <button type="button" disabled={loading} onClick={onCta} style={{ ...btnPrimary, width: '100%', opacity: loading ? 0.6 : 1 }}>
            {loading ? 'Processing...' : ctaLabel}
          </button>
        ) : (
          <Link to={ctaTo || '/checkout'} style={{ ...btnPrimary, width: '100%' }}>{ctaLabel}</Link>
        )}
      </div>
    </div>
  );
}

export default function Seats() {
  const [params] = useSearchParams();
  const loc = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const showId = params.get('showId') || loc.state?.show?.id || '';

  const [show, setShow] = useState(loc.state?.show || null);
  const [seats, setSeats] = useState([]);
  const [takenIds, setTakenIds] = useState(new Set());
  const [selected, setSelected] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!showId) return undefined;
    if (!show) {
      catalogApi.getShows().then((all) => {
        const found = all.find((s) => s.id === showId);
        if (found) setShow(found);
      }).catch(() => {});
    }
    catalogApi.getShowSeats(showId)
      .then((list) => setSeats(list))
      .catch(() => setError('Could not load seats for this show.'));

    const refreshAvailability = () => {
      bookingApi.getSeatAvailability(showId)
        .then((res) => setTakenIds(new Set(res.bookedSeatIds || [])))
        .catch(() => {});
    };
    refreshAvailability();
    const poll = window.setInterval(refreshAvailability, 2000);
    return () => window.clearInterval(poll);
  }, [showId, show]);

  if (!showId) return <Navigate to="/showtimes" replace />;

  const rows = [...new Set(seats.map((s) => s.seatRow))].sort();
  const selectedSeats = seats.filter((s) => selected.includes(s.id));
  const sub = selectedSeats.reduce((sum, s) => sum + Number(s.price), 0);
  const seatText = selectedSeats.length
    ? selectedSeats.map((s) => `${s.seatRow}${s.seatNumber}`).sort().join(', ')
    : 'No seats selected';

  async function handleContinue() {
    if (!selected.length) {
      setError('Please select at least one seat.');
      return;
    }
    if (!user) {
      navigate('/signin', { state: { from: `/seats?showId=${showId}` } });
      return;
    }
    setError('');
    setLoading(true);
    try {
      await bookingApi.lockSeats(showId, selected);
      navigate('/checkout', { state: { showId, show, movie: loc.state?.movie, selectedSeats } });
    } catch (err) {
      setError(err.message || 'Could not lock selected seats.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page" style={{ minHeight: 1100, background: '#fff', color: '#1d1d1f', fontFamily: FONT }}>
      <Header active="movies" />
      <section className="c" style={{ paddingTop: 48 }}>
        <Link to="/movies" style={{ fontSize: 15 }}>‹ Movies</Link>
        <div style={{ marginTop: 12 }}>
          <h1 style={{ margin: 0, fontSize: 48, lineHeight: 1.08, fontWeight: 600, letterSpacing: '-.02em' }}>Select your seats</h1>
        </div>
        <div style={{ marginTop: 10, fontSize: 17, color: '#6e6e73' }}>
          {show ? `${show.movieTitle} · ${show.theaterName} · ${show.screenName}` : 'Loading show...'}
        </div>
        {error && (
          <div style={{ marginTop: 16, padding: '12px 16px', borderRadius: 12, background: '#fff1f0', color: '#cf1322', fontSize: 14 }}>{error}</div>
        )}
        <div style={{ display: 'flex', gap: 48, flexWrap: 'wrap', marginTop: 40 }}>
          <div style={{ flex: '1 1 560px', overflowX: 'auto' }}>
            <div style={{ height: 6, borderRadius: 6, background: '#d2d2d7', maxWidth: 460, margin: '0 auto 12px' }} />
            <div style={{ textAlign: 'center', fontSize: 13, color: '#6e6e73', marginBottom: 28 }}>Screen</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 540 }}>
              {rows.map((r) => {
                const rowSeats = seats.filter((s) => s.seatRow === r).sort((a, b) => a.seatNumber - b.seatNumber);
                return (
                  <div key={r} style={{ display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ width: 20, fontSize: 13, color: '#6e6e73' }}>{r}</span>
                    {rowSeats.map((s) => {
                      const taken = takenIds.has(s.id);
                      const on = selected.includes(s.id);
                      return (
                        <button key={s.id} type="button"
                          onClick={() => {
                            if (taken) return;
                            setSelected(on ? selected.filter((x) => x !== s.id) : selected.concat(s.id));
                          }}
                          aria-label={`Seat ${s.seatRow}${s.seatNumber}`}
                          disabled={taken}
                          style={{
                            width: 44, height: 44, padding: 0, borderRadius: 10, boxSizing: 'border-box',
                            ...(taken ? { background: '#d2d2d7', border: '1px solid #d2d2d7', cursor: 'not-allowed' }
                              : on ? { background: '#0066cc', border: '1px solid #0066cc', color: '#fff' }
                              : { background: '#fff', border: '1px solid #86868b', color: '#1d1d1f' }),
                            ...(s.seatNumber === 6 ? { marginLeft: 20 } : {}),
                          }}
                        >
                          {s.seatNumber}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: 24, justifyContent: 'center', flexWrap: 'wrap', marginTop: 32, fontSize: 14, color: '#6e6e73' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span style={{ width: 16, height: 16, borderRadius: 5, boxSizing: 'border-box', border: '1px solid #86868b' }} />Available</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span style={{ width: 16, height: 16, borderRadius: 5, boxSizing: 'border-box', background: '#0066cc' }} />Selected</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span style={{ width: 16, height: 16, borderRadius: 5, boxSizing: 'border-box', background: '#d2d2d7' }} />Taken</span>
            </div>
          </div>
          <OrderSummary
            show={show}
            movie={loc.state?.movie}
            seatText={seatText}
            countText={`${selectedSeats.length} ${selectedSeats.length === 1 ? 'ticket' : 'tickets'}`}
            sub={money(sub)}
            total={money(sub)}
            ctaLabel="Continue to checkout"
            onCta={handleContinue}
            loading={loading}
          />
        </div>
      </section>
      <Footer />
    </div>
  );
}
