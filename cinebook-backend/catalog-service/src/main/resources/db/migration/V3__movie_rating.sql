-- Frontend movie cards/detail read a `rating` field; seed movies carry the same
-- scores as the frontend mock catalogue (src/data/movies.js).
ALTER TABLE movies ADD COLUMN IF NOT EXISTS rating NUMERIC(3,1);

UPDATE movies SET rating = 8.4 WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1';
UPDATE movies SET rating = 8.1 WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2';
UPDATE movies SET rating = 7.9 WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3';
UPDATE movies SET rating = 8.2 WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4';
