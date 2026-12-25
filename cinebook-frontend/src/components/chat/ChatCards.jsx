import { Link } from 'react-router-dom';
import Poster from '../Poster';

const money = (v) => (v == null || v === '' ? null : `$${Number(v).toFixed(2)}`);

function when(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value || '';
  return d.toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function runtime(min) {
  return min ? `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}m` : null;
}

const card = { display: 'flex', gap: 12, padding: 12, border: '1px solid #e8e8ed', borderRadius: 16, background: '#fff', color: '#1d1d1f', textAlign: 'left' };
const title = { fontSize: 15, fontWeight: 600, lineHeight: 1.25 };
const meta = { fontSize: 13, color: '#6e6e73', marginTop: 3 };
const cta = { display: 'inline-flex', alignItems: 'center', minHeight: 36, padding: '0 16px', borderRadius: 980, fontSize: 14, background: '#0066cc', color: '#fff', marginTop: 10 };
const statusColor = { CONFIRMED: '#1a7f37', PENDING: '#9a6700', CANCELLED: '#cf1322', FAILED: '#cf1322', EXPIRED: '#6e6e73' };

function Actions({ actions, onNavigate }) {
  return (actions || []).map((a) => (
    <Link key={a.to} to={a.to} onClick={onNavigate} style={cta}>{a.label}</Link>
  ));
}

function MovieCard({ card: c, onNavigate }) {
  const d = c.data;
  const bits = [d.genre, runtime(d.durationMinutes), d.certificate].filter(Boolean).join(' · ');
  return (
    <div style={card}>
      <div style={{ flex: '0 0 64px' }}>
        <Poster id={d.movieId} title={d.title} posterUrl={d.posterUrl} showTitle={false} radius={10} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={title}>{d.title}</div>
        <div style={meta}>{bits}</div>
        <div style={meta}>{d.rating ? `★ ${d.rating}` : ''}{d.rating && money(d.ticketPrice) ? ' · ' : ''}{money(d.ticketPrice) ? `${money(d.ticketPrice)} / ticket` : ''}</div>
        <Actions actions={c.actions} onNavigate={onNavigate} />
      </div>
    </div>
  );
}

function ShowtimeCard({ card: c, onNavigate }) {
  const d = c.data;
  return (
    <div style={{ ...card, flexDirection: 'column', gap: 0 }}>
      <div style={title}>{d.movieTitle}</div>
      <div style={meta}>{d.theater} · {d.screen}</div>
      <div style={{ ...meta, color: '#1d1d1f' }}>{when(d.startTime)} · {money(d.price)}</div>
      <div><Actions actions={c.actions} onNavigate={onNavigate} /></div>
    </div>
  );
}

function BookingCard({ card: c, onNavigate }) {
  const d = c.data;
  return (
    <div style={{ ...card, flexDirection: 'column', gap: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <div style={title}>{d.movieTitle}</div>
        <div style={{ fontSize: 12, fontWeight: 600, color: statusColor[d.status] || '#6e6e73' }}>{d.status}</div>
      </div>
      <div style={meta}>{d.theater} · {when(d.showTime)}</div>
      <div style={meta}>Ref {d.reference} · {money(d.total)}</div>
      <div><Actions actions={c.actions} onNavigate={onNavigate} /></div>
    </div>
  );
}

export default function ChatCards({ cards, onNavigate }) {
  if (!cards?.length) return null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
      {cards.map((c, i) => {
        const key = `${c.type}-${i}`;
        if (c.type === 'movie') return <MovieCard key={key} card={c} onNavigate={onNavigate} />;
        if (c.type === 'showtime') return <ShowtimeCard key={key} card={c} onNavigate={onNavigate} />;
        if (c.type === 'booking') return <BookingCard key={key} card={c} onNavigate={onNavigate} />;
        return null;
      })}
    </div>
  );
}
