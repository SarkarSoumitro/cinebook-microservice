CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    user_email VARCHAR(255) NOT NULL,
    show_id UUID NOT NULL,
    movie_title VARCHAR(200) NOT NULL,
    theater_name VARCHAR(200) NOT NULL,
    screen_name VARCHAR(100) NOT NULL,
    show_time TIMESTAMP NOT NULL,
    status VARCHAR(20) NOT NULL,
    total_amount NUMERIC(10, 2) NOT NULL,
    booking_reference VARCHAR(50) NOT NULL UNIQUE,
    idempotency_key VARCHAR(120) UNIQUE,
    payment_id UUID,
    payment_status VARCHAR(20),
    provider_transaction_id VARCHAR(120),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    confirmed_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS booking_seats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    seat_id UUID NOT NULL,
    show_id UUID NOT NULL,
    seat_row VARCHAR(10) NOT NULL,
    seat_number INT NOT NULL,
    seat_type VARCHAR(30) NOT NULL,
    price_at_booking NUMERIC(10, 2) NOT NULL,
    hold_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_active_booking_seat
    ON booking_seats (show_id, seat_id)
    WHERE hold_status = 'ACTIVE';

CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_booking_seats_show_id ON booking_seats(show_id);

