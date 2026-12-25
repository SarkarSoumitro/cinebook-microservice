import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout, { AdminHead } from '../../components/AdminLayout';
import { catalogApi } from '../../api/client';
import { btnPrimary, pillBase, pillOn, pillOff } from '../../components/styles';

// Real seat layouts from the backend:
//   GET /api/shows/screens                 -> screens [{id, name, theaterName, totalSeats}]
//   GET /api/shows/screens/{screenId}/seats -> [{id, seatRow, seatNumber, seatType}]
// Seat blocking/layout editing is not exposed by the backend, so this page is
// read-only: it shows exactly what customers book against.
export default function Halls() {
  const [screens, setScreens] = useState([]);
  const [screenId, setScreenId] = useState(null);
  const [seats, setSeats] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    catalogApi.getScreens()
      .then((list) => {
        setScreens(list);
        if (list.length && !screenId) setScreenId(list[0].id);
      })
      .catch((err) => setError(err.message || 'Could not load screens'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!screenId) return;
    catalogApi.getScreenSeats(screenId)
      .then(setSeats)
      .catch((err) => setError(err.message || 'Could not load the seat layout'));
  }, [screenId]);

  const screen = screens.find((s) => s.id === screenId);
  const rows = useMemo(() => {
    const byRow = new Map();
    for (const seat of seats) {
      if (!byRow.has(seat.seatRow)) byRow.set(seat.seatRow, []);
      byRow.get(seat.seatRow).push(seat);
    }
    return [...byRow.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, rowSeats]) => ({
        label,
        seats: rowSeats.sort((a, b) => a.seatNumber - b.seatNumber),
      }));
  }, [seats]);

  const premium = seats.filter((s) => s.seatType === 'PREMIUM').length;
  const maxPerRow = rows.reduce((max, r) => Math.max(max, r.seats.length), 0);

  return (
    <AdminLayout active="Halls & seats" minHeight={1200}>
      <AdminHead title="Halls & seats" sub="The seat layout customers book against, loaded from the catalog service." backLabel="Dashboard" backTo="/admin"
        actions={<Link to="/admin/showtimes" style={btnPrimary}>Schedule show</Link>} />

      {error && <div style={{ marginBottom: 20, padding: '12px 16px', borderRadius: 12, background: '#fff1f0', color: '#cf1322' }}>{error}</div>}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {screens.map((s) => (
          <button key={s.id} type="button" onClick={() => setScreenId(s.id)} aria-pressed={screenId === s.id}
            style={{ ...pillBase, padding: '0 22px', ...(screenId === s.id ? pillOn : pillOff) }}>
            {s.theaterName} · {s.name}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 48, flexWrap: 'wrap', marginTop: 32 }}>
        <div style={{ flex: '1 1 520px', overflowX: 'auto' }}>
          <div style={{ height: 6, borderRadius: 6, background: '#d2d2d7', maxWidth: 420, margin: '0 auto 12px' }} />
          <div style={{ textAlign: 'center', fontSize: 13, color: '#6e6e73', marginBottom: 24 }}>Screen</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 'max-content', margin: '0 auto', width: 'max-content' }}>
            {rows.map((row) => (
              <div key={row.label} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span style={{ width: 20, fontSize: 13, color: '#6e6e73' }}>{row.label}</span>
                {row.seats.map((s) => (
                  <div key={s.id}
                    aria-label={`Seat ${s.seatRow}${s.seatNumber}, ${s.seatType === 'PREMIUM' ? 'premium' : 'standard'}`}
                    style={{
                      width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      borderRadius: 8, boxSizing: 'border-box', fontSize: 18, color: '#424245',
                      ...(s.seatType === 'PREMIUM'
                        ? { background: '#e6f0fb', border: '2px solid #0066cc' }
                        : { background: '#fff', border: '1px solid #86868b' }),
                      ...(s.seatNumber === Math.ceil(maxPerRow / 2) + 1 ? { marginLeft: 20 } : {}),
                    }}>{s.seatNumber}</div>
                ))}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 24, justifyContent: 'center', flexWrap: 'wrap', marginTop: 28, fontSize: 14, color: '#6e6e73' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span style={{ width: 16, height: 16, borderRadius: 5, boxSizing: 'border-box', border: '1px solid #86868b', background: '#fff' }} />Standard</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span style={{ width: 16, height: 16, borderRadius: 5, boxSizing: 'border-box', background: '#e6f0fb', border: '2px solid #0066cc' }} />Premium</span>
          </div>
        </div>

        <div style={{ flex: '0 0 280px', maxWidth: '100%', background: '#f5f5f7', borderRadius: 24, padding: 28, boxSizing: 'border-box', alignSelf: 'flex-start' }}>
          <div style={{ fontSize: 21, fontWeight: 600 }}>{screen ? `${screen.theaterName} — ${screen.name}` : 'Loading...'}</div>
          {[['Total seats', seats.length || screen?.totalSeats || 0], ['Premium seats', premium], ['Standard seats', seats.length - premium]].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, color: '#424245', marginTop: 12 }}><span>{k}</span><span>{v}</span></div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
