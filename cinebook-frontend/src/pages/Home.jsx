import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { HeroArt, MovieCard } from '../components/Poster';
import { catalogApi } from '../api/client';
import { FONT, btnPrimary, btnOutlineTransparent } from '../components/styles';

const sectionHead = (title, href, linkLabel) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', margin: '0 0 24px' }}>
    <h2 style={{ margin: 0, fontSize: 32, fontWeight: 600, letterSpacing: '-.01em' }}>{title}</h2>
    {href && <Link to={href} style={{ fontSize: 17, color: '#0066cc' }}>{linkLabel}</Link>}
  </div>
);
const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: '40px 24px' };

export default function Home() {
  const [backendMovies, setBackendMovies] = useState([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    catalogApi.getMovies()
      .then((items) => setBackendMovies(Array.isArray(items) ? items : []))
      .catch(() => setBackendMovies([]))
      .finally(() => setLoaded(true));
  }, []);

  // Coming soon = listed movies whose release date is still in the future.
  const today = new Date().toLocaleDateString('en-CA');
  const isUpcoming = (movie) => Boolean(movie.releaseDate) && movie.releaseDate > today;
  const nowShowing = backendMovies.filter((movie) => !isUpcoming(movie)).slice(0, 8);
  const comingSoon = backendMovies.filter(isUpcoming).slice(0, 4);
  // Hero = first movie that has a banner, otherwise the first now-showing movie.
  const featured = nowShowing.find((m) => m.bannerUrl) || nowShowing[0];
  const heroRuntime = featured?.runtime || (featured?.durationMinutes ? `${Math.floor(featured.durationMinutes / 60)}h ${String(featured.durationMinutes % 60).padStart(2, '0')}m` : '');
  const heroMeta = [featured?.genre, heroRuntime, featured?.cert || featured?.censorRating, featured?.rating ? `★ ${featured.rating}` : null].filter(Boolean).join(' · ');
  const heroTo = featured ? `/movie/${featured.id}` : '/movies';
  return (
    <div className="page" style={{ minHeight: 2650, background: '#fff', color: '#1d1d1f', fontFamily: FONT }}>
      <Header active={null} />

      <section className="c" style={{ paddingTop: 32 }}>
        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 28, minHeight: 520, background: '#1d2a44' }}>
          <HeroArt bannerUrl={featured?.bannerUrl} />
          {featured?.bannerUrl && <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(10,16,30,.85) 0%, rgba(10,16,30,.55) 45%, rgba(10,16,30,.1) 100%)' }} />}
          <div style={{ position: 'relative', padding: '72px 56px', maxWidth: 560, color: '#fff' }}>
            <div style={{ fontSize: 15, color: '#cfd8ea' }}>Now showing · Featured</div>
            <h1 style={{ margin: '12px 0 0', fontSize: 64, lineHeight: 1.04, fontWeight: 600, letterSpacing: '-.02em' }}>{featured?.title || 'Welcome to Cinebook'}</h1>
            <div style={{ marginTop: 16, fontSize: 17, color: '#cfd8ea' }}>{heroMeta}</div>
            <p style={{ margin: '20px 0 32px', fontSize: 19, lineHeight: 1.5, color: '#e8edf7' }}>{featured ? (featured.description || 'Now showing at Cinebook.') : 'Find a movie, pick your seats and book in a few taps.'}</p>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              <Link to={heroTo} state={featured ? { movie: featured } : undefined} style={btnPrimary}>{featured ? 'Book tickets' : 'Browse movies'}</Link>
              {featured && <Link to={heroTo} state={{ movie: featured }} style={btnOutlineTransparent}>View details</Link>}
            </div>
          </div>
        </div>
      </section>

      <section className="c" style={{ marginTop: 88 }}>
        {sectionHead('Now showing', '/movies', 'See all ›')}
        <div style={grid}>
          {nowShowing.map((m) => <MovieCard key={m.id} movie={m} />)}
        </div>
        {loaded && nowShowing.length === 0 && <p style={{ color: '#6e6e73' }}>No movies are showing right now. Check back soon.</p>}
      </section>

      <section className="c" style={{ marginTop: 88 }}>
        <div id="soon" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', margin: '0 0 24px' }}>
          <h2 style={{ margin: 0, fontSize: 32, fontWeight: 600, letterSpacing: '-.01em' }}>Coming soon</h2>
        </div>
        <div style={grid}>
          {comingSoon.map((m) => <MovieCard key={m.id} movie={m} subline={`Opens ${new Date(m.releaseDate + 'T00:00').toLocaleDateString([], { month: 'short', day: 'numeric' })}`} />)}
        </div>
        {loaded && comingSoon.length === 0 && <p style={{ color: '#6e6e73' }}>No upcoming releases announced yet.</p>}
      </section>

      <section className="c" style={{ marginTop: 88 }}>
        <div style={{ background: '#1d1d1f', color: '#fff', borderRadius: 28, padding: 56, display: 'flex', gap: 32, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ maxWidth: 560 }}>
            <div style={{ fontSize: 14, color: '#a1a1a6' }}>Tuesday offer</div>
            <div style={{ fontSize: 40, fontWeight: 600, lineHeight: 1.1, marginTop: 8, letterSpacing: '-.01em' }}>Bring a friend. Pay for one ticket.</div>
            <p style={{ fontSize: 17, lineHeight: 1.5, color: '#d2d2d7', margin: '16px 0 0' }}>Two seats, one price on every Tuesday showing. Demo offer.</p>
          </div>
          <Link to="/movies" style={btnPrimary}>See Tuesday shows</Link>
        </div>
      </section>

      <section className="c" style={{ marginTop: 88 }}>
        {sectionHead('How it works')}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 24 }}>
          {[
            ['Step 1', 'Choose', 'Find a movie and a showtime that suits you.', 'Browse movies ›', '/movies'],
            ['Step 2', 'Select', 'Pick seats from a simple hall map.', 'See showtimes ›', '/showtimes'],
            ['Step 3', 'Pay', 'Check out securely and get your ticket instantly.', 'My bookings ›', '/bookings'],
          ].map(([step, title, text, cta, href]) => (
            <Link key={step} to={href} style={{ display: 'block', background: '#f5f5f7', borderRadius: 24, padding: '36px 32px', color: 'inherit' }}>
              <div style={{ fontSize: 14, color: '#6e6e73' }}>{step}</div>
              <div style={{ fontSize: 28, fontWeight: 600, marginTop: 8 }}>{title}</div>
              <p style={{ margin: '12px 0 16px', fontSize: 17, lineHeight: 1.45, color: '#6e6e73' }}>{text}</p>
              <span style={{ color: '#0066cc', fontSize: 17 }}>{cta}</span>
            </Link>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
}
