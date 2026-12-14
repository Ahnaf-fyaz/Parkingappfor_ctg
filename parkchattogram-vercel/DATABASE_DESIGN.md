# ParkChattogram — Database Design & Normalization

## 1. Relational Normalization (1NF to 3NF)

### First Normal Form (1NF)
- Every table has an atomic surrogate primary key (`id SERIAL PRIMARY KEY`).
- Multi-valued attributes such as listing photos are extracted out of `parking_spaces` into `space_images(id, space_id, image_url, is_primary, sort_order)`.

### Second Normal Form (2NF)
- All tables use single-column primary keys (`id`), eliminating partial key dependencies.
- Category metadata (`description`, `vehicle_type`) is factored into `parking_categories` rather than repeated across every row in `parking_spaces`.

### Third Normal Form (3NF)
- Non-key attributes depend exclusively on the primary key of their respective relation:
  - `reviews` stores only `booking_id`, rating and comment. The space and renter come from the booking.
  - `total_amount`, `amount`, `platform_fee` and `owner_payout` are kept on purpose as a record of the price at the time of the transaction.
  - Owner contact details (`full_name`, `email`, `phone`) live solely in `users`, referenced by `parking_spaces.owner_id`.
  - Payment settlement breakdown (`platform_fee`, `owner_payout`, `transaction_ref`) lives in `payments`, separated from `bookings`.
  - Derived summaries (average rating, total earnings, booking counts) are never redundantly stored in base tables; instead they are computed dynamically via SQL Views (`Parking_Listing_View`, `Owner_Revenue_View`).

---

## 2. Indexes Implemented (`schema.sql` & `src/db/schema.ts`)

| Index Name | Table & Columns | Purpose |
| :--- | :--- | :--- |
| `idx_spaces_location` | `parking_spaces(area, city)` | Accelerates Chattogram neighborhood search (`GEC Circle`, `Agrabad`, etc.) |
| `idx_spaces_owner` | `parking_spaces(owner_id)` | Fast owner listing lookups |
| `idx_spaces_category` | `parking_spaces(category_id)` | Category filtering |
| `idx_spaces_available` | `parking_spaces(is_available, is_approved)` | Marketplace availability filter |
| `idx_bookings_renter` | `bookings(renter_id)` | Renter dashboard history |
| `idx_bookings_space` | `bookings(space_id)` | Owner booking management |
| `idx_bookings_status` | `bookings(booking_status)` | Pending/confirmed/completed filtering |
| `idx_bookings_dates` | `bookings(space_id, start_time, end_time)` | Composite index for overlap conflict detection |
| `idx_payments_status` | `payments(payment_status)` | Revenue aggregation and admin payment audits |

---

## 3. Views, Stored Procedures, Triggers & Transactions

- **Views (`database/views.sql`)**:
  - `Booking_Summary_View`
  - `Owner_Revenue_View`
  - `Parking_Listing_View`
  - `Payment_Summary_View`
- **Stored Procedures (`database/procedures.sql`)**:
  - `create_booking_proc(...)`: Locks the target `parking_spaces` row (`FOR UPDATE`), checks overlapping reservations (`start_time < p_end_time AND end_time > p_start_time`), computes server-authoritative BDT pricing, and inserts the booking.
  - `cancel_booking_proc(p_booking_id, p_actor_id)`: Verifies authorization, cancels the booking, and updates any paid `payments` record to `'refunded'`.
  - `generate_owner_revenue_report(p_owner_id)`: Aggregates monthly gross revenue, 10% platform fees, and net owner payouts.
- **Triggers (`database/triggers.sql`)**:
  - `trg_bookings_after_insert` & `trg_bookings_before_status_update`: Automatically notify owners/renters and record `audit_logs`.
  - `trg_payments_audit_notify`: Automatically notifies owners upon payment completion/refund and logs audit entries.
  - `trg_reviews_audit_notify`: Automatically notifies owners when a review is posted.
  - `trg_parking_spaces_updated_at`: Maintains `updated_at` consistency on row modifications.
