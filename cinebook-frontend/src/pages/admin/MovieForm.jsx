import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AdminLayout, { AdminHead } from '../../components/AdminLayout';
import Poster, { HeroArt } from '../../components/Poster';
import { catalogApi, mediaApi } from '../../api/client';
import { btnPrimary, btnOutline, inputStyle, selectStyle, labelStyle } from '../../components/styles';

const half = { ...labelStyle, width: 'calc(50% - 8px)' };

function Field({ label, style = labelStyle, input }) {
  return <label style={style}>{label}{input}</label>;
}

const GENRES = ['Thriller', 'Drama', 'Sci-Fi', 'Comedy', 'Action', 'Mystery', 'Adventure'];
const CERTS = ['G', 'PG', 'PG-13', 'R'];
// The backend models visibility as a single `active` flag (list endpoint only
// returns active movies), so the form exposes the two real states.
const STATUSES = ['Now showing', 'Archived'];

export default function MovieForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('Thriller');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [censorRating, setCensorRating] = useState('PG-13');
  const [releaseDate, setReleaseDate] = useState('');
  const [language, setLanguage] = useState('English');
  const [status, setStatus] = useState('Now showing');
  const [trailerUrl, setTrailerUrl] = useState('');
  const [description, setDescription] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [error, setError] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [ticketPrice, setTicketPrice] = useState('12');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit mode: load the existing movie from GET /api/movies/{id}.
  useEffect(() => {
    if (!isEdit) return;
    catalogApi.getMovie(id)
      .then((movie) => {
        setTitle(movie.title || '');
        setGenre(GENRES.includes(movie.genre) ? movie.genre : (movie.genre || 'Thriller'));
        setDurationMinutes(movie.durationMinutes ?? '');
        setCensorRating(movie.censorRating || 'PG-13');
        setReleaseDate(movie.releaseDate || '');
        setLanguage(movie.language || 'English');
        setTrailerUrl(movie.trailerUrl || '');
        setDescription(movie.description || '');
        setPosterUrl(movie.posterUrl || '');
        setBannerUrl(movie.bannerUrl || '');
        setTicketPrice(movie.ticketPrice ?? '');
        setStatus(movie.active ? 'Now showing' : 'Archived');
      })
      .catch((err) => setError(err.message || 'Could not load this movie'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function uploadImage(file, label, folder, setUrl) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError(`${label} must be 5 MB or smaller.`);
      return;
    }

    setError('');
    setUploading(true);
    try {
      const signature = await mediaApi.getCloudinarySignature(folder);
      const form = new FormData();
      form.append('file', file);
      form.append('api_key', signature.apiKey);
      form.append('timestamp', String(signature.timestamp));
      form.append('folder', signature.folder);
      if (signature.uploadPreset) form.append('upload_preset', signature.uploadPreset);
      form.append('signature', signature.signature);

      const response = await fetch(signature.uploadUrl, { method: 'POST', body: form });
      const upload = await response.json();
      if (!response.ok) throw new Error(upload.error?.message || 'Cloudinary upload failed');
      setUrl(upload.secure_url);
    } catch (err) {
      setError(err.message || `${label} upload failed`);
    } finally {
      setUploading(false);
    }
  }

  const uploadPoster = (file) => uploadImage(file, 'Poster', 'cinebook/posters', setPosterUrl);
  const uploadBanner = (file) => uploadImage(file, 'Banner', 'cinebook/banners', setBannerUrl);

  async function saveMovie(event) {
    event.preventDefault();
    if (!title.trim()) {
      setError('Movie title is required.');
      return;
    }
    if (!durationMinutes || Number(durationMinutes) < 1) {
      setError('Runtime must be at least 1 minute.');
      return;
    }

    if (ticketPrice === '' || Number(ticketPrice) < 0) {
      setError('Ticket price is required and cannot be negative.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        genre,
        language,
        durationMinutes: Number(durationMinutes),
        releaseDate: releaseDate || null,
        censorRating,
        posterUrl: posterUrl || null,
        bannerUrl: bannerUrl || null,
        ticketPrice: Number(ticketPrice),
        trailerUrl: trailerUrl.trim() || null,
        description: description.trim(),
        active: status === 'Now showing',
      };
      if (isEdit) {
        await catalogApi.updateMovie(id, payload);
      } else {
        await catalogApi.createMovie(payload);
      }
      navigate('/admin/movies', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not save the movie');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminLayout active="Movies" minHeight={1750}>
      <Link to="/admin/movies" style={{ fontSize: 15, color: '#0066cc' }}>‹ All movies</Link>
      <div style={{ marginTop: 12 }}><AdminHead title={isEdit ? 'Edit movie' : 'Add movie'} sub="Fill in the details shown on the movie page." /></div>
      {error && <div style={{ marginBottom: 20, padding: '12px 16px', borderRadius: 12, background: '#fff1f0', color: '#cf1322' }}>{error}</div>}

      <form onSubmit={saveMovie} style={{ display: 'flex', gap: 48, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 440px', display: 'flex', gap: 20, flexWrap: 'wrap', alignContent: 'flex-start' }}>
          <Field label="Title" input={<input required value={title} onChange={(e) => setTitle(e.target.value)} type="text" placeholder="Movie title" style={inputStyle} />} />
          <Field label="Genre" style={half} input={<select value={genre} onChange={(e) => setGenre(e.target.value)} style={selectStyle}>{[...new Set([genre, ...GENRES])].map((o) => <option key={o}>{o}</option>)}</select>} />
          <Field label="Runtime (minutes)" style={half} input={<input required value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} type="number" min="1" placeholder="128" style={inputStyle} />} />
          <Field label="Certificate" style={half} input={<select value={censorRating} onChange={(e) => setCensorRating(e.target.value)} style={selectStyle}>{[...new Set([censorRating, ...CERTS])].map((o) => <option key={o}>{o}</option>)}</select>} />
          <Field label="Release date" style={half} input={<input value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} type="date" style={inputStyle} />} />
          <Field label="Language" style={half} input={<select value={language} onChange={(e) => setLanguage(e.target.value)} style={selectStyle}>{['English', 'Bengali', 'Hindi'].map((o) => <option key={o}>{o}</option>)}</select>} />
          <Field label="Ticket price ($)" style={half} input={<input required value={ticketPrice} onChange={(e) => setTicketPrice(e.target.value)} type="number" min="0" step="0.01" placeholder="12.00" style={inputStyle} />} />
          <Field label="Status" style={half} input={<select value={status} onChange={(e) => setStatus(e.target.value)} style={selectStyle}>{STATUSES.map((o) => <option key={o}>{o}</option>)}</select>} />
          <Field label="Trailer URL" input={<input value={trailerUrl} onChange={(e) => setTrailerUrl(e.target.value)} type="url" placeholder="https://" style={inputStyle} />} />
          <Field label="Synopsis" input={<textarea value={description} onChange={(e) => setDescription(e.target.value)} rows="5" placeholder="Short description" style={{ display: 'block', width: '100%', marginTop: 8, padding: '12px 16px', border: '1px solid #86868b', borderRadius: 12, fontSize: 17, boxSizing: 'border-box', fontFamily: 'inherit' }} />} />
          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            <button type="submit" disabled={saving || uploading} style={{ ...btnPrimary, opacity: saving || uploading ? 0.6 : 1 }}>{saving ? 'Saving...' : 'Save movie'}</button>
            <Link to="/admin/movies" style={btnOutline}>Cancel</Link>
          </div>
        </div>

        <div style={{ flex: '0 0 300px', maxWidth: '100%' }}>
          <div style={{ fontSize: 14, color: '#6e6e73', marginBottom: 8 }}>Poster</div>
          <label style={{ display: 'block', border: '2px dashed #86868b', borderRadius: 20, padding: '28px 20px', textAlign: 'center', background: '#fafafa' }}>
            <div style={{ fontSize: 17, fontWeight: 600 }}>{uploading ? 'Uploading...' : 'Upload poster'}</div>
            <div style={{ fontSize: 13, color: '#6e6e73', margin: '6px 0 14px' }}>PNG or JPG, 2:3 ratio, up to 5 MB</div>
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(e) => uploadPoster(e.target.files?.[0])} style={{ maxWidth: '100%', fontSize: 14 }} />
          </label>
          <div style={{ fontSize: 14, color: '#6e6e73', margin: '28px 0 8px' }}>Preview</div>
          <Poster id="neon-drift" title={title || 'New movie'} posterUrl={posterUrl} />

          <div style={{ fontSize: 14, color: '#6e6e73', margin: '28px 0 8px' }}>Banner</div>
          <label style={{ display: 'block', border: '2px dashed #86868b', borderRadius: 20, padding: '28px 20px', textAlign: 'center', background: '#fafafa' }}>
            <div style={{ fontSize: 17, fontWeight: 600 }}>{uploading ? 'Uploading...' : 'Upload banner'}</div>
            <div style={{ fontSize: 13, color: '#6e6e73', margin: '6px 0 14px' }}>Wide image, ~16:5 ratio, up to 5 MB</div>
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(e) => uploadBanner(e.target.files?.[0])} style={{ maxWidth: '100%', fontSize: 14 }} />
          </label>
          <div style={{ fontSize: 14, color: '#6e6e73', margin: '28px 0 8px' }}>Banner preview</div>
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 14, aspectRatio: '16/5', background: '#1d2a44' }}>
            <HeroArt bannerUrl={bannerUrl} />
          </div>
        </div>
      </form>
    </AdminLayout>
  );
}
