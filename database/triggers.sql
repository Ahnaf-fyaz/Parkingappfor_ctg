-- ParkChattogram Database Triggers & Trigger Functions

CREATE OR REPLACE FUNCTION fn_touch_space_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_parking_spaces_updated_at ON parking_spaces;
CREATE TRIGGER trg_parking_spaces_updated_at
BEFORE UPDATE ON parking_spaces
FOR EACH ROW
EXECUTE FUNCTION fn_touch_space_updated_at();

CREATE OR REPLACE FUNCTION fn_booking_audit_and_notify()
RETURNS TRIGGER AS $$
DECLARE
  v_owner_id INTEGER;
  v_space_title TEXT;
BEGIN
  SELECT owner_id, title INTO v_owner_id, v_space_title
  FROM parking_spaces
  WHERE id = NEW.space_id;

  IF TG_OP = 'INSERT' THEN
    INSERT INTO notifications (user_id, title, message, type, related_booking_id)
    VALUES (
      v_owner_id,
      'New Booking Request',
      'Booking ' || NEW.booking_code || ' requested for ' || COALESCE(v_space_title, 'your space') || ' (' || NEW.total_amount || ' BDT).',
      'booking',
      NEW.id
    );

    INSERT INTO audit_logs (table_name, record_id, action, actor_id, details)
    VALUES (
      'bookings',
      NEW.id,
      'INSERT',
      NEW.renter_id,
      'Created booking ' || NEW.booking_code || ' with status ' || NEW.booking_status
    );
  ELSIF TG_OP = 'UPDATE' AND OLD.booking_status IS DISTINCT FROM NEW.booking_status THEN
    NEW.updated_at := NOW();

    INSERT INTO notifications (user_id, title, message, type, related_booking_id)
    VALUES (
      NEW.renter_id,
      'Booking ' || INITCAP(NEW.booking_status),
      'Your booking ' || NEW.booking_code || ' for ' || COALESCE(v_space_title, 'parking space') || ' is now ' || NEW.booking_status || '.',
      'booking',
      NEW.id
    );

    INSERT INTO audit_logs (table_name, record_id, action, actor_id, details)
    VALUES (
      'bookings',
      NEW.id,
      'UPDATE',
      NEW.renter_id,
      'Booking ' || NEW.booking_code || ' status changed from ' || OLD.booking_status || ' to ' || NEW.booking_status
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_bookings_after_insert ON bookings;
CREATE TRIGGER trg_bookings_after_insert
AFTER INSERT ON bookings
FOR EACH ROW
EXECUTE FUNCTION fn_booking_audit_and_notify();

DROP TRIGGER IF EXISTS trg_bookings_before_status_update ON bookings;
CREATE TRIGGER trg_bookings_before_status_update
BEFORE UPDATE ON bookings
FOR EACH ROW
EXECUTE FUNCTION fn_booking_audit_and_notify();

CREATE OR REPLACE FUNCTION fn_payment_audit_and_notify()
RETURNS TRIGGER AS $$
DECLARE
  v_owner_id INTEGER;
  v_booking_code TEXT;
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.payment_status = 'paid')
     OR (TG_OP = 'UPDATE' AND OLD.payment_status IS DISTINCT FROM NEW.payment_status AND NEW.payment_status IN ('paid', 'refunded')) THEN
    SELECT ps.owner_id, b.booking_code
    INTO v_owner_id, v_booking_code
    FROM bookings b
    INNER JOIN parking_spaces ps ON ps.id = b.space_id
    WHERE b.id = NEW.booking_id;

    IF v_owner_id IS NOT NULL THEN
      INSERT INTO notifications (user_id, title, message, type, related_booking_id)
      VALUES (
        v_owner_id,
        CASE WHEN NEW.payment_status = 'paid' THEN 'Payment Received' ELSE 'Payment Refunded' END,
        'Payment ' || NEW.transaction_ref || ' for booking ' || COALESCE(v_booking_code, '') || ' is ' || NEW.payment_status || ' (' || NEW.owner_payout || ' BDT payout).',
        'payment',
        NEW.booking_id
      );
    END IF;

    INSERT INTO audit_logs (table_name, record_id, action, actor_id, details)
    VALUES (
      'payments',
      NEW.id,
      TG_OP,
      NEW.payer_id,
      'Payment ' || NEW.transaction_ref || ' status: ' || NEW.payment_status || ', amount: ' || NEW.amount || ' BDT'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_payments_audit_notify ON payments;
CREATE TRIGGER trg_payments_audit_notify
AFTER INSERT OR UPDATE ON payments
FOR EACH ROW
EXECUTE FUNCTION fn_payment_audit_and_notify();

CREATE OR REPLACE FUNCTION fn_review_audit_and_notify()
RETURNS TRIGGER AS $$
DECLARE
  v_owner_id INTEGER;
  v_space_title TEXT;
  v_space_id INTEGER;
  v_renter_id INTEGER;
BEGIN
  SELECT ps.id, ps.owner_id, ps.title, b.renter_id
  INTO v_space_id, v_owner_id, v_space_title, v_renter_id
  FROM bookings b
  INNER JOIN parking_spaces ps ON ps.id = b.space_id
  WHERE b.id = NEW.booking_id;

  IF v_owner_id IS NOT NULL THEN
    INSERT INTO notifications (user_id, title, message, type, related_booking_id)
    VALUES (
      v_owner_id,
      'New Space Review',
      'A renter rated ' || COALESCE(v_space_title, 'your listing') || ' ' || NEW.rating || '/5 stars.',
      'review',
      NEW.booking_id
    );
  END IF;

  INSERT INTO audit_logs (table_name, record_id, action, actor_id, details)
  VALUES (
    'reviews',
    NEW.id,
    'INSERT',
    v_renter_id,
    'Review submitted for space #' || v_space_id || ' with rating ' || NEW.rating
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_reviews_audit_notify ON reviews;
CREATE TRIGGER trg_reviews_audit_notify
AFTER INSERT ON reviews
FOR EACH ROW
EXECUTE FUNCTION fn_review_audit_and_notify();
