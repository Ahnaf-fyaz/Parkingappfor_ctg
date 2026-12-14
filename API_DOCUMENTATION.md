# ParkChattogram — REST API Documentation

All endpoints are served under `/api/*`. Protected endpoints require `Authorization: Bearer <token>` (either a server-issued JWT from `/api/auth/login` or a Firebase ID token).

## Authentication
- `POST /api/auth/register` — Register a new `renter` or `owner` account (`bcryptjs` password hash + JWT).
- `POST /api/auth/login` — Authenticate with email/password (`bcryptjs.compare` + JWT).
- `POST /api/auth/firebase-sync` — Sync Google Sign-In user into PostgreSQL `users` table.
- `GET /api/auth/me` — Return the authenticated user profile (password hashes are never exposed).

## Parking Spaces
- `GET /api/spaces` — Search and filter spaces (`q`, `area`, `parkingType`, `categoryId`, `maxPrice`, `startTime`, `endTime`, `sortBy`, `page`, `limit`).
- `GET /api/spaces/categories` — List categories and Chattogram neighborhood availability stats (`GROUP BY` / `HAVING`).
- `GET /api/spaces/my` — *(Owner / Admin)* List spaces owned by the signed-in owner with earnings metrics.
- `GET /api/spaces/:id` — Retrieve full space details, images, reserved windows, and reviews.
- `POST /api/spaces` — *(Owner / Admin)* Create listing and multiple images transactionally.
- `POST /api/spaces/upload-image` — *(Owner / Admin)* Upload image file (`JPG`/`PNG`/`WebP`, max 5MB).
- `PUT /api/spaces/:id` — *(Owner / Admin)* Update space after verifying ownership.
- `DELETE /api/spaces/:id` — *(Owner / Admin)* Delete space if no active/pending bookings exist.

## Bookings
- `POST /api/bookings` — *(Authenticated)* Transactional booking creation via `create_booking_proc` with `FOR UPDATE` row lock (`409` on overlap).
- `GET /api/bookings/my` — *(Authenticated)* List renter bookings and summary KPIs.
- `GET /api/bookings/owner` — *(Owner / Admin)* List owner requests, summary KPIs, and monthly revenue report.
- `GET /api/bookings/:id` — *(Renter / Space Owner / Admin)* View booking details.
- `PATCH /api/bookings/:id/status` — *(Space Owner / Admin)* Accept (`confirmed`), reject (`rejected`), or complete (`completed`) booking.
- `POST /api/bookings/:id/cancel` — *(Renter / Space Owner / Admin)* Cancel booking and refund paid payment via `cancel_booking_proc`.

## Payments, Reviews & Notifications
- `POST /api/payments` — *(Authenticated)* Transactional simulated payment (`bKash`, `Nagad`, `Card`, `Rocket`) computing 10% platform fee & 90% owner payout.
- `GET /api/payments/my` — *(Authenticated)* List renter payment history via `Payment_Summary_View`.
- `GET /api/payments/:id` — *(Payer / Owner / Admin)* View payment receipt.
- `POST /api/reviews` — *(Authenticated)* Submit review only if `booking_status = 'completed'` and caller is the booking's renter.
- `GET /api/reviews/space/:spaceId` — Public space reviews and aggregate rating.
- `GET /api/notifications` — *(Authenticated)* Fetch user notifications.
- `PATCH /api/notifications/:id/read` — Mark single notification read.
- `PATCH /api/notifications/read-all` — Mark all notifications read.

## Administration (`role = 'admin'` required)
- `GET /api/admin/dashboard` — Platform KPIs, 4 time-series charts, and SQL subquery/view insights.
- `GET /api/admin/users`, `PATCH /api/admin/users/:id`, `DELETE /api/admin/users/:id`
- `GET /api/admin/spaces`, `PATCH /api/admin/spaces/:id`
- `GET /api/admin/bookings`
- `GET /api/admin/payments`
- `GET /api/admin/reviews`, `DELETE /api/admin/reviews/:id`
