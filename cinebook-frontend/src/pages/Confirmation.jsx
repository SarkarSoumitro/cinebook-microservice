import { Link, Navigate, useLocation } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import Poster from '../components/Poster';
import { QR_RECTS } from '../data/qrRects';
import { FONT, btnPrimary, btnOutline } from '../components/styles';

export default function Confirmation() {
  const loc = useLocation();
  const booking = loc.state?.booking;
  const movie = loc.state?.movie;

  if (!booking) return <Navigate to="/bookings" replace />;

  const seatsText = booking?.bookingSeats
    ? booking.bookingSeats.map((s) => `${s.seatRow}${s.seatNumber}`).join(', ')
    : 'D5, D6';

  const showDt = booking?.showTime ? new Date(booking.showTime) : null;
  const details = booking
    ? [
        ['Date', showDt ? showDt.toLocaleDateString() : '—'],
        ['Time', showDt ? showDt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'],
        ['Cinema', `${booking.theaterName} · ${booking.screenName}`],
        ['Seats', seatsText],
        ['Booking ID', booking.bookingReference],
        ['Paid', `$${Number(booking.totalAmount).toFixed(2)}`],
      ]
    : [
        ['Date', 'Mon, Dec 7'],
        ['Time', '8:00 PM'],
        ['Cinema', 'Downtown · Hall 1'],
        ['Seats', 'D5, D6'],
        ['Booking ID', 'CB-482913'],
        ['Paid', '$33.00'],
      ];

  return (
    <div className="page" style={{ minHeight: 1000, background: '#fff', color: '#1d1d1f', fontFamily: FONT }}>
      <Header active="bookings" />
      <section className="c" style={{ paddingTop: 64, maxWidth: 760, textAlign: 'center' }}>
        <div style={{ textAlign: 'left' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 15, color: '#0066cc' }}>‹ Home</Link>
        </div>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#0066cc', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#fff" strokeWidth="3" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
        </div>
        <div style={{ marginTop: 20 }}>
          <h1 style={{ margin: 0, fontSize: 48, lineHeight: 1.08, fontWeight: 600, letterSpacing: '-.02em' }}>You are all set.</h1>
        </div>
        <p style={{ margin: '12px 0 40px', fontSize: 19, color: '#6e6e73' }}>Your tickets are confirmed. Show the code below at the entrance.</p>
        <div style={{ background: '#f5f5f7', borderRadius: 28, padding: 32, textAlign: 'left', display: 'flex', gap: 32, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: '0 0 120px' }}>
            <Poster id={movie?.id || 'midnight-harbor'} title={booking?.movieTitle || 'Midnight Harbor'} posterUrl={movie?.posterUrl} titleFontSize={13} radius={12} />
          </div>
          <div style={{ flex: '1 1 280px' }}>
            <div style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-.01em' }}>{booking?.movieTitle || 'Midnight Harbor'}</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 20 }}>
              {details.map(([k, v]) => (
                <div key={k}>
                  <div style={{ fontSize: 13, color: '#6e6e73' }}>{k}</div>
                  <div style={{ fontSize: 17, fontWeight: 600, marginTop: 4 }}>{v}</div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ background: '#fff', borderRadius: 16, padding: 16 }}>
            <svg viewBox="0 0 21 21" role="img" aria-label="Ticket QR code" style={{ width: 140, height: 140 }} fill="#1d1d1f">
              {QR_RECTS.map(([x, y], i) => <rect key={i} x={x} y={y} width="1" height="1" />)}
            </svg>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', marginTop: 36 }}>
          <Link to="/bookings" style={btnPrimary}>View my bookings</Link>
          <Link to="/" style={btnOutline}>Back to home</Link>
        </div>
      </section>
      <Footer />
    </div>
  );
}
