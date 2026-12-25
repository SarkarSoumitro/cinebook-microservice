import { Link } from 'react-router-dom';
import { movieById } from '../data/movies';

const SCENES = ['midnight-harbor', 'the-last-orchard', 'neon-drift', 'paper-moons', 'echoes-of-aster', 'salt-and-ember', 'quiet-frequency', 'hollow-summit'];
// Real movies have UUID ids, so pick one of the scenes deterministically from the id/title.
export function artFor(id = '') {
  if (SCENES.includes(id)) return id;
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return SCENES[h % SCENES.length];
}

// Exact SVG poster artwork from the prototype, one scene per movie.
export function PosterArt({ id }) {
  const svgStyle = { position: 'absolute', inset: 0, width: '100%', height: '100%' };
  const common = { viewBox: '0 0 200 300', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': true, style: svgStyle };
  switch (id) {
    case 'the-last-orchard':
      return (<svg {...common}><rect width="200" height="300" fill="#3b5b45" /><circle cx="140" cy="80" r="30" fill="#f4d58d" /><rect x="42" y="190" width="6" height="30" fill="#2e4a37" /><circle cx="45" cy="178" r="20" fill="#6f9a6f" /><rect x="97" y="190" width="6" height="30" fill="#2e4a37" /><circle cx="100" cy="178" r="20" fill="#6f9a6f" /><rect x="152" y="190" width="6" height="30" fill="#2e4a37" /><circle cx="155" cy="178" r="20" fill="#6f9a6f" /><path d="M0 215Q60 190 110 212T200 205V300H0Z" fill="#2e4a37" /><path d="M0 250Q70 228 130 248T200 242V300H0Z" fill="#244030" /></svg>);
    case 'neon-drift':
      return (<svg {...common}><rect width="200" height="300" fill="#2a1745" /><circle cx="100" cy="115" r="30" fill="none" stroke="#ff5db1" strokeWidth="3" /><circle cx="100" cy="115" r="50" fill="none" stroke="#ff5db1" strokeWidth="3" /><circle cx="100" cy="115" r="70" fill="none" stroke="#ff5db1" strokeWidth="3" /><path d="M0 215Q60 190 110 212T200 205V300H0Z" fill="#3b2062" /><path d="M0 250Q70 228 130 248T200 242V300H0Z" fill="#4a2a6b" /></svg>);
    case 'paper-moons':
      return (<svg {...common}><rect width="200" height="300" fill="#8a4b2d" /><circle cx="140" cy="80" r="30" fill="#f7d9a8" /><ellipse cx="60" cy="70" rx="34" ry="12" fill="#f4e4d0" /><ellipse cx="150" cy="120" rx="30" ry="10" fill="#f4e4d0" /><path d="M0 215Q60 190 110 212T200 205V300H0Z" fill="#a65f3d" /><path d="M0 250Q70 228 130 248T200 242V300H0Z" fill="#c47a52" /></svg>);
    case 'echoes-of-aster':
      return (<svg {...common}><rect width="200" height="300" fill="#234e5c" /><circle cx="140" cy="80" r="18" fill="#f6e27a" /><circle cx="30" cy="40" r="2" fill="#cfe8ef" /><circle cx="170" cy="60" r="2" fill="#cfe8ef" /><circle cx="60" cy="120" r="2" fill="#cfe8ef" /><circle cx="150" cy="30" r="2" fill="#cfe8ef" /><circle cx="120" cy="150" r="2" fill="#cfe8ef" /><ellipse cx="100" cy="100" rx="52" ry="12" fill="none" stroke="#cfe8ef" strokeWidth="3" /><path d="M0 215Q60 190 110 212T200 205V300H0Z" fill="#2d6173" /><path d="M0 250Q70 228 130 248T200 242V300H0Z" fill="#3a7a8f" /></svg>);
    case 'salt-and-ember':
      return (<svg {...common}><rect width="200" height="300" fill="#6b2531" /><path d="M100 60C130 100 140 130 100 170C60 130 70 100 100 60Z" fill="#ff9a3c" /><path d="M100 110C115 135 112 150 100 165C88 150 85 135 100 110Z" fill="#ffd166" /><path d="M0 215Q60 190 110 212T200 205V300H0Z" fill="#8a2f3d" /><path d="M0 250Q70 228 130 248T200 242V300H0Z" fill="#b13b3f" /></svg>);
    case 'quiet-frequency':
      return (<svg {...common}><rect width="200" height="300" fill="#2e2e30" /><circle cx="140" cy="80" r="30" fill="#ffffff" /><path d="M0 70Q50 48 100 70T200 70" fill="none" stroke="#ffffff" strokeWidth="2.5" /><path d="M0 95Q50 73 100 95T200 95" fill="none" stroke="#d2d2d7" strokeWidth="2.5" /><path d="M0 120Q50 98 100 120T200 120" fill="none" stroke="#ffffff" strokeWidth="2.5" /><path d="M0 145Q50 123 100 145T200 145" fill="none" stroke="#d2d2d7" strokeWidth="2.5" /><path d="M0 215Q60 190 110 212T200 205V300H0Z" fill="#3f3f42" /><path d="M0 250Q70 228 130 248T200 242V300H0Z" fill="#58585c" /></svg>);
    case 'hollow-summit':
      return (<svg {...common}><rect width="200" height="300" fill="#2f4b7a" /><circle cx="140" cy="80" r="30" fill="#ffd9a0" /><path d="M-10 230L70 110L130 200L160 150L215 230Z" fill="#e8eef7" /><path d="M70 110L90 140L60 140Z" fill="#ffd9a0" /><path d="M0 215Q60 190 110 212T200 205V300H0Z" fill="#3d5f96" /><path d="M0 250Q70 228 130 248T200 242V300H0Z" fill="#5d82b8" /></svg>);
    case 'midnight-harbor':
    default:
      return (<svg {...common}><rect width="200" height="300" fill="#1d2a44" /><circle cx="140" cy="80" r="30" fill="#f2e6c9" /><rect x="40" y="150" width="12" height="62" fill="#0f1830" /><path d="M37 150L46 132L55 150Z" fill="#0f1830" /><path d="M0 215Q60 190 110 212T200 205V300H0Z" fill="#26395e" /><path d="M0 250Q70 228 130 248T200 242V300H0Z" fill="#2f4a78" /></svg>);
  }
}

export function HeroArt({ bannerUrl }) {
  if (bannerUrl) {
    return <img src={bannerUrl} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />;
  }
  return (
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      <rect width="1200" height="520" fill="#1d2a44" />
      <circle cx="930" cy="170" r="95" fill="#f2e6c9" />
      <rect x="760" y="200" width="22" height="120" fill="#0f1830" />
      <path d="M752 200L771 160L790 200Z" fill="#0f1830" />
      <path d="M0 330Q300 290 600 330T1200 320V520H0Z" fill="#26395e" />
      <path d="M0 400Q300 365 600 400T1200 392V520H0Z" fill="#2f4a78" />
      <path d="M0 460Q300 435 600 460T1200 454V520H0Z" fill="#15213b" />
    </svg>
  );
}

// Poster card: uses Cloudinary posterUrl when available, otherwise falls back to SVG art.
export default function Poster({ id, title, posterUrl, titleFontSize = 20, radius = 18, showTitle = true, style }) {
  const movie = movieById(id);
  const displayTitle = title || movie.title;
  return (
    <div style={{ position: 'relative', aspectRatio: '2/3', borderRadius: radius, overflow: 'hidden', background: '#1d2a44', ...style }}>
      {posterUrl ? (
        <img src={posterUrl} alt={displayTitle} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <PosterArt id={artFor(id)} />
      )}
      {showTitle && !posterUrl && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '14px 16px', background: 'rgba(0,0,0,.55)', color: '#fff', fontSize: titleFontSize, fontWeight: 600, lineHeight: 1.15, letterSpacing: '-.01em' }}>{displayTitle}</div>
      )}
    </div>
  );
}

export function MovieCard({ movie, subline }) {
  const runtime = movie.runtime || (movie.durationMinutes ? `${Math.floor(movie.durationMinutes / 60)}h ${movie.durationMinutes % 60}m` : '');
  const cert = movie.cert || movie.censorRating || '';
  return (
    <Link to={`/movie/${movie.id}`} state={{ movie }} style={{ display: 'block', color: 'inherit' }}>
      <Poster id={movie.id} title={movie.title} posterUrl={movie.posterUrl} />
      <div style={{ fontSize: 17, fontWeight: 600, marginTop: 12 }}>{movie.title}</div>
      <div style={{ fontSize: 14, color: '#6e6e73', marginTop: 4 }}>{subline || `${movie.genre} · ${runtime}`}</div>
      {(movie.rating || cert) && <div style={{ fontSize: 14, color: '#1d1d1f', marginTop: 4 }}>{[movie.rating ? `★ ${movie.rating}` : null, cert].filter(Boolean).join(' · ')}</div>}
    </Link>
  );
}
