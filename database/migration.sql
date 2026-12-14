-- Run ONCE on a database created by the OLD version of this project.
-- Then run views.sql, procedures.sql and triggers.sql again (in that order).
-- Old times are read as UTC, which is how the app stored them.
BEGIN;
SET LOCAL timezone = 'UTC';

DROP VIEW IF EXISTS Booking_Summary_View, Owner_Revenue_View, Parking_Listing_View, Payment_Summary_View CASCADE;
DROP FUNCTION IF EXISTS create_booking_proc(INTEGER, INTEGER, TEXT, TEXT, TIMESTAMP, TIMESTAMP, TEXT, TEXT);

DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT table_name, column_name FROM information_schema.columns
           WHERE table_schema = 'public' AND data_type = 'timestamp without time zone'
             AND table_name IN ('users','parking_categories','parking_spaces','bookings','payments','reviews','notifications','audit_logs')
  LOOP
    EXECUTE format('ALTER TABLE %I ALTER COLUMN %I TYPE TIMESTAMPTZ USING %I AT TIME ZONE ''UTC''', r.table_name, r.column_name, r.column_name);
  END LOOP;
END $$;

ALTER TABLE reviews DROP COLUMN IF EXISTS space_id, DROP COLUMN IF EXISTS renter_id;

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('renter', 'owner', 'admin'));
ALTER TABLE parking_spaces DROP CONSTRAINT IF EXISTS parking_spaces_price_per_hour_check;
ALTER TABLE parking_spaces ADD CONSTRAINT parking_spaces_price_per_hour_check CHECK (price_per_hour > 0);
ALTER TABLE parking_spaces DROP CONSTRAINT IF EXISTS parking_spaces_price_per_day_check;
ALTER TABLE parking_spaces ADD CONSTRAINT parking_spaces_price_per_day_check CHECK (price_per_day > 0);
ALTER TABLE parking_spaces DROP CONSTRAINT IF EXISTS parking_spaces_total_slots_check;
ALTER TABLE parking_spaces ADD CONSTRAINT parking_spaces_total_slots_check CHECK (total_slots >= 1);
ALTER TABLE parking_spaces DROP CONSTRAINT IF EXISTS parking_spaces_parking_type_check;
ALTER TABLE parking_spaces ADD CONSTRAINT parking_spaces_parking_type_check CHECK (parking_type IN ('covered', 'open', 'basement', 'driveway'));
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_pricing_mode_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_pricing_mode_check CHECK (pricing_mode IN ('hourly', 'daily'));
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_total_amount_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_total_amount_check CHECK (total_amount > 0);
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_booking_status_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_booking_status_check CHECK (booking_status IN ('pending', 'confirmed', 'rejected', 'completed', 'cancelled'));
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS chk_booking_time_range;
ALTER TABLE bookings ADD CONSTRAINT chk_booking_time_range CHECK (end_time > start_time);
ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_amount_check;
ALTER TABLE payments ADD CONSTRAINT payments_amount_check CHECK (amount > 0);
ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_payment_method_check;
ALTER TABLE payments ADD CONSTRAINT payments_payment_method_check CHECK (payment_method IN ('bKash', 'Nagad', 'Card', 'Rocket'));
ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_payment_status_check;
ALTER TABLE payments ADD CONSTRAINT payments_payment_status_check CHECK (payment_status IN ('pending', 'paid', 'refunded', 'failed'));
ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_rating_check;
ALTER TABLE reviews ADD CONSTRAINT reviews_rating_check CHECK (rating BETWEEN 1 AND 5);

COMMIT;
