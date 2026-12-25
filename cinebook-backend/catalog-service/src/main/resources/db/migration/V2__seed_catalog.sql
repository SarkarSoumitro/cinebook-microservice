-- Seed sample theaters, screens, 60 seats (A1-F10), movies, and upcoming shows
INSERT INTO theaters (id, name, city, address)
VALUES
    ('11111111-1111-1111-1111-111111111111', 'Cinebook Downtown', 'Dhaka', '120 Gulshan Ave'),
    ('22222222-2222-2222-2222-222222222222', 'Cinebook Riverside', 'Dhaka', '45 Banani Lake Rd')
ON CONFLICT (id) DO NOTHING;

INSERT INTO screens (id, theater_id, name, total_seats)
VALUES
    ('33333333-3333-3333-3333-333333333331', '11111111-1111-1111-1111-111111111111', 'Hall 1', 60),
    ('33333333-3333-3333-3333-333333333332', '22222222-2222-2222-2222-222222222222', 'Dolby Atmos', 60)
ON CONFLICT (id) DO NOTHING;

-- Generate 60 seats (rows A-F, numbers 1-10) for Hall 1
INSERT INTO seats (screen_id, seat_row, seat_number, seat_type)
SELECT
    '33333333-3333-3333-3333-333333333331',
    r,
    n,
    CASE WHEN r IN ('D', 'E', 'F') THEN 'PREMIUM' ELSE 'REGULAR' END
FROM unnest(ARRAY['A','B','C','D','E','F']) AS r
CROSS JOIN generate_series(1, 10) AS n
ON CONFLICT (screen_id, seat_row, seat_number) DO NOTHING;

-- Generate 60 seats for Dolby Atmos
INSERT INTO seats (screen_id, seat_row, seat_number, seat_type)
SELECT
    '33333333-3333-3333-3333-333333333332',
    r,
    n,
    CASE WHEN r IN ('D', 'E', 'F') THEN 'PREMIUM' ELSE 'REGULAR' END
FROM unnest(ARRAY['A','B','C','D','E','F']) AS r
CROSS JOIN generate_series(1, 10) AS n
ON CONFLICT (screen_id, seat_row, seat_number) DO NOTHING;

INSERT INTO movies (id, title, description, genre, language, duration_minutes, release_date, censor_rating, poster_url, trailer_url, is_active)
VALUES
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'Midnight Harbor', 'A night-shift harbor inspector finds a shipping manifest that should not exist, and a city that would rather he stopped asking.', 'Thriller', 'English', 128, '2026-12-05', 'PG-13', NULL, 'https://www.youtube.com/watch?v=YoHD9XEInc0', TRUE),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'The Last Orchard', 'Two estranged siblings return to their family orchard to save the final harvest before winter.', 'Drama', 'English', 114, '2026-11-20', 'PG', NULL, 'https://www.youtube.com/watch?v=zSWdZVtXT7E', TRUE),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 'Neon Drift', 'An underground courier races through a rain-soaked megacity to deliver an encrypted drive.', 'Sci-Fi', 'English', 122, '2026-12-01', 'PG-13', NULL, 'https://www.youtube.com/watch?v=8g18jFHCLXk', TRUE),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4', 'Quiet Frequency', 'A radio astronomer intercepts a repeating signal from beneath the Arctic ice sheet.', 'Mystery', 'English', 119, '2026-11-28', 'PG-13', NULL, 'https://www.youtube.com/watch?v=EXeTwQWrcwY', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO shows (id, movie_id, screen_id, start_time, end_time, base_price, status)
VALUES
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '33333333-3333-3333-3333-333333333331', NOW() + interval '4 hours', NOW() + interval '6 hours 8 minutes', 12.00, 'SCHEDULED'),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '33333333-3333-3333-3333-333333333332', NOW() + interval '1 day 2 hours', NOW() + interval '1 day 4 hours 8 minutes', 15.00, 'SCHEDULED'),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '33333333-3333-3333-3333-333333333331', NOW() + interval '6 hours', NOW() + interval '7 hours 54 minutes', 12.00, 'SCHEDULED'),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb4', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', '33333333-3333-3333-3333-333333333332', NOW() + interval '8 hours', NOW() + interval '10 hours 2 minutes', 15.00, 'SCHEDULED'),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb5', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4', '33333333-3333-3333-3333-333333333331', NOW() + interval '1 day 5 hours', NOW() + interval '1 day 6 hours 59 minutes', 12.00, 'SCHEDULED')
ON CONFLICT (id) DO NOTHING;

INSERT INTO show_seat_pricing (show_id, seat_type, price)
VALUES
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'PREMIUM', 15.00),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'PREMIUM', 18.00),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', 'PREMIUM', 15.00),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb4', 'PREMIUM', 18.00),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb5', 'PREMIUM', 15.00)
ON CONFLICT (show_id, seat_type) DO NOTHING;

