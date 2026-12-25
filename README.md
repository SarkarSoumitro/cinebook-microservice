# CineBook

CineBook is a movie ticket booking app. Customers browse movies, pick seats on a seat map, pay through a mock gateway and receive a ticket by email. Admins manage movies, showtimes, bookings and users. An AI assistant answers questions about movies, showtimes and a customer's own bookings.

The backend is six Spring Boot microservices behind an Nginx gateway. The frontend is a React single-page app.

- [Quick start](#quick-start)
- [Architecture](#architecture)
- [How a booking works](#how-a-booking-works)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Development](#development)
- [Troubleshooting](#troubleshooting)
- [Known limitations](#known-limitations)

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, React Router 7, Vite 8 |
| Gateway | Nginx 1.27 |
| Backend | Java 21 (virtual threads), Spring Boot 3.3, Spring Security, Spring Data JPA, Flyway |
| Data | PostgreSQL 16, Redis 7 |
| Messaging | RabbitMQ 3.13 |
| Resilience | Resilience4j |
| External services | Google Gemini (chatbot), Cloudinary (images), any SMTP provider (email) |

## Quick start

### Prerequisites

- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), or Docker Engine with Compose v2
- [Node.js](https://nodejs.org/) 20.19+ or 22.12+

You don't need Java, Maven or PostgreSQL installed. The services are built and run in Docker.

These ports must be free: `80`, `5433`, `5672`, `6379`, `8081`–`8085` and `15672`.

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/cinebook.git
cd cinebook
```

### 2. Create the backend `.env` file

```bash
cd cinebook-backend
cp .env.example .env
```

`JWT_SECRET` is the only blank value you must fill in. Sign-in fails without it. Generate one:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the output into `.env`:

```env
JWT_SECRET=<the generated value>
```

If you aren't setting up email yet, also clear `MAIL_USERNAME` (`MAIL_USERNAME=`). Emails are then written to the notification service's log instead of being sent. The Cloudinary and Gemini keys can stay blank; see [Configuration](#configuration) for what each one enables.

### 3. Build the frontend

Do this before starting Docker, because the gateway serves the files from `cinebook-frontend/dist`.

```bash
cd ../cinebook-frontend
npm install
npm run build
```

### 4. Start everything

```bash
cd ../cinebook-backend
docker compose up --build -d
```

The first build downloads all Maven dependencies, so it takes several minutes. Check progress with:

```bash
docker compose ps
docker compose logs -f
```

### 5. Open the app

Go to **http://localhost**.

Register an account to book as a customer, or sign in as the admin:

| Email | Password |
|---|---|
| `admin@cinebook.com` | `Admin123!` |

The admin account is created on first start from `CINEBOOK_ADMIN_EMAIL` and `CINEBOOK_ADMIN_PASSWORD`. Change these before deploying anywhere public.

The database is seeded with 2 theaters, 2 screens of 60 seats each, 4 movies and 5 shows. The seeded shows start within about 29 hours of the first run. After that, add new ones at **Admin → Showtimes**.

### Stop

```bash
docker compose down      # stop, keep data
docker compose down -v   # stop and delete all data
```

## Architecture

```mermaid
flowchart TB
    Browser["Browser<br/>React app"]
    GW["Nginx API gateway :80<br/>serves the app, routes /api, limits request rate"]

    Browser --> GW

    GW --> Auth["auth-service<br/>:8081"]
    GW --> Catalog["catalog-service<br/>:8082"]
    GW --> Booking["booking-service<br/>:8083"]
    GW --> Chat["chatbot-service<br/>:8086"]

    Booking -->|"validate show and seats"| Catalog
    Booking -->|"charge"| Payment["payment-service<br/>:8084"]
    Chat -->|"movies, shows"| Catalog
    Chat -->|"user's bookings"| Booking
    Chat --> Gemini(["Google Gemini"])

    Auth --> AuthDB[("auth_db")]
    Catalog --> CatalogDB[("catalog_db")]
    Booking --> BookingDB[("booking_db")]
    Payment --> PaymentDB[("payment_db")]

    Catalog --> Redis[("Redis")]
    Booking --> Redis
    Chat --> Redis

    Auth -.-> MQ{{"RabbitMQ"}}
    Catalog -.-> MQ
    Booking <-.-> MQ
    MQ -.-> Payment
    MQ -.-> Notify["notification-service<br/>:8085"]
    Notify --> SMTP(["SMTP server"])
```

Solid lines are direct calls. Dotted lines are asynchronous events.

### Services

| Service | Port | Responsibility | Storage |
|---|---|---|---|
| **api-gateway** | 80 | Single entry point. Serves the built frontend, routes `/api/**`, limits each IP to 30 requests/s plus a burst, and blocks `/internal/**`. | – |
| **auth-service** | 8081 | Registration, sign-in, JWT access tokens, refresh token rotation, user list. | `auth_db` |
| **catalog-service** | 8082 | Movies, theaters, screens, seats, shows and prices. Signs Cloudinary uploads. | `catalog_db`, Redis (movie list cache) |
| **booking-service** | 8083 | Seat locks, bookings, cancellations, expiry of unpaid bookings. | `booking_db`, Redis (seat locks) |
| **payment-service** | 8084 | Mock charges and refunds. Not routed by the gateway. | `payment_db` |
| **notification-service** | 8085 | Sends emails in response to events. | – |
| **chatbot-service** | 8086 | AI assistant. Not published to the host; reachable only through the gateway. | Redis (chat history, rate limit) |

### Design decisions

**One database per service.** All four databases run in one PostgreSQL container, but no service reads another's tables. A booking stores its own copy of the movie title, theater, screen, show time and prices, so it stays accurate if the catalog changes later. Each service manages its schema with Flyway migrations.

**Direct calls only when an answer is needed immediately.** Booking calls catalog and payment over HTTP because checkout can't continue without them. Emails, refunds and show cancellations go through RabbitMQ, so a slow mail server never delays a customer.

**Each service verifies JWTs itself.** Services share `JWT_SECRET`, so checking a token doesn't require a call to auth-service. Access tokens last 15 minutes and refresh tokens 7 days. Each refresh token works once; reusing one revokes all of that user's tokens.

### Events

All events go through one RabbitMQ topic exchange, `cinebook.booking.exchange`.

| Event | Published by | Consumed by | Result |
|---|---|---|---|
| `user.registered` | auth | notification | Welcome email |
| `booking.confirmed` | booking | notification | Ticket email |
| `booking.cancelled` | booking | payment, notification | Refund and cancellation email |
| `booking.expired` | booking | notification | "Hold expired" email |
| `show.cancelled` | catalog | booking | Cancels every confirmed booking for the show, each of which publishes `booking.cancelled` |

### Roles

| Role | Access |
|---|---|
| Guest | Browse movies, showtimes and seat maps; use the chatbot |
| `CUSTOMER` | Everything above, plus booking and cancelling their own tickets |
| `THEATER_ADMIN`, `SUPER_ADMIN` | Everything above, plus the admin console |

## How a booking works

```mermaid
sequenceDiagram
    actor U as Customer
    participant B as booking-service
    participant R as Redis
    participant C as catalog-service
    participant P as payment-service
    participant Q as RabbitMQ

    U->>B: Lock selected seats
    B->>R: Lock all seats or none (5 min)
    B-->>U: Seats locked

    U->>B: Pay (with Idempotency-Key)
    B->>C: Validate show and seats, get prices
    B->>R: Confirm and renew locks
    B->>B: Save booking as PENDING
    B->>P: Charge
    alt Payment succeeds
        B->>B: Mark CONFIRMED
        B->>R: Release locks
        B->>Q: booking.confirmed
        B-->>U: Ticket
    else Payment fails
        B->>B: Mark FAILED, free the seats
        B->>R: Release locks
        B->>Q: booking.cancelled
        B-->>U: 402 Payment failed
    end
```

### Preventing double bookings

Two independent checks protect every seat:

1. **Redis lock.** A Lua script locks all the selected seats in one atomic step. If anyone else holds one of them, nothing is locked and the customer gets a `409 Conflict`. Locks expire after 5 minutes, so abandoned checkouts free their seats automatically.
2. **Database constraint.** A partial unique index allows only one active hold per seat per show. Even if Redis lost its data, PostgreSQL would reject the second booking.

### Other safeguards

- **No double charges.** Repeating a request with the same `Idempotency-Key` returns the original booking and payment.
- **No database transaction stays open during payment.** The booking is saved as `PENDING`, the payment call runs, and a second transaction records the result.
- **Unpaid bookings expire.** Every 2 minutes, a job expires bookings that have been `PENDING` for more than 10 minutes.
- **Prices come from the server.** The total is calculated from catalog-service prices, never from the browser.

Booking statuses are `PENDING`, `CONFIRMED`, `FAILED`, `CANCELLED` and `EXPIRED`. A booking can include 1 to 6 seats.

### The chatbot

The chatbot gives Gemini a small set of read-only tools: search movies, get a movie, get showtimes and get my bookings. Movie and booking cards are built from data the tools returned, not from text the model wrote. The assistant can't book, pay or cancel, and it sees bookings only for the signed-in user, using that user's own token.

Chat history is kept in Redis for 60 minutes. Each user, or IP address for guests, can send 20 messages a minute.

## Configuration

Backend settings live in `cinebook-backend/.env`, which Git ignores. [`.env.example`](cinebook-backend/.env.example) lists all of them.

| Variables | Required | If not set |
|---|---|---|
| `JWT_SECRET` | **Yes**, at least 32 characters | Sign-in and registration fail |
| `CINEBOOK_ADMIN_EMAIL`, `CINEBOOK_ADMIN_PASSWORD` | No | Defaults shown in [Quick start](#5-open-the-app) |
| `POSTGRES_*`, `REDIS_PASSWORD`, `RABBITMQ_*` | No | Local development defaults |
| `MAIL_*` | No | With `MAIL_USERNAME` blank, emails are logged, not sent |
| `CLOUDINARY_*` | No | Admins can't upload posters or banners |
| `GEMINI_API_KEY` | No | The chatbot replies that it's unavailable |
| `GEMINI_MODEL`, `CHAT_RATE_LIMIT_PER_MIN` | No | `gemini-3.5-flash-lite`, `20` |

Where to get the optional keys:

- **Gemini:** [Google AI Studio](https://aistudio.google.com/apikey)
- **Cloudinary:** your [Cloudinary console](https://console.cloudinary.com/)
- **Gmail:** turn on 2-Step Verification, then create an [App Password](https://myaccount.google.com/apppasswords). `.env.example` also covers Resend and Mailpit.

After changing `.env`, run `docker compose up -d` again to apply it.

The frontend needs no configuration by default. See [`cinebook-frontend/.env.example`](cinebook-frontend/.env.example) if you serve it separately from the gateway.

## API reference

All paths are relative to `http://localhost`. Send the access token as `Authorization: Bearer <token>`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create an account |
| POST | `/api/auth/login` | Public | Sign in |
| POST | `/api/auth/refresh` | Public | Exchange a refresh token for new tokens |
| GET | `/api/auth/users` | Admin | List users |
| GET | `/api/movies` | Public | List active movies |
| GET | `/api/movies/{id}` | Public | Get a movie |
| GET | `/api/movies/all` | Admin | List movies, including archived ones |
| POST | `/api/movies` | Admin | Create a movie |
| PUT | `/api/movies/{id}` | Admin | Update a movie |
| DELETE | `/api/movies/{id}` | Admin | Archive a movie |
| DELETE | `/api/movies/{id}/permanent` | Admin | Delete a movie and its shows, cancelling their bookings |
| GET | `/api/shows?movieId={id}` | Public | List shows; `movieId` is optional |
| GET | `/api/shows/{showId}/seats` | Public | Seat layout and prices |
| GET | `/api/shows/screens` | Public | List screens |
| GET | `/api/shows/screens/{screenId}/seats` | Public | Seats in a screen |
| POST | `/api/shows` | Admin | Create a show |
| DELETE | `/api/shows/{showId}` | Admin | Cancel a show and its bookings |
| GET | `/api/media/cloudinary-signature` | Admin | Sign an image upload |
| GET | `/api/shows/{showId}/seats/availability` | Public | Locked and booked seat IDs |
| GET | `/api/shows/{showId}/seats/{seatId}/lock-status` | Public | Lock state of one seat |
| POST | `/api/shows/{showId}/seats/lock` | Signed in | Lock seats for 5 minutes |
| POST | `/api/shows/{showId}/seats/release` | Signed in | Release your locks |
| POST | `/api/bookings` | Signed in | Book and pay; accepts an `Idempotency-Key` header |
| GET | `/api/bookings/my` | Signed in | Your bookings |
| POST | `/api/bookings/{bookingId}/cancel` | Signed in | Cancel your confirmed booking |
| GET | `/api/bookings/admin` | Admin | List all bookings |
| POST | `/api/chat` | Public | Send a chatbot message |
| DELETE | `/api/chat/{sessionId}` | Public | Clear a chat |

Seat changes are also broadcast over STOMP/SockJS at `/api/ws`, on the topic `/topic/shows/{showId}/seats`.

## Development

### Project structure

```text
.
├── cinebook-backend/
│   ├── api-gateway/nginx.conf      # Routing and rate limits
│   ├── auth-service/
│   ├── booking-service/
│   ├── catalog-service/
│   ├── chatbot-service/
│   ├── notification-service/
│   ├── payment-service/
│   ├── infra/postgres/             # Creates the four databases
│   ├── docker-compose.yml
│   ├── pom.xml                     # Parent Maven project
│   └── .env.example
└── cinebook-frontend/
    └── src/
        ├── api/client.js           # All API calls and token refresh
        ├── components/             # Shared UI and the chat widget
        ├── context/                # Auth state
        └── pages/                  # Customer pages, admin/ for the console
```

### Frontend with live reload

With the backend running:

```bash
cd cinebook-frontend
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` to the gateway on port 80. To update the version served at http://localhost, run `npm run build`.

### Rebuild one backend service

```bash
cd cinebook-backend
docker compose up --build -d booking-service
```

### Useful addresses

| What | Where | Credentials (defaults) |
|---|---|---|
| RabbitMQ console | http://localhost:15672 | `cinebook` / `cinebook_pass` |
| PostgreSQL | `localhost:5433` | `cinebook_user` / `cinebook_pass` |
| Redis | `localhost:6379` | password `redis_pass` |
| Auth API docs | http://localhost:8081/swagger-ui/index.html | – |
| Catalog API docs | http://localhost:8082/swagger-ui/index.html | – |

## Troubleshooting

| Problem | Fix |
|---|---|
| `http://localhost` shows an error instead of the app | The frontend isn't built. Run `npm run build` in `cinebook-frontend`, then `docker compose up -d --force-recreate api-gateway`. |
| `port is already allocated` | Another program is using that port. Stop it, or change the left-hand number under `ports` in `docker-compose.yml`. |
| Sign-in or registration returns a 500 error | Set `JWT_SECRET` to at least 32 characters and run `docker compose up -d`. |
| `502 Bad Gateway` just after starting | The services are still starting. Wait a minute, then check `docker compose ps`. |
| Database login fails after changing `POSTGRES_PASSWORD` | PostgreSQL keeps the password from its first start. Run `docker compose down -v` to recreate it, which **deletes all data**. |
| No emails arrive | Check `docker compose logs notification-service`. |
| No upcoming shows | The seeded shows have passed. Add new ones at **Admin → Showtimes**. |

## Known limitations

CineBook is a demo project. Before using it in production, note that:

- **Payments are simulated.** Only `mock` mode exists, and no money moves. Don't enter real card details.
- **Internal endpoints are exposed on the host.** The gateway blocks `/internal/**`, but Compose also publishes ports 8081–8085 directly. Remove those `ports` entries when deploying.
- **There is no HTTPS.** Put a TLS-terminating proxy in front of the gateway.
- **The seat map polls every 2 seconds.** The backend broadcasts live updates, but the frontend doesn't use them yet.
- **The waitlist isn't finished.** The gateway route and email handler exist, but nothing creates waitlist entries.
- **Automated tests cover only the chatbot service.**
