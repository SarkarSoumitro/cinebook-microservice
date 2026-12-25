import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout, { AdminHead } from '../../components/AdminLayout';
import Poster from '../../components/Poster';
import { catalogApi } from '../../api/client';
import { btnPrimary, chip, pillBase, pillOn, pillOff, thStyle, tdStyle } from '../../components/styles';

// Backend rule: a movie is either active ("Now showing") or inactive
// ("Archived"); the public list only returns active ones, the admin list
// (GET /api/movies/all) returns both so retired titles stay manageable.
const FILTERS = ['All', 'Now showing', 'Archived'];

export default function AdminMovies() {
  const [f, setF] = useState('All');
  const [movies, setMovies] = useState([]);
  const [error, setError] = useState('');
  const [archivingId, setArchivingId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadMovies = useCallback(() => {
    catalogApi.getAdminMovies()
      .then((items) => setMovies(items.map((movie) => ({
        ...movie,
        status: movie.active ? 'Now showing' : 'Archived',
        cert: movie.censorRating,
        runtime: movie.durationMinutes ? `${Math.floor(movie.durationMinutes / 60)}h ${movie.durationMinutes % 60}m` : '—',
      }))))
      .catch((err) => setError(err.message || 'Could not load movies'));
  }, []);

  useEffect(() => { loadMovies(); }, [loadMovies]);

  const visible = movies.filter((m) => f === 'All' || m.status === f);

  async function archiveMovie(movie) {
    setError('');
    setArchivingId(movie.id);
    try {
      // DELETE /api/movies/{id} retires the movie (active=false) on the backend.
      await catalogApi.deleteMovie(movie.id);
      loadMovies();
    } catch (err) {
      setError(err.message || 'Could not archive this movie');
    } finally {
      setArchivingId(null);
    }
  }

  async function deleteMovie(movie) {
    setError('');
    setDeletingId(movie.id);
    try {
      await catalogApi.deleteMoviePermanently(movie.id);
      setConfirmId(null);
      loadMovies();
    } catch (err) {
      setError(err.message || 'Could not delete this movie');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <AdminLayout active="Movies" minHeight={1150}>
      <AdminHead title="Movies" sub="Add, edit, archive and delete the titles shown on the website." backLabel="Dashboard" backTo="/admin"
        actions={<Link to="/admin/movies/new" style={btnPrimary}>Add movie</Link>} />

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        {FILTERS.map((x) => (
          <button key={x} type="button" onClick={() => setF(x)} aria-pressed={f === x} style={{ ...pillBase, ...(f === x ? pillOn : pillOff) }}>{x}</button>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: 15, color: '#6e6e73' }}>{visible.length} {visible.length === 1 ? 'movie' : 'movies'}</span>
        <button type="button" onClick={() => setF('All')} style={{ minHeight: 44, padding: '0 12px', border: 0, background: 'transparent', color: '#0066cc', fontSize: 15 }}>Reset</button>
      </div>

      {error && <div style={{ marginTop: 16, padding: '12px 16px', borderRadius: 12, background: '#fff1f0', color: '#cf1322' }}>{error}</div>}
      <div style={{ marginTop: 20 }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>{['Movie', 'Genre', 'Runtime', 'Status', 'Actions'].map((h) => <th key={h} style={thStyle}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {visible.map((m) => (
                <tr key={m.id}>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                      <div style={{ width: 44, height: 64, flex: 'none' }}><Poster id={m.id} title={m.title} posterUrl={m.posterUrl} titleFontSize={7} radius={8} showTitle={false} /></div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 17 }}>{m.title}</div>
                        <div style={{ fontSize: 13, color: '#6e6e73', marginTop: 2 }}>{m.cert}</div>
                      </div>
                    </div>
                  </td>
                  <td style={tdStyle}>{m.genre}</td>
                  <td style={tdStyle}>{m.runtime}</td>
                  <td style={tdStyle}><span style={chip}>{m.status}</span></td>
                  <td style={tdStyle}>
                    <Link to={`/admin/movies/${m.id}/edit`} style={{ color: '#0066cc', display: 'inline-flex', alignItems: 'center', minHeight: 44, marginRight: 16 }}>Edit</Link>
                    {m.status === 'Now showing' && (
                      <button type="button" disabled={archivingId === m.id} onClick={() => archiveMovie(m)} style={{ minHeight: 44, padding: '0 12px', border: 0, background: 'transparent', color: '#b3261e', fontSize: 15, opacity: archivingId === m.id ? 0.6 : 1 }}>
                        {archivingId === m.id ? 'Archiving...' : 'Archive'}
                      </button>
                    )}
                    {confirmId === m.id ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 13, color: '#6e6e73', maxWidth: 220 }}>Delete forever? Its showtimes are removed and their bookings cancelled.</span>
                        <button type="button" disabled={deletingId === m.id} onClick={() => deleteMovie(m)} style={{ minHeight: 44, padding: '0 12px', border: 0, background: 'transparent', color: '#b3261e', fontSize: 15, fontWeight: 600 }}>
                          {deletingId === m.id ? 'Deleting...' : 'Yes, delete'}
                        </button>
                        <button type="button" onClick={() => setConfirmId(null)} style={{ minHeight: 44, padding: '0 12px', border: 0, background: 'transparent', color: '#0066cc', fontSize: 15 }}>Cancel</button>
                      </span>
                    ) : (
                      <button type="button" onClick={() => setConfirmId(m.id)} style={{ minHeight: 44, padding: '0 12px', border: 0, background: 'transparent', color: '#b3261e', fontSize: 15 }}>Delete</button>
                    )}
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
