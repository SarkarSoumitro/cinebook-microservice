import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { catalogApi } from '../api/client';
import { FONT } from '../components/styles';

const dayKey = (d) => d.toLocaleDateString('en-CA');

export default function ShowtimesPage() {
  const [shows, setShows] = useState([]);
  const [movies, setMovies] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error

  useEffect(() => {
    Promise.all([catalogApi.getShows(), catalogApi.getMovies()])
      .then(([showList, movieList]) => {
        setShows(Array.isArray(showList) ? showList : []);
        setMovies(Array.isArray(movieList) ? movieList : []);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  const now = new Date();
  const movieById = Object.fromEntries(movies.map((m) => [m.id, m]));
  // Only upcoming, not cancelled, and only for movies that are still listed.
  const upcoming = shows
    .filter((s) => s.status !== 'CANCELLED' && new Date(s.startTime) >= now && movieById[s.movieId])
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

  const byMovie = upcoming.reduce((acc, s) => {
    (acc[s.movieId] = acc[s.movieId] || []).push(s);
    return acc;
  }, {});

  return (
    <div className="page" style={{ minHeight: 900, background: '#fff', color: '#1d1d1f', fontFamily: FONT }}>
      <Header active="showtimes" />
      <section className="c" style={{ paddingTop: 64 }}>
        <div style={{ textAlign: 'left' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 15, color: '#0066cc' }}>‹ Home</Link>
        </div>
        <h1 style={{ margin: 0, fontSize: 48, lineHeight: 1.08, fontWeight: 600, letterSpacing: '-.02em' }}>Showtimes</h1>
        <p style={{ margin: '12px 0 28px', fontSize: 19, color: '#6e6e73' }}>Pick a showing to choose your seats.</p>

        {status === 'loading' && <p style={{ color: '#6e6e73' }}>Loading showtimes…</p>}
        {status === 'error' && <div style={{ padding: '12px 16px', borderRadius: 12, background: '#fff1f0', color: '#cf1322' }}>Could not load showtimes. Please try again.</div>}
        {status === 'ready' && Object.keys(byMovie).length === 0 && (
          <div style={{ background: '#f5f5f7', borderRadius: 20, padding: 28, color: '#6e6e73' }}>No upcoming showtimes right now. Check back soon.</div>
        )}

        {Object.entries(byMovie).map(([movieId, list]) => {
          const movie = movieById[movieId];
          return (
            <div key={movieId} style={{ border: '1px solid #e8e8ed', borderRadius: 20, padding: '24px 28px', marginBottom: 20 }}>
              <Link to={`/movie/${movieId}`} state={{ movie }} style={{ fontSize: 24, fontWeight: 600, color: '#1d1d1f' }}>{movie.title}</Link>
              <div style={{ fontSize: 14, color: '#6e6e73', marginTop: 4 }}>{[movie.genre, movie.censorRating].filter(Boolean).join(' · ')}</div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 16 }}>
                {list.map((s) => {
                  const dt = new Date(s.startTime);
                  const when = dt.toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                  return (
                    <Link
                      key={s.id}
                      to={`/seats?showId=${s.id}`}
                      state={{ show: s, movie }}
                      title={dayKey(dt)}
                      style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', padding: '0 20px', border: '1px solid #86868b', borderRadius: 980, fontSize: 15, color: '#1d1d1f' }}
                    >
                      {when} · {s.theaterName} · {s.screenName} · ${Number(s.basePrice).toFixed(0)}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>
      <Footer />
    </div>
  );
}
