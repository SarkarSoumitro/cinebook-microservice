import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Home from './pages/Home';
import Movies from './pages/Movies';
import MovieDetail from './pages/MovieDetail';
import Seats from './pages/Seats';
import ShowtimesPage from './pages/ShowtimesPage';
import Bookings from './pages/Bookings';
import SignIn from './pages/SignIn';
import Checkout from './pages/Checkout';
import Confirmation from './pages/Confirmation';
import Dashboard from './pages/admin/Dashboard';
import AdminMovies from './pages/admin/AdminMovies';
import MovieForm from './pages/admin/MovieForm';
import Showtimes from './pages/admin/Showtimes';
import Halls from './pages/admin/Halls';
import AdminBookings from './pages/admin/AdminBookings';
import Users from './pages/admin/Users';
import AdminRoute from './components/AdminRoute';
import ChatWidget from './components/chat/ChatWidget';

// Browser tab titles, matching the prototype pages.
const TITLES = {
  '/': 'Cinebook — Home',
  '/movies': 'Cinebook — Movies',
  '/showtimes': 'Cinebook — Showtimes',
  '/seats': 'Cinebook — Select seats',
  '/bookings': 'Cinebook — My bookings',
  '/signin': 'Cinebook — Sign in',
  '/checkout': 'Cinebook — Checkout',
  '/confirmation': 'Cinebook — Booking confirmed',
  '/admin': 'Cinebook Admin — Dashboard',
  '/admin/movies': 'Cinebook Admin — Movies',
  '/admin/movies/new': 'Cinebook Admin — Movie details',
  '/admin/showtimes': 'Cinebook Admin — Showtimes',
  '/admin/halls': 'Cinebook Admin — Halls and seats',
  '/admin/bookings': 'Cinebook Admin — Bookings',
  '/admin/users': 'Cinebook Admin — Users and roles',
};

// On every navigation: update the tab title and scroll to the top of the
// new page (or to the #anchor target). Without this, React Router keeps
// the old scroll position, so clicked pages appear to "do nothing".
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    document.title = TITLES[pathname] || 'Cinebook';
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) { el.scrollIntoView(); return; }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

// Routes mirror the 15 prototype pages (.dc.html files) one-to-one.
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Public website */}
          <Route path="/" element={<Home />} />
          <Route path="/movies" element={<Movies />} />
          <Route path="/movie/:id" element={<MovieDetail />} />
          <Route path="/showtimes" element={<ShowtimesPage />} />
        <Route path="/seats" element={<Seats />} />
        <Route path="/bookings" element={<Bookings />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/confirmation" element={<Confirmation />} />
        {/* Admin console */}
        <Route path="/admin" element={<AdminRoute><Dashboard /></AdminRoute>} />
        <Route path="/admin/movies" element={<AdminRoute><AdminMovies /></AdminRoute>} />
        <Route path="/admin/movies/new" element={<AdminRoute><MovieForm /></AdminRoute>} />
        <Route path="/admin/movies/:id/edit" element={<AdminRoute><MovieForm /></AdminRoute>} />
        <Route path="/admin/showtimes" element={<AdminRoute><Showtimes /></AdminRoute>} />
        <Route path="/admin/halls" element={<AdminRoute><Halls /></AdminRoute>} />
        <Route path="/admin/bookings" element={<AdminRoute><AdminBookings /></AdminRoute>} />
        <Route path="/admin/users" element={<AdminRoute><Users /></AdminRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ChatWidget />
      </BrowserRouter>
    </AuthProvider>
  );
}
