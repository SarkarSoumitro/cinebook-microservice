import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { MovieCard } from '../components/Poster';
import { catalogApi } from '../api/client';
import { FONT, pillBase, pillOn, pillOff } from '../components/styles';


export default function Movies() {
  const [g, setG] = useState('All');
  const [movies, setMovies] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    catalogApi.getMovies()
      .then((list) => { setMovies(Array.isArray(list) ? list : []); setStatus('ready'); })
      .catch(() => setStatus('error'));
  }, []);

  // Genre pills come from the movies that actually exist, so no movie is ever hidden by a missing pill.
  const GENRES = ['All', ...[...new Set(movies.map((m) => m.genre).filter(Boolean))].sort()];
  const visible = movies.filter((m) => g === 'All' || m.genre === g);

  return (
    <div className="page" style={{ minHeight: 1500, background: '#fff', color: '#1d1d1f', fontFamily: FONT }}>
      <Header active="movies" />
      <section className="c" style={{ paddingTop: 64 }}>
        <div style={{ textAlign: 'left' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 15, color: '#0066cc' }}>‹ Home</Link>
        </div>
        <h1 style={{ margin: 0, fontSize: 48, lineHeight: 1.08, fontWeight: 600, letterSpacing: '-.02em' }}>Movies</h1>
        <p style={{ margin: '12px 0 28px', fontSize: 19, color: '#6e6e73' }}>Everything playing at Cinebook. Filter by genre.</p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {GENRES.map((x) => (
            <button key={x} type="button" onClick={() => setG(x)} aria-pressed={g === x} style={{ ...pillBase, ...(g === x ? pillOn : pillOff) }}>{x}</button>
          ))}
        </div>
        <div style={{ margin: '28px 0', fontSize: 15, color: '#6e6e73' }}>
          {status === 'loading' ? 'Loading…' : `${visible.length} ${visible.length === 1 ? 'movie' : 'movies'}`}
        </div>
        {status === 'error' && <div style={{ marginBottom: 20, padding: '12px 16px', borderRadius: 12, background: '#fff1f0', color: '#cf1322' }}>Could not load movies. Please try again.</div>}
        {status === 'ready' && visible.length === 0 && <p style={{ color: '#6e6e73' }}>No movies to show{g !== 'All' ? ` in ${g}` : ''}.</p>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: '40px 24px' }}>
          {visible.map((m) => (
            <div key={m.id}><MovieCard movie={m} /></div>
          ))}
        </div>
      </section>
      <Footer />
    </div>
  );
}
