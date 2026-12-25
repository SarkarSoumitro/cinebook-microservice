import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { OrderSummary } from './Seats';
import { bookingApi, randomUUID } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { FONT, inputStyle, labelStyle } from '../components/styles';

const METHODS = [['card', 'Mock Card'], ['wallet', 'Mock Wallet'], ['cash', 'Pay at counter']];

export default function Checkout() {
  const loc = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showId, show, movie, selectedSeats = [] } = loc.state || {};

  const [m, setM] = useState('card');
  const [cardNo, setCardNo] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12 / 29');
  const [cvc, setCvc] = useState('123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!showId || !selectedSeats.length) return <Navigate to="/showtimes" replace />;

  const sub = selectedSeats.reduce((sum, s) => sum + Number(s.price), 0);
  const seatText = selectedSeats.length
    ? selectedSeats.map((s) => `${s.seatRow}${s.seatNumber}`).sort().join(', ')
    : 'No seats selected';
  const half = { ...labelStyle, width: 'calc(50% - 8px)' };

  async function handlePay() {
    if (!showId || !selectedSeats.length) {
      setError('No seats selected. Please pick seats first.');
      return;
    }
    setError('');
    if (m === 'card') {
      const digits = cardNo.replace(/\D/g, '');
      if (digits.length < 12 || cvc.replace(/\D/g, '').length < 3) {
        setError('Enter mock card details with a valid card number and CVC.');
        return;
      }
    }
    setLoading(true);
    try {
      const idempotencyKey = randomUUID();
      const booking = await bookingApi.createBooking(
        showId,
        selectedSeats.map((s) => s.id),
        m,
        idempotencyKey
      );
      navigate('/confirmation', { state: { booking, movie } });
    } catch (err) {
      setError(err.message || 'Booking failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page" style={{ minHeight: 1100, background: '#fff', color: '#1d1d1f', fontFamily: FONT }}>
      <Header active="movies" />
      <section className="c" style={{ paddingTop: 48 }}>
        <Link
          to={`/seats?showId=${showId || ''}`}
          style={{ fontSize: 15 }}
          onClick={() => {
            // Release the Redis seat locks so the seats are selectable again on the
            // seat map instead of showing as taken until the lock TTL expires.
            if (showId && selectedSeats.length) {
              bookingApi.releaseSeats(showId, selectedSeats.map((s) => s.id)).catch(() => {});
            }
          }}
        >
          ‹ Change seats
        </Link>
        <div style={{ marginTop: 12 }}>
          <h1 style={{ margin: 0, fontSize: 48, lineHeight: 1.08, fontWeight: 600, letterSpacing: '-.02em' }}>Checkout</h1>
        </div>
        {error && (
          <div style={{ marginTop: 16, padding: '12px 16px', borderRadius: 12, background: '#fff1f0', color: '#cf1322', fontSize: 14 }}>{error}</div>
        )}
        <div style={{ display: 'flex', gap: 48, flexWrap: 'wrap', marginTop: 40 }}>
          <div style={{ flex: '1 1 440px' }}>
            <div style={{ fontSize: 24, fontWeight: 600 }}>Contact</div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 16 }}>
              <label style={labelStyle}>Email<input type="email" readOnly value={user?.email || ''} style={inputStyle} /></label>
            </div>
            <div style={{ fontSize: 24, fontWeight: 600, marginTop: 40 }}>Payment (Mock Gateway)</div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 16 }}>
              {METHODS.map(([key, label]) => (
                <button key={key} type="button" onClick={() => setM(key)} aria-pressed={m === key} style={{
                  minHeight: 56, padding: '0 20px', borderRadius: 14, fontSize: 16, flex: '1 1 140px',
                  ...(m === key ? { background: '#fff', border: '2px solid #0066cc', color: '#1d1d1f' } : { background: '#fff', border: '1px solid #d2d2d7', color: '#1d1d1f' }),
                }}>{label}</button>
              ))}
            </div>
            {m === 'card' && (
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 20 }}>
                <label style={labelStyle}>Mock Card number<input type="text" value={cardNo} onChange={(e) => setCardNo(e.target.value)} style={inputStyle} /></label>
                <label style={half}>Expiry<input type="text" value={expiry} onChange={(e) => setExpiry(e.target.value)} style={inputStyle} /></label>
                <label style={half}>CVC<input type="text" value={cvc} onChange={(e) => setCvc(e.target.value)} style={inputStyle} /></label>
              </div>
            )}
            {m === 'wallet' && <p style={{ margin: '20px 0 0', fontSize: 17, lineHeight: 1.5, color: '#6e6e73' }}>Mock wallet payment will be auto-approved by Payment Service.</p>}
            {m === 'cash' && <p style={{ margin: '20px 0 0', fontSize: 17, lineHeight: 1.5, color: '#6e6e73' }}>Mock counter payment will confirm your seats immediately for testing.</p>}
          </div>
          <OrderSummary
            show={show}
            movie={movie}
            seatText={seatText}
            countText={`${selectedSeats.length} ${selectedSeats.length === 1 ? 'ticket' : 'tickets'}`}
            sub={`$${sub.toFixed(2)}`}
            total={`$${sub.toFixed(2)}`}
            ctaLabel={`Pay $${sub.toFixed(2)} (Mock)`}
            onCta={handlePay}
            loading={loading}
          />
        </div>
      </section>
      <Footer />
    </div>
  );
}
