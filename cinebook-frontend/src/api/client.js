const STORAGE_KEY = 'cinebook_auth';

// Backend base URL.
// Default (empty) = same-origin: in production the nginx API gateway serves this
// app and routes /api/** to auth-service (:8081), catalog-service (:8082) and
// booking-service (:8083); in dev/preview the Vite proxy forwards /api to the
// gateway (see vite.config.js / VITE_API_PROXY_TARGET).
// Set VITE_API_BASE_URL only when serving the built frontend outside the gateway,
// e.g. VITE_API_BASE_URL=http://localhost:80 — all paths below already start
// with /api/** exactly as the backend controllers declare them.
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const apiUrl = (path) => `${API_BASE}${path}`;

export function getStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredAuth(auth) {
  if (!auth) {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
  }
}

async function request(path, options = {}, retry = true) {
  const auth = getStoredAuth();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (auth?.accessToken) {
    headers.Authorization = `Bearer ${auth.accessToken}`;
  }

  const res = await fetch(apiUrl(path), { ...options, headers });

  if (res.status === 401 && retry && auth?.refreshToken) {
    const refreshRes = await fetch(apiUrl('/api/auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: auth.refreshToken }),
    });
    if (refreshRes.ok) {
      const nextAuth = await refreshRes.json();
      setStoredAuth(nextAuth);
      return request(path, options, false);
    }
    setStoredAuth(null);
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      message = body.message || body.error || message;
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  if (res.status === 204) return null;
  return res.json();
}

export const authApi = {
  login: (email, password) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }, false),
  register: (name, email, password) =>
    request('/api/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }, false),
  // Admin only (SUPER_ADMIN / THEATER_ADMIN): GET /api/auth/users
  getUsers: () => request('/api/auth/users'),
};

export const catalogApi = {
  // Public catalogue: backend returns active movies only.
  getMovies: () => request('/api/movies'),
  // Admin catalogue: includes archived movies (admin role required by backend).
  getAdminMovies: () => request('/api/movies/all'),
  getMovie: (id) => request(`/api/movies/${id}`),
  createMovie: (movie) => request('/api/movies', { method: 'POST', body: JSON.stringify(movie) }),
  updateMovie: (id, movie) => request(`/api/movies/${id}`, { method: 'PUT', body: JSON.stringify(movie) }),
  // Retires a movie (backend sets active=false; it is kept for the admin list).
  deleteMovie: (id) => request(`/api/movies/${id}`, { method: 'DELETE' }),
  // Permanently removes the movie and its showtimes (existing bookings for them are cancelled).
  deleteMoviePermanently: (id) => request(`/api/movies/${id}/permanent`, { method: 'DELETE' }),
  getShows: (movieId) => request(movieId ? `/api/shows?movieId=${movieId}` : '/api/shows'),
  getScreens: () => request('/api/shows/screens'),
  getScreenSeats: (screenId) => request(`/api/shows/screens/${screenId}/seats`),
  createShow: (show) => request('/api/shows', { method: 'POST', body: JSON.stringify(show) }),
  cancelShow: (showId) => request(`/api/shows/${showId}`, { method: 'DELETE' }),
  getShowSeats: (showId) => request(`/api/shows/${showId}/seats`),
};

export const mediaApi = {
  getCloudinarySignature: (folder = 'cinebook/posters') =>
    request(`/api/media/cloudinary-signature?folder=${encodeURIComponent(folder)}`),
};

export const bookingApi = {
  getSeatAvailability: (showId) => request(`/api/shows/${showId}/seats/availability`),
  lockSeats: (showId, seatIds) =>
    request(`/api/shows/${showId}/seats/lock`, { method: 'POST', body: JSON.stringify(seatIds) }),
  releaseSeats: (showId, seatIds) =>
    request(`/api/shows/${showId}/seats/release`, { method: 'POST', body: JSON.stringify(seatIds) }),
  createBooking: (showId, seatIds, paymentMethod, idempotencyKey) =>
    request('/api/bookings', {
      method: 'POST',
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
      body: JSON.stringify({ showId, seatIds, paymentMethod }),
    }),
  getMyBookings: () => request('/api/bookings/my'),
  // Admin only (SUPER_ADMIN / THEATER_ADMIN): GET /api/bookings/admin
  getAllBookings: () => request('/api/bookings/admin'),
  cancelBooking: (bookingId) => request(`/api/bookings/${bookingId}/cancel`, { method: 'POST' }),
};

// UUID generation that also works outside secure contexts.
// `crypto.randomUUID()` only exists on https:// and http://localhost — when the
// app is opened via a LAN IP (e.g. http://192.168.x.x:5173) it is undefined and
// throws "randomUUID is not a function". Fall back to getRandomValues, then
// Math.random, formatted as a version-4 UUID.
export function randomUUID() {
  const c = window.crypto || window.msCrypto;
  if (c?.randomUUID) return c.randomUUID();
  const bytes = new Uint8Array(16);
  if (c?.getRandomValues) {
    c.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function toYoutubeEmbedUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    if (u.searchParams.get('v')) {
      return `https://www.youtube.com/embed/${u.searchParams.get('v')}`;
    }
    if (u.pathname.includes('/embed/')) return url;
  } catch {
    return null;
  }
  return null;
}


export const chatApi = {
  // The reply body has the same shape on every status (text/cards/suggestions), so errors are
  // returned as normal bot messages instead of being thrown.
  async send(sessionId, message) {
    const auth = getStoredAuth();
    const headers = { 'Content-Type': 'application/json' };
    if (auth?.accessToken) headers.Authorization = `Bearer ${auth.accessToken}`;
    const res = await fetch(apiUrl('/api/chat'), {
      method: 'POST',
      headers,
      body: JSON.stringify({ sessionId, message }),
    });
    try {
      const body = await res.json();
      return { ...body, error: !res.ok };
    } catch {
      return { text: 'Something went wrong. Please try again.', cards: [], suggestions: [], error: true };
    }
  },
  reset: (sessionId) => fetch(apiUrl(`/api/chat/${sessionId}`), { method: 'DELETE' }).catch(() => {}),
};
