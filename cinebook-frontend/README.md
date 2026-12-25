# Cinebook — React frontend

React recreation of the `Cinebook — Minimal Frontend-project` prototype
(all 15 `.dc.html` pages rebuilt in React, same layout, colours, spacing,
SVG poster art and demo data).

## Run

```bash
npm install
npm run dev      # development server
npm run build    # production build into dist/
npm run preview  # preview the production build
```

## Pages (prototype → route)

| Prototype file         | Route                      |
| ---------------------- | -------------------------- |
| `Main.dc.html`         | `/`                        |
| `Movies.dc.html`       | `/movies`                  |
| `MovieDetail.dc.html`  | `/movie/midnight-harbor`   |
| `Seats.dc.html`        | `/seats`                   |
| `Bookings.dc.html`     | `/bookings`                |
| `SignIn.dc.html`       | `/signin`                  |
| `Checkout.dc.html`     | `/checkout`                |
| `Confirmation.dc.html` | `/confirmation`            |
| `AdminDashboard.dc.html` | `/admin`                 |
| `AdminMovies.dc.html`  | `/admin/movies`            |
| `AdminMovieForm.dc.html` | `/admin/movies/new`      |
| `AdminShowtimes.dc.html` | `/admin/showtimes`       |
| `AdminHalls.dc.html`   | `/admin/halls`             |
| `AdminBookings.dc.html` | `/admin/bookings`         |
| `AdminUsers.dc.html`   | `/admin/users`             |

## Structure

- `src/pages/` — public pages; `src/pages/admin/` — admin console pages
- `src/components/` — `Header`, `Footer`, `Poster` (SVG poster/hero art),
  `AdminLayout` (admin sidebar)
- `src/data/movies.js` — the 8 demo movies; `src/data/qrRects.js` — ticket QR pattern

Interactive behaviour matches the prototype: genre/status/booking filters,
trailer toggle, showtime day picker, seat selection with price calculation,
payment-method switch, admin movie remove/reset, add/cancel showtime,
hall seat blocking, and the invite-user toggle. Data is demo/local state only.
