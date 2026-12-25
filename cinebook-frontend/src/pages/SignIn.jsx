import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { PosterArt } from '../components/Poster';
import { useAuth } from '../context/AuthContext';
import { FONT, btnPrimary, inputStyle, labelStyle, pillOn, pillOff } from '../components/styles';

export default function SignIn() {
  const [m, setM] = useState('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const seg = (on) => ({ flex: 1, minHeight: 44, border: 0, borderRadius: 980, fontSize: 15, ...(on ? pillOn : pillOff) });

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let auth;
      if (m === 'in') {
        auth = await login(email, password);
      } else {
        auth = await register(name, email, password);
      }
      if (auth?.role === 'SUPER_ADMIN' || auth?.role === 'THEATER_ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page" style={{ minHeight: 900, background: '#fff', color: '#1d1d1f', fontFamily: FONT }}>
      <Header active="signin" />
      <section className="c" style={{ paddingTop: 56 }}>
        <div style={{ textAlign: 'left' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 15, color: '#0066cc' }}>‹ Back to home</Link>
        </div>
        <div style={{ display: 'flex', gap: 56, flexWrap: 'wrap', alignItems: 'stretch' }}>
          <div style={{ flex: '1 1 360px', position: 'relative', overflow: 'hidden', borderRadius: 28, minHeight: 520, background: '#1d2a44' }}>
            <PosterArt id="midnight-harbor" />
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 32, background: 'rgba(0,0,0,.55)', color: '#fff' }}>
              <div style={{ fontSize: 36, fontWeight: 600, lineHeight: 1.1, letterSpacing: '-.01em' }}>Your seat is waiting.</div>
              <div style={{ fontSize: 17, marginTop: 10, color: '#e8edf7' }}>Save your details for faster checkout and keep every ticket in one place.</div>
            </div>
          </div>
          <form onSubmit={handleSubmit} style={{ flex: '1 1 360px', maxWidth: 440, margin: '0 auto', paddingTop: 24 }}>
            <div style={{ display: 'flex', gap: 8, background: '#f5f5f7', borderRadius: 980, padding: 4 }}>
              <button type="button" onClick={() => { setM('in'); setError(''); }} style={seg(m === 'in')}>Sign in</button>
              <button type="button" onClick={() => { setM('up'); setError(''); }} style={seg(m === 'up')}>Create account</button>
            </div>
            <div style={{ marginTop: 32 }}>
              <h1 style={{ margin: 0, fontSize: 40, lineHeight: 1.08, fontWeight: 600, letterSpacing: '-.02em' }}>{m === 'in' ? 'Welcome back' : 'Create your account'}</h1>
            </div>
            <p style={{ margin: '10px 0 0', fontSize: 17, color: '#6e6e73' }}>Use your Cinebook account.</p>
            {error && (
              <div style={{ marginTop: 16, padding: '12px 16px', borderRadius: 12, background: '#fff1f0', color: '#cf1322', fontSize: 14 }}>{error}</div>
            )}
            {m === 'up' && (
              <div style={{ marginTop: 20 }}>
                <label style={labelStyle}>Full name<input type="text" required value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} /></label>
              </div>
            )}
            <div style={{ marginTop: 20 }}>
              <label style={labelStyle}>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} /></label>
            </div>
            <div style={{ marginTop: 20 }}>
              <label style={labelStyle}>Password<input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} /></label>
            </div>
            <div style={{ marginTop: 28 }}>
              <button type="submit" disabled={loading} style={{ ...btnPrimary, width: '100%', opacity: loading ? 0.6 : 1 }}>
                {loading ? 'Please wait...' : 'Continue'}
              </button>
            </div>
            <p style={{ margin: '20px 0 0', textAlign: 'center', fontSize: 15, color: '#6e6e73' }}>Just browsing? <Link to="/movies" style={{ color: '#0066cc' }}>Continue as guest</Link></p>
          </form>
        </div>
      </section>
      <Footer />
    </div>
  );
}
