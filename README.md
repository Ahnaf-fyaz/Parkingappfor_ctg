# ParkChattogram — Smart Parking Space Rental Marketplace

ParkChattogram is a full-stack parking rental marketplace localized for **Chattogram, Bangladesh** (BDT / ৳), engineered with a **React + TypeScript + Tailwind CSS** frontend, **Node.js + Express** REST API backend, **Firebase Auth + JWT + bcrypt** security layer, and **Cloud SQL PostgreSQL** relational database managed with **Drizzle ORM** and raw SQL views, triggers, stored procedures, and transactions.

---

## Demo Account Credentials

All demo accounts are pre-seeded in PostgreSQL with `bcryptjs` password hashes:

| Role | Email | Password | Dashboard Scope |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@parkctg.bd` | `Admin@2026` | Platform KPIs, 4 analytics charts, DBMS insights, User/Space/Booking/Payment/Review moderation |
| **Space Owner** | `owner@parkctg.bd` | `Owner@2026` | Property listings, multi-image uploader, booking approvals, monthly earnings report |
| **Renter (Driver)** | `renter@parkctg.bd` | `Renter@2026` | Active & upcoming bookings, simulated bKash/Nagad/Card/Rocket payment, cancellation, reviews |

Additional seeded accounts (all owners use `Owner@2026`; all renters use `Renter@2026`):
- Owners: `farhana.owner@parkctg.bd`, `kamrul.owner@parkctg.bd`, `nusrat.owner@parkctg.bd`, `shafiq.owner@parkctg.bd`
- Renters: `sabrina@parkctg.bd`, `mehedi@parkctg.bd`, `tasnim@parkctg.bd`, `imran@parkctg.bd`, `nadia@parkctg.bd`, `zahir@parkctg.bd`, `rashed@parkctg.bd`

---

## Project Structure

```text
├── server.ts                  # Express server + Vite middleware on port 3000
├── database/
│   ├── schema.sql             # 3NF relational DDL, constraints, and 15 B-tree indexes
│   ├── views.sql              # Booking_Summary_View, Owner_Revenue_View, Parking_Listing_View, Payment_Summary_View
│   ├── triggers.sql           # Notification & audit log trigger functions
│   ├── procedures.sql         # create_booking_proc (FOR UPDATE), cancel_booking_proc, generate_owner_revenue_report
│   ├── seed.sql               # 16 Chattogram spaces, 14 users, 22 bookings, payments & reviews
│   └── dbms_queries.sql       # Joins, aggregates, GROUP BY/HAVING, and subqueries
├── src/
│   ├── config/env.ts          # Runtime environment configuration
│   ├── controllers/           # Auth, Spaces, Bookings, Payments, Reviews, Notifications, Admin
│   ├── db/                    # Drizzle ORM schema, pg.Pool connector, drizzle.config.ts
│   ├── lib/                   # Firebase client & Firebase Admin SDK
│   ├── middleware/            # Auth (Firebase + JWT), RBAC, centralized error handler
│   ├── routes/                # Modular REST API routers
│   ├── validators/            # Zod request validation schemas
│   ├── context/               # React AuthContext
│   ├── services/              # In-memory JWT + Firebase Bearer API client
│   ├── layouts/               # DashboardLayout
│   ├── components/            # Navbar, Footer, SpaceCard, ConfirmModal, ImageWithFallback
│   └── pages/                 # Home, Search, SpaceDetail, Auth, Renter/Owner/Admin Dashboards
├── ER_DIAGRAM.md              # Entity-Relationship diagram & cardinalities
├── DATABASE_DESIGN.md         # Normalization (1NF–3NF) & DBMS architecture
└── API_DOCUMENTATION.md       # Complete REST API documentation
```

---

## Key Features & DBMS Verification Scenarios

1. **Double-Booking Prevention**: `create_booking_proc` executes `SELECT ... FOR UPDATE` on `parking_spaces` inside an explicit `BEGIN`/`COMMIT` transaction, preventing simultaneous overlapping reservations beyond `total_slots`.
2. **Automated Triggers**: PostgreSQL triggers (`trg_bookings_after_insert`, `trg_bookings_before_status_update`, `trg_payments_audit_notify`, `trg_reviews_audit_notify`) automatically create `notifications` and `audit_logs` records.
3. **Simulated Payments & Refunds**: `POST /api/payments` calculates 10% platform commission and 90% owner payout atomically; `CALL cancel_booking_proc` cancels bookings and marks paid transactions as `refunded`.
4. **Role-Based Access Control**:
   - Owners can only edit/delete their own spaces and approve/reject bookings for their own properties.
   - Renters can only review bookings with `booking_status = 'completed'` that they personally booked.
   - Admin endpoints enforce `requireRole('admin')`.

---

## Setup & Running Locally

1. Configure environment variables (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`, and optional `JWT_SECRET`).
2. Install dependencies: `npm install`
3. Push schema: `npx drizzle-kit push --config=src/db/drizzle.config.ts --force`
4. Apply SQL objects in this order: `database/views.sql`, `database/procedures.sql`, `database/triggers.sql`, `database/seed.sql`.
   - Upgrading a database made by an older version: run `database/migration.sql` first, then views, procedures and triggers (skip the seed).
5. Start development server: `npm run dev` (serves API + React SPA on `http://localhost:3000`).
6. Build for production: `npm run build` followed by `npm start`.
