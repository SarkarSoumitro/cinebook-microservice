import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout, { AdminHead } from '../../components/AdminLayout';
import { bookingApi } from '../../api/client';
import { chip, pillBase, pillOn, pillOff, thStyle, tdStyle } from '../../components/styles';

// Backend booking statuses: PENDING, CONFIRMED, FAILED, CANCELLED, EXPIRED.
// Data comes from GET /api/bookings/admin (admin role required).
const FILTERS = ['All', 'Confirmed', 'Pending', 'Cancelled', 'Failed', 'Expired'];
const titleCase = (s) => (s ? s.charAt(0) + s.slice(1).toLowerCase() : s);

export default function AdminBookings() {
  const [f, setF] = useState('All');
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    bookingApi.getAllBookings()
      .then((list) => setBookings(Array.isArray(list) ? list : []))
      .catch((err) => setError(err.message || 'Could not load bookings'));
  }, []);

  const visible = bookings.filter((b) => f === 'All' || titleCase(b.status) === f);
  const seatsText = (b) => (b.bookingSeats || []).map((s) => `${s.seatRow}${s.seatNumber}`).join(', ');

  return (
    <AdminLayout active="Bookings" minHeight={1000}>
      <AdminHead title="Bookings" sub="Every ticket sold, with seats and payment status." backLabel="Dashboard" backTo="/admin" />

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        {FILTERS.map((x) => (
          <button key={x} type="button" onClick={() => setF(x)} aria-pressed={f === x} style={{ ...pillBase, ...(f === x ? pillOn : pillOff) }}>{x}</button>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: 15, color: '#6e6e73' }}>{visible.length} {visible.length === 1 ? 'booking' : 'bookings'}</span>
      </div>

      {error && <div style={{ marginTop: 16, padding: '12px 16px', borderRadius: 12, background: '#fff1f0', color: '#cf1322' }}>{error}</div>}

      <div style={{ marginTop: 20 }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>{['Booking', 'Customer', 'Movie', 'Show', 'Seats', 'Amount', 'Status', ''].map((h, i) => <th key={i} style={thStyle}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {visible.map((b) => (
                <tr key={b.id}>
                  <td style={tdStyle}><span style={{ fontWeight: 600 }}>{b.bookingReference}</span></td>
                  <td style={tdStyle}>{b.userEmail}</td>
                  <td style={tdStyle}>{b.movieTitle}</td>
                  <td style={tdStyle}>
                    {b.showTime ? new Date(b.showTime).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—'}
                    <div style={{ fontSize: 13, color: '#6e6e73' }}>{b.theaterName} · {b.screenName}</div>
                  </td>
                  <td style={tdStyle}>{seatsText(b)}</td>
                  <td style={tdStyle}>${Number(b.totalAmount).toFixed(2)}</td>
                  <td style={tdStyle}><span style={chip}>{titleCase(b.status)}</span></td>
                  <td style={tdStyle}>
                    <Link to="/confirmation" state={{ booking: b }} style={{ color: '#0066cc', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>View ticket</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
