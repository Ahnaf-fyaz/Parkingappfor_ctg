-- ParkChattogram Stored Procedures & Functions (PostgreSQL)

-- Highest number of bookings running at the same moment inside a time window.
-- The count can only rise when a booking starts, so only those moments are checked.
CREATE OR REPLACE FUNCTION peak_bookings(
  p_space_id INTEGER,
  p_start TIMESTAMPTZ,
  p_end TIMESTAMPTZ,
  p_statuses TEXT[],
  p_exclude_id INTEGER DEFAULT NULL
)
RETURNS INTEGER AS $$
  WITH overlapping AS (
    SELECT start_time, end_time FROM bookings
    WHERE space_id = p_space_id
      AND booking_status = ANY(p_statuses)
      AND id IS DISTINCT FROM p_exclude_id
      AND start_time < p_end AND end_time > p_start
  ),
  moments AS (
    SELECT p_start AS t
    UNION
    SELECT start_time FROM overlapping WHERE start_time > p_start
  )
  SELECT COALESCE(MAX(c), 0)::INTEGER
  FROM (
    SELECT COUNT(o.start_time) AS c
    FROM moments m
    LEFT JOIN overlapping o ON o.start_time <= m.t AND o.end_time > m.t
    GROUP BY m.t
  ) counts;
$$ LANGUAGE sql STABLE;

-- 1. Create a booking with row-level locking to prevent concurrent double-booking
CREATE OR REPLACE FUNCTION create_booking_proc(
  p_renter_id INTEGER,
  p_space_id INTEGER,
  p_vehicle_plate TEXT,
  p_vehicle_model TEXT,
  p_start_time TIMESTAMPTZ,
  p_end_time TIMESTAMPTZ,
  p_pricing_mode TEXT,
  p_notes TEXT DEFAULT NULL
)
RETURNS TABLE(booking_id INTEGER, booking_code TEXT, total_amount INTEGER) AS $$
DECLARE
  v_total_slots INTEGER;
  v_price_hour INTEGER;
  v_price_day INTEGER;
  v_is_available BOOLEAN;
  v_is_approved BOOLEAN;
  v_owner_id INTEGER;
  v_overlap_count INTEGER;
  v_hours NUMERIC;
  v_days NUMERIC;
  v_amount INTEGER;
  v_code TEXT;
  v_new_id INTEGER;
BEGIN
  IF p_end_time <= p_start_time THEN
    RAISE EXCEPTION 'End time must be after start time';
  END IF;

  -- 5 minute grace so that 'start now' still works
  IF p_start_time < NOW() - INTERVAL '5 minutes' THEN
    RAISE EXCEPTION 'Start time cannot be in the past';
  END IF;

  -- Lock the parking space row to serialize concurrent booking checks
  SELECT ps.total_slots, ps.price_per_hour, ps.price_per_day, ps.is_available, ps.is_approved, ps.owner_id
  INTO v_total_slots, v_price_hour, v_price_day, v_is_available, v_is_approved, v_owner_id
  FROM parking_spaces ps
  WHERE ps.id = p_space_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Parking space not found';
  END IF;

  IF NOT v_is_available OR NOT v_is_approved THEN
    RAISE EXCEPTION 'Parking space is currently unavailable';
  END IF;

  IF v_owner_id = p_renter_id THEN
    RAISE EXCEPTION 'Owners cannot book their own parking space';
  END IF;

  v_overlap_count := peak_bookings(p_space_id, p_start_time, p_end_time, ARRAY['pending', 'confirmed']);

  IF v_overlap_count >= v_total_slots THEN
    RAISE EXCEPTION 'Selected time slot is already booked (conflict detected)';
  END IF;

  v_hours := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (p_end_time - p_start_time)) / 3600.0));
  v_days := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (p_end_time - p_start_time)) / 86400.0));

  IF p_pricing_mode = 'daily' THEN
    v_amount := (v_days * v_price_day)::INTEGER;
  ELSE
    v_amount := (v_hours * v_price_hour)::INTEGER;
  END IF;

  v_code := 'CTG-' || TO_CHAR(NOW(), 'YYMM') || '-' || LPAD((FLOOR(RANDOM() * 90000 + 10000))::TEXT, 5, '0');

  INSERT INTO bookings (
    booking_code, renter_id, space_id, vehicle_plate, vehicle_model,
    start_time, end_time, pricing_mode, total_amount, booking_status, notes
  )
  VALUES (
    v_code, p_renter_id, p_space_id, p_vehicle_plate, p_vehicle_model,
    p_start_time, p_end_time, p_pricing_mode, v_amount, 'pending', p_notes
  )
  RETURNING id INTO v_new_id;

  RETURN QUERY SELECT v_new_id, v_code, v_amount;
END;
$$ LANGUAGE plpgsql;

-- 2. Cancel a booking and refund associated paid payment atomically
CREATE OR REPLACE PROCEDURE cancel_booking_proc(
  p_booking_id INTEGER,
  p_actor_id INTEGER
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_renter_id INTEGER;
  v_owner_id INTEGER;
  v_status TEXT;
BEGIN
  SELECT b.renter_id, ps.owner_id, b.booking_status
  INTO v_renter_id, v_owner_id, v_status
  FROM bookings b
  INNER JOIN parking_spaces ps ON ps.id = b.space_id
  WHERE b.id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF p_actor_id <> v_renter_id AND p_actor_id <> v_owner_id THEN
    RAISE EXCEPTION 'Unauthorized to cancel this booking';
  END IF;

  IF v_status IN ('cancelled', 'completed', 'rejected') THEN
    RAISE EXCEPTION 'Booking with status % cannot be cancelled', v_status;
  END IF;

  UPDATE bookings
  SET booking_status = 'cancelled', updated_at = NOW()
  WHERE id = p_booking_id;

  UPDATE payments
  SET payment_status = 'refunded'
  WHERE booking_id = p_booking_id AND payment_status = 'paid';
END;
$$;

-- 3. Generate owner revenue report grouped by month
CREATE OR REPLACE FUNCTION generate_owner_revenue_report(p_owner_id INTEGER)
RETURNS TABLE(
  month_label TEXT,
  total_bookings BIGINT,
  gross_revenue BIGINT,
  platform_fees BIGINT,
  net_payout BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    TO_CHAR(DATE_TRUNC('month', b.start_time), 'YYYY-MM') AS month_label,
    COUNT(b.id)::BIGINT AS total_bookings,
    COALESCE(SUM(CASE WHEN p.payment_status = 'paid' THEN p.amount ELSE 0 END), 0)::BIGINT AS gross_revenue,
    COALESCE(SUM(CASE WHEN p.payment_status = 'paid' THEN p.platform_fee ELSE 0 END), 0)::BIGINT AS platform_fees,
    COALESCE(SUM(CASE WHEN p.payment_status = 'paid' THEN p.owner_payout ELSE 0 END), 0)::BIGINT AS net_payout
  FROM bookings b
  INNER JOIN parking_spaces ps ON ps.id = b.space_id
  LEFT JOIN payments p ON p.booking_id = b.id
  WHERE ps.owner_id = p_owner_id
    AND b.booking_status <> 'cancelled'
  GROUP BY DATE_TRUNC('month', b.start_time)
  ORDER BY DATE_TRUNC('month', b.start_time) DESC;
END;
$$ LANGUAGE plpgsql;
