import { useEffect, useState } from 'react';
import AdminLayout, { AdminHead } from '../../components/AdminLayout';
import { catalogApi } from '../../api/client';
import { selectStyle, labelStyle, thStyle, tdStyle } from '../../components/styles';

export default function Showtimes() {
  const [movies, setMovies] = useState([]);
  const [screens, setScreens] = useState([]);
  const [shows, setShows] = useState([]);
  const [movieId, setMovieId] = useState('');
  const [screenId, setScreenId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('18:00');
  const [duration, setDuration] = useState('120');
  const [price, setPrice] = useState('12');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    const [movieList, screenList, showList] = await Promise.all([
      catalogApi.getMovies(), catalogApi.getScreens(), catalogApi.getShows(),
    ]);
    setMovies(movieList);
    setScreens(screenList);
    setShows(showList.filter((show) => show.status !== 'CANCELLED'));
    setMovieId((current) => {
      if (current) return current;
      if (movieList[0]?.ticketPrice != null) setPrice(String(movieList[0].ticketPrice));
      return movieList[0]?.id || '';
    });
    setScreenId((current) => current || screenList[0]?.id || '');
  }

  useEffect(() => { load().catch((err) => setError(err.message)); }, []);

  async function addShow(event) {
    event.preventDefault();
    if (!movieId || !screenId || !date) {
      setError('Choose a movie, screen, date, and time.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const startTime = new Date(`${date}T${time}:00`);
      const endTime = new Date(startTime.getTime() + Number(duration || 120) * 60000);
      await catalogApi.createShow({
        movieId,
        screenId,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        basePrice: Number(price),
      });
      await load();
    } catch (err) {
      setError(err.message || 'Could not add show');
    } finally {
      setSaving(false);
    }
  }

  async function cancelShow(showId) {
    try {
      await catalogApi.cancelShow(showId);
      await load();
    } catch (err) {
      setError(err.message || 'Could not cancel show');
    }
  }

  const field = { ...labelStyle, width: 'calc(33% - 12px)' };

  return (
    <AdminLayout active="Showtimes" minHeight={1350}>
      <AdminHead title="Showtimes" sub="Schedule shows in real cinemas and screens." backLabel="Dashboard" backTo="/admin" />
      {error && <div style={{ marginBottom: 16, padding: '12px 16px', borderRadius: 12, background: '#fff1f0', color: '#cf1322' }}>{error}</div>}

      <form onSubmit={addShow} style={{ background: '#f5f5f7', borderRadius: 24, padding: 28, display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ width: '100%', fontSize: 21, fontWeight: 600 }}>Schedule a show</div>
        <label style={field}>Movie<select required value={movieId} onChange={(e) => {
          setMovieId(e.target.value);
          const m = movies.find((x) => x.id === e.target.value);
          if (m?.ticketPrice != null) setPrice(String(m.ticketPrice));
        }} style={selectStyle}>{movies.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select></label>
        <label style={field}>Screen<select required value={screenId} onChange={(e) => setScreenId(e.target.value)} style={selectStyle}>{screens.map((s) => <option key={s.id} value={s.id}>{s.theaterName} · {s.name}</option>)}</select></label>
        <label style={field}>Date<input required type="date" value={date} onChange={(e) => setDate(e.target.value)} style={selectStyle} /></label>
        <label style={field}>Time<input required type="time" value={time} onChange={(e) => setTime(e.target.value)} style={selectStyle} /></label>
        <label style={field}>Runtime (minutes)<input required type="number" min="1" value={duration} onChange={(e) => setDuration(e.target.value)} style={selectStyle} /></label>
        <label style={field}>Ticket price<input required type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} style={selectStyle} /></label>
        <button type="submit" disabled={saving} style={{ minHeight: 48, padding: '0 24px', border: 0, borderRadius: 980, fontSize: 17, background: '#0066cc', color: '#fff' }}>{saving ? 'Saving...' : 'Add show'}</button>
      </form>

      <div style={{ margin: '36px 0 8px', fontSize: 15, color: '#6e6e73' }}>{shows.length} {shows.length === 1 ? 'show' : 'shows'} scheduled</div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>{['Movie', 'Cinema', 'When', 'Price', 'Status', 'Actions'].map((h) => <th key={h} style={thStyle}>{h}</th>)}</tr></thead>
          <tbody>{shows.map((show) => (
            <tr key={show.id}>
              <td style={tdStyle}><span style={{ fontWeight: 600 }}>{show.movieTitle}</span></td>
              <td style={tdStyle}>{show.theaterName} · {show.screenName}</td>
              <td style={tdStyle}>{new Date(show.startTime).toLocaleString()}</td>
              <td style={tdStyle}>${Number(show.basePrice).toFixed(2)}</td>
              <td style={tdStyle}>{show.status}</td>
              <td style={tdStyle}><button type="button" onClick={() => cancelShow(show.id)} style={{ minHeight: 44, border: 0, background: 'transparent', color: '#b3261e' }}>Cancel show</button></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
