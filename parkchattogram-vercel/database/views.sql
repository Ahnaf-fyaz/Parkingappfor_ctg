-- ParkChattogram Database Views

CREATE OR REPLACE VIEW Booking_Summary_View AS
SELECT
  b.id AS booking_id,
  b.booking_code,
  b.start_time,
  b.end_time,
  b.pricing_mode,
  b.total_amount,
  b.booking_status,
  b.vehicle_plate,
  b.vehicle_model,
  b.created_at AS booking_created_at,
  r.id AS renter_id,
  r.full_name AS renter_name,
  r.email AS renter_email,
  r.phone AS renter_phone,
  ps.id AS space_id,
  ps.title AS space_title,
  ps.area AS space_area,
  ps.address AS space_address,
  ps.parking_type,
  pc.name AS category_name,
  o.id AS owner_id,
  o.full_name AS owner_name,
  o.email AS owner_email,
  COALESCE(p.payment_status, 'unpaid') AS payment_status,
  p.payment_method,
  p.transaction_ref,
  p.paid_at
FROM bookings b
INNER JOIN users r ON b.renter_id = r.id
INNER JOIN parking_spaces ps ON b.space_id = ps.id
INNER JOIN parking_categories pc ON ps.category_id = pc.id
INNER JOIN users o ON ps.owner_id = o.id
LEFT JOIN payments p ON b.id = p.booking_id;

CREATE OR REPLACE VIEW Owner_Revenue_View AS
SELECT
  o.id AS owner_id,
  o.full_name AS owner_name,
  o.email AS owner_email,
  COUNT(DISTINCT ps.id) AS total_listings,
  COUNT(DISTINCT b.id) AS total_bookings,
  COUNT(DISTINCT CASE WHEN b.booking_status = 'completed' THEN b.id END) AS completed_bookings,
  COALESCE(SUM(CASE WHEN p.payment_status = 'paid' THEN p.amount ELSE 0 END), 0) AS gross_revenue,
  COALESCE(SUM(CASE WHEN p.payment_status = 'paid' THEN p.platform_fee ELSE 0 END), 0) AS total_platform_fee,
  COALESCE(SUM(CASE WHEN p.payment_status = 'paid' THEN p.owner_payout ELSE 0 END), 0) AS net_owner_earnings
FROM users o
LEFT JOIN parking_spaces ps ON ps.owner_id = o.id
LEFT JOIN bookings b ON b.space_id = ps.id
LEFT JOIN payments p ON p.booking_id = b.id
WHERE o.role = 'owner'
GROUP BY o.id, o.full_name, o.email;

CREATE OR REPLACE VIEW Parking_Listing_View AS
SELECT
  ps.id AS space_id,
  ps.title,
  ps.description,
  ps.address,
  ps.area,
  ps.city,
  ps.price_per_hour,
  ps.price_per_day,
  ps.total_slots,
  ps.parking_type,
  ps.vehicle_size,
  ps.amenities,
  ps.is_available,
  ps.is_approved,
  ps.created_at,
  pc.id AS category_id,
  pc.name AS category_name,
  o.id AS owner_id,
  o.full_name AS owner_name,
  (
    SELECT si.image_url
    FROM space_images si
    WHERE si.space_id = ps.id
    ORDER BY si.is_primary DESC, si.sort_order ASC, si.id ASC
    LIMIT 1
  ) AS primary_image,
  ROUND(COALESCE(AVG(rv.rating), 0)::numeric, 2) AS avg_rating,
  COUNT(DISTINCT rv.id) AS review_count,
  COUNT(DISTINCT CASE WHEN b.booking_status IN ('confirmed', 'completed') THEN b.id END) AS confirmed_booking_count
FROM parking_spaces ps
INNER JOIN parking_categories pc ON ps.category_id = pc.id
INNER JOIN users o ON ps.owner_id = o.id
LEFT JOIN bookings b ON b.space_id = ps.id
LEFT JOIN reviews rv ON rv.booking_id = b.id
GROUP BY ps.id, pc.id, pc.name, o.id, o.full_name;

CREATE OR REPLACE VIEW Payment_Summary_View AS
SELECT
  p.id AS payment_id,
  p.transaction_ref,
  p.amount,
  p.platform_fee,
  p.owner_payout,
  p.payment_method,
  p.payment_status,
  p.paid_at,
  p.created_at,
  b.id AS booking_id,
  b.booking_code,
  b.booking_status,
  b.start_time,
  b.end_time,
  ps.id AS space_id,
  ps.title AS space_title,
  ps.area AS space_area,
  payer.id AS payer_id,
  payer.full_name AS payer_name,
  payer.email AS payer_email,
  owner_u.id AS owner_id,
  owner_u.full_name AS owner_name
FROM payments p
INNER JOIN bookings b ON p.booking_id = b.id
INNER JOIN parking_spaces ps ON b.space_id = ps.id
INNER JOIN users payer ON p.payer_id = payer.id
INNER JOIN users owner_u ON ps.owner_id = owner_u.id;
