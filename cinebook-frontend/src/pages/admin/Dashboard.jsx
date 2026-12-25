import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/AdminLayout';
import Poster from '../../components/Poster';
import { authApi, bookingApi, catalogApi } from '../../api/client';
import { btnPrimary, btnOutline } from '../../components/styles';

const money = (x) => '$' + Number(x || 0).toFixed(2);

// All figures are derived live from the backend:
//   movies (incl. archived)  GET /api/movies/all
//   shows + screens          GET /api/shows, GET /api/shows/screens
//   per-show sold seats      GET /api/shows/{id}/seats/availability
//   bookings                 GET /api/bookings/admin
//   users                    GET /api/auth/users
export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [shows, setShows] = useState([]);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const [moviesRes, showsRes, screensRes, bookingsRes, usersRes] = await Promise.allSettled([
        catalogApi.getAdminMovies(),
        catalogApi.getShows(),
        catalogApi.getScreens(),
        bookingApi.getAllBookings(),
        authApi.getUsers(),
      ]);
      if (cancelled) return;

      const movies = moviesRes.status === 'fulfilled' ? moviesRes.value : [];
      const allShows = showsRes.status === 'fulfilled' ? showsRes.value : [];
      const screens = screensRes.status === 'fulfilled' ? screensRes.value : [];
      const bookings = bookingsRes.status === 'fulfilled' ? bookingsRes.value : [];
      const users = usersRes.status === 'fulfilled' ? usersRes.value : [];

      if (moviesRes.status === 'rejected') {
        setError(moviesRes.reason.message || 'Could not load dashboard data');
      }

      const scheduled = allShows
        .filter((s) => s.status === 'SCHEDULED')
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
      const confirmed = bookings.filter((b) => b.status === 'CONFIRMED');
      const revenue = confirmed.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

      setStats([
        ['Movies listed', String(movies.filter((m) => m.active).length), `${movies.filter((m) => !m.active).length} archived`],
        ['Shows scheduled', String(scheduled.length), 'Upcoming showtimes'],
        ['Bookings', String(bookings.length), `${confirmed.length} confirmed`],
        ['Confirmed revenue', money(revenue), `${users.length} registered users`],
      ]);
      setRecent(bookings.slice(0, 5));

      const posterById = new Map(movies.map((m) => [m.id, m.posterUrl]));
      const seatsByScreen = new Map(screens.map((s) => [`${s.theaterName}::${s.name}`, s.totalSeats]));

      const enriched = await Promise.all(scheduled.slice(0, 5).map(async (show) => {
        const total = seatsByScreen.get(`${show.theaterName}::${show.screenName}`) || 0;
        let sold = 0;
        try {
          const availability = await bookingApi.getSeatAvailability(show.id);
          sold = (availability.bookedSeatIds || []).length;
        } catch { /* occupancy is best-effort */ }
        return {
          ...show,
          posterUrl: posterById.get(show.movieId) || null,
          sold,
          total,
          pct: total ? Math.round((sold / total) * 100) : 0,
        };
      }));
      if (!cancelled) setShows(enriched);
    }

    load();
    return () => { cancelled = true; };
  }, []);

  const today = new Date().toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <AdminLayout active="Dashboard" minHeight={1100}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap', marginBottom: 32 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 40, fontWeight: 600, letterSpacing: '-.02em' }}>Dashboard</h1>
          <div style={{ fontSize: 17, color: '#6e6e73', marginTop: 8 }}>{today} · Live data from the backend services</div>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link to="/admin/movies/new" style={btnPrimary}>Add movie</Link>
          <Link to="/admin/showtimes" style={btnOutline}>Schedule show</Link>
        </div>
      </div>

      {error && <div style={{ marginBottom: 20, padding: '12px 16px', borderRadius: 12, background: '#fff1f0', color: '#cf1322' }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 20 }}>
        {(stats || [['Movies listed', '...', ''], ['Shows scheduled', '...', ''], ['Bookings', '...', ''], ['Confirmed revenue', '...', '']]).map(([label, value, note]) => (
          <div key={label} style={{ background: '#f5f5f7', borderRadius: 20, padding: 24 }}>
            <div style={{ fontSize: 14, color: '#6e6e73' }}>{label}</div>
            <div style={{ fontSize: 36, fontWeight: 600, letterSpacing: '-.01em', marginTop: 8 }}>{value}</div>
            <div style={{ fontSize: 13, color: '#6e6e73', marginTop: 6 }}>{note}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 40, flexWrap: 'wrap', marginTop: 48 }}>
        <section style={{ flex: '1 1 400px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 600 }}>Upcoming shows</h2>
            <Link to="/admin/showtimes" style={{ color: '#0066cc', fontSize: 15 }}>Manage ›</Link>
          </div>
          {shows.length === 0 && <div style={{ color: '#6e6e73', fontSize: 15, padding: '16px 0' }}>No upcoming shows.</div>}
          {shows.map((show) => (
            <div key={show.id} style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '16px 0', borderTop: '1px solid #e8e8ed' }}>
              <div style={{ position: 'relative', width: 44, height: 64, borderRadius: 8, overflow: 'hidden', flex: 'none' }}>
                <Poster id={show.movieId} title={show.movieTitle} posterUrl={show.posterUrl} titleFontSize={7} radius={8} showTitle={false} />
              </div>
              <div style={{ flex: '1 1 140px' }}>
                <div style={{ fontSize: 17, fontWeight: 600 }}>{show.movieTitle}</div>
                <div style={{ fontSize: 14, color: '#6e6e73', marginTop: 2 }}>
                  {show.theaterName} · {show.screenName} · {new Date(show.startTime).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                </div>
              </div>
              <div style={{ flex: '0 0 140px' }}>
                <div style={{ fontSize: 13, color: '#6e6e73', marginBottom: 6 }}>{show.sold}/{show.total} sold · {Math.max(show.total - show.sold, 0)} left</div>
                <div style={{ height: 8, borderRadius: 4, background: '#e8e8ed', minWidth: 80 }}>
                  <div style={{ width: `${show.pct}%`, height: 8, borderRadius: 4, background: '#0066cc' }} />
                </div>
              </div>
            </div>
          ))}
        </section>

        <section style={{ flex: '1 1 340px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 600 }}>Recent bookings</h2>
            <Link to="/admin/bookings" style={{ color: '#0066cc', fontSize: 15 }}>View all ›</Link>
          </div>
          {recent.length === 0 && <div style={{ color: '#6e6e73', fontSize: 15, padding: '14px 0' }}>No bookings yet.</div>}
          {recent.map((b) => (
            <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '14px 0', borderTop: '1px solid #e8e8ed', fontSize: 15 }}>
              <div>
                <div style={{ fontWeight: 600 }}>{b.userEmail}</div>
                <div style={{ color: '#6e6e73', fontSize: 13, marginTop: 2 }}>
                  {b.movieTitle} · {(b.bookingSeats || []).map((s) => `${s.seatRow}${s.seatNumber}`).join(', ')}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div>{money(b.totalAmount)}</div>
                <div style={{ color: '#6e6e73', fontSize: 13, marginTop: 2 }}>{b.bookingReference}</div>
              </div>
            </div>
          ))}
        </section>
      </div>
    </AdminLayout>
  );
}
