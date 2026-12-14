# ParkChattogram — Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ PARKING_SPACES : "owns (owner_id)"
    USERS ||--o{ BOOKINGS : "books (renter_id)"
    USERS ||--o{ PAYMENTS : "pays (payer_id)"
    USERS ||--o{ NOTIFICATIONS : "receives (user_id)"

    PARKING_CATEGORIES ||--o{ PARKING_SPACES : "classifies (category_id)"
    PARKING_SPACES ||--o{ SPACE_IMAGES : "has (space_id)"
    PARKING_SPACES ||--o{ BOOKINGS : "reserved_by (space_id)"

    BOOKINGS ||--o| PAYMENTS : "settled_by (booking_id)"
    BOOKINGS ||--o| REVIEWS : "reviewed_in (booking_id)"

    USERS {
        int id PK
        text uid UK
        text full_name
        text email UK
        text phone
        text password_hash
        text role
        boolean is_active
        timestamp created_at
    }

    PARKING_CATEGORIES {
        int id PK
        text name UK
        text description
        text vehicle_type
    }

    PARKING_SPACES {
        int id PK
        int owner_id FK
        int category_id FK
        text title
        text address
        text area
        text city
        int price_per_hour
        int price_per_day
        int total_slots
        text parking_type
        boolean is_available
        boolean is_approved
    }

    SPACE_IMAGES {
        int id PK
        int space_id FK
        text image_url
        boolean is_primary
        int sort_order
    }

    BOOKINGS {
        int id PK
        text booking_code UK
        int renter_id FK
        int space_id FK
        text vehicle_plate
        text vehicle_model
        timestamp start_time
        timestamp end_time
        text pricing_mode
        int total_amount
        text booking_status
    }

    PAYMENTS {
        int id PK
        int booking_id FK
        int payer_id FK
        int amount
        int platform_fee
        int owner_payout
        text payment_method
        text transaction_ref UK
        text payment_status
        timestamp paid_at
    }

    REVIEWS {
        int id PK
        int booking_id FK
        int rating
        text comment
        timestamp created_at
    }

    NOTIFICATIONS {
        int id PK
        int user_id FK
        text title
        text message
        text type
        boolean is_read
        int related_booking_id
    }

    AUDIT_LOGS {
        int id PK
        text table_name
        int record_id
        text action
        int actor_id
        text details
        timestamp created_at
    }
```

## Cardinality & Integrity Notes
- **One-to-Many**: One owner (`users`) owns many `parking_spaces`; one `parking_space` has many `space_images`, and `bookings`. A review reaches its space and renter through its booking.
- **One-to-One**: Each `booking` has at most one `payment` (`UNIQUE(booking_id)`) and at most one `review` (`UNIQUE(booking_id)`), preventing duplicate charges or duplicate reviews per booking.
- **Referential Actions**: `space_images` and `notifications` cascade on parent delete, while `bookings` and `payments` enforce `ON DELETE RESTRICT` on `users` to preserve financial audit trails.
