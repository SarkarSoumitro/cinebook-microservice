import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { stayOnPageScroll } from '../components/nav';
import Header from '../components/Header';
import Footer from '../components/Footer';
import Poster, { HeroArt, MovieCard } from '../components/Poster';
import { catalogApi, toYoutubeEmbedUrl } from '../api/client';
import { FONT, chip, btnOutline } from '../components/styles';

export default function MovieDetail() {
  const { id } = useParams();
  const loc = useLocation();
  const [movie, setMovie] = useState(loc.state?.movie || null);
  const [state, setState] = useState(loc.state?.movie ? 'ready' : 'loading'); // loading | ready | missing
  const [related, setRelated] = useState([]);
  const [shows, setShows] = useState([]);
  const [tr, setTr] = useState(false);

  useEffect(() => {
    setShows([]);
    catalogApi.getMovie(id)
      .then((m) => { if (m) { setMovie(m); setState('ready'); } else setState('missing'); })
      .catch(() => setState('missing'));
    catalogApi.getShows(id)
      .then((list) => { if (Array.isArray(list)) setShows(list.filter((s) => s.status !== 'CANCELLED')); })
      .catch(() => {});
    catalogApi.getMovies()
      .then((list) => setRelated((Array.isArray(list) ? list : []).filter((m) => m.id !== id).slice(0, 4)))
      .catch(() => {});
  }, [id]);

  if (state !== 'ready' || !movie) {
    return (
      <div className="page" style={{ minHeight: 700, background: '#fff', color: '#1d1d1f', fontFamily: FONT }}>
        <Header active="movies" />
        <section className="c" style={{ paddingTop: 96, textAlign: 'center' }}>
          <h1 style={{ margin: 0, fontSize: 40, fontWeight: 600 }}>{state === 'loading' ? 'Loading…' : 'Movie not found'}</h1>
          {state === 'missing' && <p style={{ margin: '16px 0 28px', fontSize: 19, color: '#6e6e73' }}>This movie is no longer available.</p>}
          {state === 'missing' && <Link to="/movies" style={btnOutline}>Browse movies</Link>}
        </section>
        <Footer />
      </div>
    );
  }

  const runtime = movie.runtime || (movie.durationMinutes ? `${Math.floor(movie.durationMinutes / 60)}h ${movie.durationMinutes % 60}m` : '');
  const cert = movie.cert || movie.censorRating || '';
  const embedUrl = toYoutubeEmbedUrl(movie.trailerUrl);

  // Group shows by theaterName
  const byTheater = shows.reduce((acc, s) => {
    (acc[s.theaterName] = acc[s.theaterName] || []).push(s);
    return acc;
  }, {});

  return (
    <div className="page" style={{ minHeight: 2000, background: '#fff', color: '#1d1d1f', fontFamily: FONT }}>
      <Header active="movies" />

      <section className="c" style={{ paddingTop: 32 }}>
        <Link to="/movies" style={{ fontSize: 15 }}>‹ All movies</Link>
        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 28, height: 320, marginTop: 16, background: '#1d2a44' }}>
          <HeroArt bannerUrl={movie.bannerUrl} />
        </div>
        <div style={{ display: 'flex', gap: 56, flexWrap: 'wrap', marginTop: -120, position: 'relative', padding: '0 32px' }}>
          <div style={{ flex: '0 0 240px', maxWidth: '100%', boxShadow: '0 12px 40px rgba(0,0,0,.25)', borderRadius: 18, alignSelf: 'flex-start' }}>
            <Poster id={movie.id} title={movie.title} posterUrl={movie.posterUrl} titleFontSize={24} />
          </div>
          <div style={{ flex: '1 1 380px', paddingTop: 136 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[movie.genre, runtime, cert, movie.language].filter(Boolean).map((t) => <span key={t} style={chip}>{t}</span>)}
            </div>
            <h1 style={{ margin: '16px 0 0', fontSize: 56, lineHeight: 1.08, fontWeight: 600, letterSpacing: '-.02em' }}>{movie.title}</h1>
            {movie.rating && <div style={{ marginTop: 12, fontSize: 19 }}>★ {movie.rating}</div>}
            <p style={{ margin: '20px 0 0', fontSize: 19, lineHeight: 1.55, color: '#424245', maxWidth: 620 }}>{movie.description || 'Experience this film on the big screen at Cinebook.'}</p>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 28 }}>
              <Link to="#showtimes" onClick={stayOnPageScroll(loc.pathname, '#showtimes')} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 24px', borderRadius: 980, fontSize: 17, background: '#0066cc', color: '#fff' }}>Book tickets</Link>
              <button type="button" onClick={() => setTr(!tr)} style={btnOutline}>{tr ? 'Hide trailer' : 'Watch trailer'}</button>
            </div>
          </div>
        </div>
        {tr && (
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 24, aspectRatio: '16/9', marginTop: 40, background: '#0f1830' }}>
            {embedUrl ? (
              <iframe
                title={`${movie.title} trailer`}
                src={embedUrl}
                style={{ width: '100%', height: '100%', border: 0 }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                No trailer URL set for this movie.
              </div>
            )}
          </div>
        )}
      </section>

      <section id="showtimes" className="c" style={{ marginTop: 72 }}>
        <h2 style={{ margin: '0 0 24px', fontSize: 32, fontWeight: 600, letterSpacing: '-.01em' }}>Showtimes</h2>
        {Object.keys(byTheater).length === 0 ? (
          <div style={{ background: '#f5f5f7', borderRadius: 20, padding: 28, color: '#6e6e73' }}>
            No scheduled showtimes found for this movie yet.
          </div>
        ) : (
          Object.entries(byTheater).map(([theaterName, theaterShows]) => (
            <div key={theaterName} style={{ background: '#fff', border: '1px solid #e8e8ed', borderRadius: 20, padding: '24px 28px', marginBottom: 20 }}>
              <div style={{ fontSize: 21, fontWeight: 600 }}>{theaterName}</div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 16 }}>
                {theaterShows.map((s) => {
                  const dt = new Date(s.startTime);
                  const timeStr = dt.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                  return (
                    <Link
                      key={s.id}
                      to={`/seats?showId=${s.id}`}
                      state={{ show: s, movie }}
                      style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', padding: '0 20px', border: '1px solid #86868b', borderRadius: 980, fontSize: 15, color: '#1d1d1f' }}
                    >
                      {s.screenName} · {timeStr} · ${Number(s.basePrice).toFixed(0)}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </section>

      <section className="c" style={{ marginTop: 72 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', margin: '0 0 24px' }}>
          <h2 style={{ margin: 0, fontSize: 32, fontWeight: 600, letterSpacing: '-.01em' }}>You may also like</h2>
          <Link to="/movies" style={{ fontSize: 17, color: '#0066cc' }}>See all ›</Link>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: '40px 24px' }}>
          {related.map((m) => <MovieCard key={m.id} movie={m} />)}
        </div>
        {related.length === 0 && <p style={{ color: '#6e6e73' }}>No other movies to show yet.</p>}
      </section>

      <Footer />
    </div>
  );
}
