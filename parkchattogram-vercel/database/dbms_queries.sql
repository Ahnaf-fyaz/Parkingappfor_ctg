-- ParkChattogram DBMS Demonstration Queries
-- Covers Joins, Aggregates, GROUP BY / HAVING, Subqueries, Views, Procedures, and Transactions

-- A. SQL JOINS
-- 1. Bookings with renter information
SELECT b.booking_code, b.booking_status, b.total_amount, u.full_name AS renter_name, u.phone
FROM bookings b
INNER JOIN users u ON b.renter_id = u.id;

-- 2. Bookings with parking owner information
SELECT b.booking_code, ps.title, o.full_name AS owner_name, o.email AS owner_email
FROM bookings b
INNER JOIN parking_spaces ps ON b.space_id = ps.id
INNER JOIN users o ON ps.owner_id = o.id;

-- 3. Listing details with images and categories
SELECT ps.id, ps.title, ps.area, pc.name AS category, si.image_url
FROM parking_spaces ps
INNER JOIN parking_categories pc ON ps.category_id = pc.id
LEFT JOIN space_images si ON si.space_id = ps.id AND si.is_primary = TRUE;

-- 4. Payments alongside booking records
SELECT p.transaction_ref, p.payment_method, p.payment_status, p.amount, b.booking_code, b.booking_status
FROM payments p
INNER JOIN bookings b ON p.booking_id = b.id;

-- B. AGGREGATE FUNCTIONS
SELECT
  SUM(CASE WHEN payment_status = 'paid' THEN amount ELSE 0 END) AS total_platform_revenue,
  COUNT(id) AS total_payment_records
FROM payments;

SELECT ps.id, ps.title, ROUND(AVG(r.rating)::numeric, 2) AS avg_rating, COUNT(r.id) AS total_reviews
FROM parking_spaces ps
LEFT JOIN bookings b ON b.space_id = ps.id
LEFT JOIN reviews r ON r.booking_id = b.id
GROUP BY ps.id, ps.title;

-- C. GROUP BY AND HAVING
-- 1. Monthly revenue reports (months with revenue > 0)
SELECT TO_CHAR(paid_at, 'YYYY-MM') AS month, COUNT(*) AS paid_count, SUM(amount) AS monthly_revenue
FROM payments
WHERE payment_status = 'paid'
GROUP BY TO_CHAR(paid_at, 'YYYY-MM')
HAVING SUM(amount) > 0
ORDER BY month;

-- 2. Area-wise parking availability in Chattogram
SELECT area, COUNT(*) AS total_listings, SUM(total_slots) AS total_capacity
FROM parking_spaces
WHERE is_available = TRUE AND is_approved = TRUE
GROUP BY area
HAVING COUNT(*) >= 1
ORDER BY total_capacity DESC;

-- 3. Most frequently booked spaces
SELECT ps.id, ps.title, ps.area, COUNT(b.id) AS booking_count
FROM parking_spaces ps
INNER JOIN bookings b ON b.space_id = ps.id
WHERE b.booking_status <> 'cancelled'
GROUP BY ps.id, ps.title, ps.area
HAVING COUNT(b.id) >= 1
ORDER BY booking_count DESC;

-- D. SUBQUERIES
-- 1. Parking spaces with above-average ratings
SELECT ps.id, ps.title, ps.area, AVG(r.rating) AS space_rating
FROM parking_spaces ps
INNER JOIN bookings b ON b.space_id = ps.id
INNER JOIN reviews r ON r.booking_id = b.id
GROUP BY ps.id, ps.title, ps.area
HAVING AVG(r.rating) > (SELECT AVG(rating) FROM reviews);

-- 2. Owners with highest earnings
SELECT u.id, u.full_name, oev.net_owner_earnings
FROM users u
INNER JOIN Owner_Revenue_View oev ON oev.owner_id = u.id
WHERE oev.net_owner_earnings >= (SELECT COALESCE(AVG(net_owner_earnings), 0) FROM Owner_Revenue_View)
ORDER BY oev.net_owner_earnings DESC;

-- 3. Renters with multiple bookings
SELECT u.id, u.full_name, u.email
FROM users u
WHERE u.id IN (
  SELECT renter_id
  FROM bookings
  GROUP BY renter_id
  HAVING COUNT(*) > 1
);
