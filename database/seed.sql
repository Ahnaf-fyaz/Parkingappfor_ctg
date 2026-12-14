-- ParkChattogram Realistic Demo Data (Chattogram, Bangladesh)
-- Demo Passwords (hashed with bcryptjs):
-- Admin (admin@parkctg.bd): Admin@2026
-- Owners (owner@parkctg.bd, etc.): Owner@2026
-- Renters (renter@parkctg.bd, etc.): Renter@2026

INSERT INTO parking_categories (id, name, description, vehicle_type) VALUES
(1, 'Covered Garage', 'Weather-protected multi-level concrete parking with CCTV and security desk.', 'Sedan, SUV & Microbus'),
(2, 'Basement Parking', 'Underground corporate and shopping complex basement bays with barrier gates.', 'Sedan & SUV'),
(3, 'Gated Open Lot', 'Paved open-air gated compounds ideal for daily commuters and commercial stops.', 'All Passenger Vehicles'),
(4, 'Private Driveway', 'Quiet residential compound driveways in Khulshi and Nasirabad neighborhoods.', 'Compact & Sedan'),
(5, 'Commercial Hub', 'High-capacity business district parking near Agrabad and GEC commercial centers.', 'Sedan, SUV & Van')
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, uid, full_name, email, phone, password_hash, role, is_active, created_at) VALUES
-- Admin
(1, 'demo_admin_1', 'Tanvir Rahman', 'admin@parkctg.bd', '+8801711000001', '$2b$10$wWq1C/bXYhjwCh8EH49pmuCiWfzswMQkaL59Tk7AgNfwixZc.t/Ke', 'admin', TRUE, NOW() - INTERVAL '180 days'),
-- Owners (5)
(2, 'demo_owner_1', 'Mahmudul Hasan Chowdhury', 'owner@parkctg.bd', '+8801819200101', '$2b$10$MTVIEU2kv7h082.TkW82/ewuCj7pBge.e2y5/9i6nYg5WCyNCyLjK', 'owner', TRUE, NOW() - INTERVAL '170 days'),
(3, 'demo_owner_2', 'Farhana Yasmin', 'farhana.owner@parkctg.bd', '+8801819200102', '$2b$10$MTVIEU2kv7h082.TkW82/ewuCj7pBge.e2y5/9i6nYg5WCyNCyLjK', 'owner', TRUE, NOW() - INTERVAL '155 days'),
(4, 'demo_owner_3', 'Kamrul Islam Khan', 'kamrul.owner@parkctg.bd', '+8801819200103', '$2b$10$MTVIEU2kv7h082.TkW82/ewuCj7pBge.e2y5/9i6nYg5WCyNCyLjK', 'owner', TRUE, NOW() - INTERVAL '135 days'),
(5, 'demo_owner_4', 'Nusrat Jahan', 'nusrat.owner@parkctg.bd', '+8801819200104', '$2b$10$MTVIEU2kv7h082.TkW82/ewuCj7pBge.e2y5/9i6nYg5WCyNCyLjK', 'owner', TRUE, NOW() - INTERVAL '110 days'),
(6, 'demo_owner_5', 'Shafiqul Alam', 'shafiq.owner@parkctg.bd', '+8801819200105', '$2b$10$MTVIEU2kv7h082.TkW82/ewuCj7pBge.e2y5/9i6nYg5WCyNCyLjK', 'owner', TRUE, NOW() - INTERVAL '85 days'),
-- Renters (8)
(7, 'demo_renter_1', 'Ariful Haque', 'renter@parkctg.bd', '+8801911300201', '$2b$10$ZcRzOp6noEpx6YD7BTj8U.bKAvJ1bfJmF6njbfre9iV325AUqTxYG', 'renter', TRUE, NOW() - INTERVAL '160 days'),
(8, 'demo_renter_2', 'Sabrina Karim', 'sabrina@parkctg.bd', '+8801911300202', '$2b$10$ZcRzOp6noEpx6YD7BTj8U.bKAvJ1bfJmF6njbfre9iV325AUqTxYG', 'renter', TRUE, NOW() - INTERVAL '140 days'),
(9, 'demo_renter_3', 'Mehedi Hasan', 'mehedi@parkctg.bd', '+8801911300203', '$2b$10$ZcRzOp6noEpx6YD7BTj8U.bKAvJ1bfJmF6njbfre9iV325AUqTxYG', 'renter', TRUE, NOW() - INTERVAL '120 days'),
(10, 'demo_renter_4', 'Tasnim Sultana', 'tasnim@parkctg.bd', '+8801911300204', '$2b$10$ZcRzOp6noEpx6YD7BTj8U.bKAvJ1bfJmF6njbfre9iV325AUqTxYG', 'renter', TRUE, NOW() - INTERVAL '95 days'),
(11, 'demo_renter_5', 'Imran Hossain', 'imran@parkctg.bd', '+8801911300205', '$2b$10$ZcRzOp6noEpx6YD7BTj8U.bKAvJ1bfJmF6njbfre9iV325AUqTxYG', 'renter', TRUE, NOW() - INTERVAL '75 days'),
(12, 'demo_renter_6', 'Nadia Chowdhury', 'nadia@parkctg.bd', '+8801911300206', '$2b$10$ZcRzOp6noEpx6YD7BTj8U.bKAvJ1bfJmF6njbfre9iV325AUqTxYG', 'renter', TRUE, NOW() - INTERVAL '50 days'),
(13, 'demo_renter_7', 'Zahir Uddin', 'zahir@parkctg.bd', '+8801911300207', '$2b$10$ZcRzOp6noEpx6YD7BTj8U.bKAvJ1bfJmF6njbfre9iV325AUqTxYG', 'renter', TRUE, NOW() - INTERVAL '30 days'),
(14, 'demo_renter_8', 'Rashedul Bari', 'rashed@parkctg.bd', '+8801911300208', '$2b$10$ZcRzOp6noEpx6YD7BTj8U.bKAvJ1bfJmF6njbfre9iV325AUqTxYG', 'renter', TRUE, NOW() - INTERVAL '15 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO parking_spaces (id, owner_id, category_id, title, description, address, area, city, latitude, longitude, price_per_hour, price_per_day, total_slots, parking_type, vehicle_size, amenities, is_available, is_approved, created_at) VALUES
(1, 2, 1, 'GEC Central Tower Covered Bay', 'Bright epoxy-floored covered garage steps from GEC Circle intersection. Ideal for hospital, shopping, and clinic visits with 24/7 security guard.', 'House 14, O.R. Nizam Road, GEC Circle', 'GEC Circle', 'Chattogram', 22.3591, 91.8215, 90, 650, 4, 'covered', 'Sedan / SUV', 'CCTV, 24/7 Guard, Covered Roof, Lighting', TRUE, TRUE, NOW() - INTERVAL '160 days'),
(2, 2, 2, 'Agrabad Trade Plaza Basement B1', 'Corporate-grade underground basement bay right inside Agrabad Commercial Area. Smooth ramp access and RFID security gate.', '88 Agrabad C/A, Sheikh Mujib Road', 'Agrabad', 'Chattogram', 22.3238, 91.8124, 120, 850, 6, 'basement', 'Sedan / SUV', 'CCTV, Barrier Gate, Elevator Access, Guard', TRUE, TRUE, NOW() - INTERVAL '150 days'),
(3, 3, 4, 'Khulshi Hilltop Villa Driveway', 'Quiet shaded residential driveway off South Khulshi Road #2. Perfect for executive meetings or overnight safe vehicle storage.', 'Road 2, South Khulshi Residential Area', 'Khulshi', 'Chattogram', 22.3627, 91.8058, 70, 480, 2, 'driveway', 'Compact / Sedan', 'Gated Compound, Security Guard, Shaded Bay', TRUE, TRUE, NOW() - INTERVAL '145 days'),
(4, 3, 1, 'Nasirabad Housing Society Garage', 'Spacious covered ground-floor garage near Finlay Square and Nasirabad Girls School. Wide turning radius for SUVs.', 'Lane 4, Nasirabad Housing Society', 'Nasirabad', 'Chattogram', 22.3645, 91.8232, 85, 600, 3, 'covered', 'Sedan / SUV / Microbus', 'CCTV, Covered Roof, Wide Entry, Guard', TRUE, TRUE, NOW() - INTERVAL '130 days'),
(5, 4, 2, 'Panchlaish Medical Zone Basement', 'Clean underground parking near Chittagong Medical College and Panchlaish clinics. Direct lift access to street level.', 'Plot 21, Panchlaish R/A, Katalganj Link', 'Panchlaish', 'Chattogram', 22.3602, 91.8321, 100, 720, 5, 'basement', 'Sedan / SUV', '24/7 Access, CCTV, Attendant, Well Lit', TRUE, TRUE, NOW() - INTERVAL '120 days'),
(6, 4, 3, 'Muradpur Junction Gated Lot', 'Interlocking paved courtyard 150 meters from Muradpur flyover ramp. Fast in-and-out access for daily commuters.', '112 CDA Avenue, Muradpur', 'Muradpur', 'Chattogram', 22.3688, 91.8369, 60, 400, 8, 'open', 'All Vehicles', 'Paved Lot, Perimeter Wall, Guard Booth', TRUE, TRUE, NOW() - INTERVAL '110 days'),
(7, 5, 3, 'Halishahar Block-G Courtyard', 'Secure gated open parking compound in Halishahar Housing Estate with floodlights and round-the-clock caretaker.', 'Road 5, Block G, Halishahar Housing Estate', 'Halishahar', 'Chattogram', 22.3335, 91.7845, 50, 350, 6, 'open', 'Sedan / SUV / Van', '24/7 Caretaker, Floodlights, Gated Entry', TRUE, TRUE, NOW() - INTERVAL '98 days'),
(8, 5, 5, 'Agrabad Bank Zone Executive Deck', 'Dedicated commercial bay next to major bank headquarters in Agrabad. Includes valet assistance during peak office hours.', '42 Agrabad C/A, Badamtoli', 'Agrabad', 'Chattogram', 22.3256, 91.8141, 140, 950, 4, 'covered', 'Sedan / SUV', 'Valet Assist, CCTV, Guard, Reserved Bay', TRUE, TRUE, NOW() - INTERVAL '90 days'),
(9, 6, 1, 'GEC East Avenue Covered Annex', 'Covered residential-commercial annex behind Mimi Super Market with easy exit toward Nasirabad.', '27 Zakir Hossain Road, GEC Circle', 'GEC Circle', 'Chattogram', 22.3578, 91.8189, 80, 560, 3, 'covered', 'Sedan / Compact', 'CCTV, Covered, Guarded Gate', TRUE, TRUE, NOW() - INTERVAL '80 days'),
(10, 6, 4, 'Khulshi Lakeview Private Bay', 'Paved villa bay near Foy’s Lake Road junction in North Khulshi. Cool canopy shade and intercom gate entry.', 'House 9, Road 4, North Khulshi', 'Khulshi', 'Chattogram', 22.3680, 91.8012, 75, 520, 2, 'driveway', 'Sedan / SUV', 'Intercom Gate, Shaded, Residential Guard', TRUE, TRUE, NOW() - INTERVAL '70 days'),
(11, 2, 5, 'Nasirabad CDA Avenue Plaza', 'Multi-bay commercial parking beside Sanmar Ocean City shopping corridor. High ceiling and marked stalls.', '190 CDA Avenue, East Nasirabad', 'Nasirabad', 'Chattogram', 22.3612, 91.8258, 110, 780, 5, 'covered', 'Sedan / SUV', 'CCTV, Marked Bays, 24/7 Security', TRUE, TRUE, NOW() - INTERVAL '60 days'),
(12, 3, 2, 'Panchlaish Galleria Underground', 'Cool, well-ventilated basement bay near Probartak Circle and Panchlaish residential lanes.', '33 Probartak Circle, Panchlaish', 'Panchlaish', 'Chattogram', 22.3585, 91.8290, 95, 680, 4, 'basement', 'Sedan / SUV', 'Basement Shelter, CCTV, Night Guard', TRUE, TRUE, NOW() - INTERVAL '50 days'),
(13, 4, 3, 'Halishahar Port Link Express Lot', 'Convenient gated parking near Port Connecting Road in Halishahar, tailored for business travelers and SUVs.', 'Plot 7, PC Road, Halishahar', 'Halishahar', 'Chattogram', 22.3282, 91.7920, 55, 380, 7, 'open', 'All Vehicles', 'Wide Gate, Security Guard, Night Lighting', TRUE, TRUE, NOW() - INTERVAL '40 days'),
(14, 5, 4, 'Muradpur Green Garden Driveway', 'Tidy stone-paved driveway inside a quiet gated lane near Muradpur mosque and N.S. Road.', 'Lane 2, Sholashahar-Muradpur Link', 'Muradpur', 'Chattogram', 22.3661, 91.8342, 65, 440, 2, 'driveway', 'Compact / Sedan', 'Private Gate, CCTV, Shaded Porch', TRUE, TRUE, NOW() - INTERVAL '30 days'),
(15, 6, 2, 'Agrabad Harbor View Basement', 'Modern corporate tower B2 level with wide lanes and clear yellow wayfinding markings.', '105 Agrabad Access Road', 'Agrabad', 'Chattogram', 22.3219, 91.8105, 130, 900, 5, 'basement', 'Sedan / SUV', 'RFID Barrier, CCTV, Guard, EV Plug', TRUE, TRUE, NOW() - INTERVAL '20 days'),
(16, 2, 1, 'Khulshi Embarkation Covered Bay', 'Newly built covered concrete bay near Khulshi Mart with automatic gate and 24-hour guard patrol.', 'House 55, Zakir Hossain Road, Khulshi', 'Khulshi', 'Chattogram', 22.3609, 91.8102, 95, 670, 3, 'covered', 'Sedan / SUV', 'CCTV, Covered, Guard, Smooth Ramp', TRUE, TRUE, NOW() - INTERVAL '10 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO space_images (id, space_id, image_url, is_primary, sort_order) VALUES
(1, 1, '/src/assets/images/space_covered_garage_1797222704430.jpg', TRUE, 0),
(2, 1, '/src/assets/images/hero_parking_chattogram_1797222705611.jpg', FALSE, 1),
(3, 2, '/src/assets/images/space_basement_corporate_1797222705405.jpg', TRUE, 0),
(4, 2, '/src/assets/images/space_covered_garage_1797222704430.jpg', FALSE, 1),
(5, 3, '/src/assets/images/space_private_driveway_1797222706298.jpg', TRUE, 0),
(6, 4, '/src/assets/images/space_covered_garage_1797222704430.jpg', TRUE, 0),
(7, 5, '/src/assets/images/space_basement_corporate_1797222705405.jpg', TRUE, 0),
(8, 6, '/src/assets/images/space_outdoor_lot_1797222705385.jpg', TRUE, 0),
(9, 7, '/src/assets/images/space_outdoor_lot_1797222705385.jpg', TRUE, 0),
(10, 8, '/src/assets/images/hero_parking_chattogram_1797222705611.jpg', TRUE, 0),
(11, 9, '/src/assets/images/space_covered_garage_1797222704430.jpg', TRUE, 0),
(12, 10, '/src/assets/images/space_private_driveway_1797222706298.jpg', TRUE, 0),
(13, 11, '/src/assets/images/hero_parking_chattogram_1797222705611.jpg', TRUE, 0),
(14, 12, '/src/assets/images/space_basement_corporate_1797222705405.jpg', TRUE, 0),
(15, 13, '/src/assets/images/space_outdoor_lot_1797222705385.jpg', TRUE, 0),
(16, 14, '/src/assets/images/space_private_driveway_1797222706298.jpg', TRUE, 0),
(17, 15, '/src/assets/images/space_basement_corporate_1797222705405.jpg', TRUE, 0),
(18, 16, '/src/assets/images/space_covered_garage_1797222704430.jpg', TRUE, 0)
ON CONFLICT (id) DO NOTHING;

-- 22 Realistic Bookings across past months and upcoming dates
INSERT INTO bookings (id, booking_code, renter_id, space_id, vehicle_plate, vehicle_model, start_time, end_time, pricing_mode, total_amount, booking_status, notes, created_at) VALUES
(1, 'CTG-2607-10001', 7, 1, 'Chatto Metro Ga-11-4521', 'Toyota Premio 2019', NOW() - INTERVAL '140 days', NOW() - INTERVAL '140 days' + INTERVAL '4 hours', 'hourly', 360, 'completed', 'Clinic visit near GEC', NOW() - INTERVAL '141 days'),
(2, 'CTG-2607-10002', 8, 2, 'Chatto Metro Gha-13-8820', 'Honda CR-V 2021', NOW() - INTERVAL '135 days', NOW() - INTERVAL '134 days', 'daily', 850, 'completed', 'Full day bank meeting', NOW() - INTERVAL '136 days'),
(3, 'CTG-2608-10003', 9, 3, 'Chatto Metro Ka-19-2214', 'Toyota Axio 2018', NOW() - INTERVAL '115 days', NOW() - INTERVAL '115 days' + INTERVAL '5 hours', 'hourly', 350, 'completed', 'Family visit in Khulshi', NOW() - INTERVAL '116 days'),
(4, 'CTG-2608-10004', 7, 4, 'Chatto Metro Ga-11-4521', 'Toyota Premio 2019', NOW() - INTERVAL '105 days', NOW() - INTERVAL '105 days' + INTERVAL '6 hours', 'hourly', 510, 'completed', 'Shopping at Finlay Square', NOW() - INTERVAL '106 days'),
(5, 'CTG-2609-10005', 10, 5, 'Chatto Metro Ga-22-9104', 'Toyota Allion 2020', NOW() - INTERVAL '90 days', NOW() - INTERVAL '89 days', 'daily', 720, 'completed', 'CMC Hospital duty', NOW() - INTERVAL '91 days'),
(6, 'CTG-2609-10006', 11, 6, 'Chatto Metro Gha-14-3302', 'Mitsubishi Outlander', NOW() - INTERVAL '82 days', NOW() - INTERVAL '82 days' + INTERVAL '3 hours', 'hourly', 180, 'completed', 'Muradpur quick stop', NOW() - INTERVAL '83 days'),
(7, 'CTG-2609-10007', 12, 8, 'Chatto Metro Gha-15-7741', 'Hyundai Tucson', NOW() - INTERVAL '75 days', NOW() - INTERVAL '74 days', 'daily', 950, 'completed', 'Agrabad corporate summit', NOW() - INTERVAL '76 days'),
(8, 'CTG-2610-10008', 7, 2, 'Chatto Metro Ga-11-4521', 'Toyota Premio 2019', NOW() - INTERVAL '62 days', NOW() - INTERVAL '62 days' + INTERVAL '5 hours', 'hourly', 600, 'completed', 'Shipping office appointment', NOW() - INTERVAL '63 days'),
(9, 'CTG-2610-10009', 8, 11, 'Chatto Metro Gha-13-8820', 'Honda CR-V 2021', NOW() - INTERVAL '54 days', NOW() - INTERVAL '54 days' + INTERVAL '4 hours', 'hourly', 440, 'completed', 'Sanmar Ocean City visit', NOW() - INTERVAL '55 days'),
(10, 'CTG-2610-10010', 13, 7, 'Chatto Metro Ka-17-6120', 'Toyota Corolla Fielder', NOW() - INTERVAL '48 days', NOW() - INTERVAL '47 days', 'daily', 350, 'completed', 'Overnight Halishahar stay', NOW() - INTERVAL '49 days'),
(11, 'CTG-2611-10011', 9, 1, 'Chatto Metro Ka-19-2214', 'Toyota Axio 2018', NOW() - INTERVAL '35 days', NOW() - INTERVAL '35 days' + INTERVAL '3 hours', 'hourly', 270, 'completed', 'Evening dinner at GEC', NOW() - INTERVAL '36 days'),
(12, 'CTG-2611-10012', 14, 15, 'Chatto Metro Ga-24-5018', 'Mazda Axela', NOW() - INTERVAL '28 days', NOW() - INTERVAL '28 days' + INTERVAL '6 hours', 'hourly', 780, 'completed', 'Port logistics meeting', NOW() - INTERVAL '29 days'),
(13, 'CTG-2611-10013', 10, 12, 'Chatto Metro Ga-22-9104', 'Toyota Allion 2020', NOW() - INTERVAL '22 days', NOW() - INTERVAL '22 days' + INTERVAL '4 hours', 'hourly', 380, 'completed', 'Probartak clinic visit', NOW() - INTERVAL '23 days'),
(14, 'CTG-2611-10014', 11, 10, 'Chatto Metro Gha-14-3302', 'Mitsubishi Outlander', NOW() - INTERVAL '18 days', NOW() - INTERVAL '17 days', 'daily', 520, 'completed', 'Weekend Khulshi visit', NOW() - INTERVAL '19 days'),
(15, 'CTG-2612-10015', 7, 8, 'Chatto Metro Ga-11-4521', 'Toyota Premio 2019', NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days' + INTERVAL '4 hours', 'hourly', 560, 'completed', 'Agrabad client review', NOW() - INTERVAL '11 days'),
(16, 'CTG-2612-10016', 12, 9, 'Chatto Metro Gha-15-7741', 'Hyundai Tucson', NOW() - INTERVAL '7 days', NOW() - INTERVAL '7 days' + INTERVAL '3 hours', 'hourly', 240, 'cancelled', 'Schedule changed', NOW() - INTERVAL '8 days'),
(17, 'CTG-2612-10017', 7, 1, 'Chatto Metro Ga-11-4521', 'Toyota Premio 2019', NOW() - INTERVAL '1 hour', NOW() + INTERVAL '3 hours', 'hourly', 360, 'confirmed', 'Currently parked at GEC bay', NOW() - INTERVAL '1 day'),
(18, 'CTG-2612-10018', 7, 11, 'Chatto Metro Ga-11-4521', 'Toyota Premio 2019', NOW() + INTERVAL '2 days', NOW() + INTERVAL '2 days' + INTERVAL '5 hours', 'hourly', 550, 'confirmed', 'Upcoming Nasirabad meeting', NOW() - INTERVAL '6 hours'),
(19, 'CTG-2612-10019', 8, 2, 'Chatto Metro Gha-13-8820', 'Honda CR-V 2021', NOW() + INTERVAL '1 day', NOW() + INTERVAL '1 day' + INTERVAL '4 hours', 'hourly', 480, 'pending', 'Awaiting owner approval', NOW() - INTERVAL '3 hours'),
(20, 'CTG-2612-10020', 9, 16, 'Chatto Metro Ka-19-2214', 'Toyota Axio 2018', NOW() + INTERVAL '3 days', NOW() + INTERVAL '4 days', 'daily', 670, 'pending', 'Khulshi full day request', NOW() - INTERVAL '2 hours'),
(21, 'CTG-2612-10021', 13, 13, 'Chatto Metro Ka-17-6120', 'Toyota Corolla Fielder', NOW() - INTERVAL '4 days', NOW() - INTERVAL '4 days' + INTERVAL '5 hours', 'hourly', 275, 'rejected', 'Oversized commercial cargo', NOW() - INTERVAL '5 days'),
(22, 'CTG-2612-10022', 14, 14, 'Chatto Metro Ga-24-5018', 'Mazda Axela', NOW() + INTERVAL '4 days', NOW() + INTERVAL '4 days' + INTERVAL '4 hours', 'hourly', 260, 'confirmed', 'Muradpur afternoon slot', NOW() - INTERVAL '4 hours')
ON CONFLICT (id) DO NOTHING;

INSERT INTO payments (id, booking_id, payer_id, amount, platform_fee, owner_payout, payment_method, transaction_ref, payment_status, paid_at, created_at) VALUES
(1, 1, 7, 360, 36, 324, 'bKash', 'BK-CTG-90001', 'paid', NOW() - INTERVAL '140 days', NOW() - INTERVAL '140 days'),
(2, 2, 8, 850, 85, 765, 'Card', 'CD-CTG-90002', 'paid', NOW() - INTERVAL '135 days', NOW() - INTERVAL '135 days'),
(3, 3, 9, 350, 35, 315, 'Nagad', 'NG-CTG-90003', 'paid', NOW() - INTERVAL '115 days', NOW() - INTERVAL '115 days'),
(4, 4, 7, 510, 51, 459, 'bKash', 'BK-CTG-90004', 'paid', NOW() - INTERVAL '105 days', NOW() - INTERVAL '105 days'),
(5, 5, 10, 720, 72, 648, 'Rocket', 'RK-CTG-90005', 'paid', NOW() - INTERVAL '90 days', NOW() - INTERVAL '90 days'),
(6, 6, 11, 180, 18, 162, 'bKash', 'BK-CTG-90006', 'paid', NOW() - INTERVAL '82 days', NOW() - INTERVAL '82 days'),
(7, 7, 12, 950, 95, 855, 'Card', 'CD-CTG-90007', 'paid', NOW() - INTERVAL '75 days', NOW() - INTERVAL '75 days'),
(8, 8, 7, 600, 60, 540, 'bKash', 'BK-CTG-90008', 'paid', NOW() - INTERVAL '62 days', NOW() - INTERVAL '62 days'),
(9, 9, 8, 440, 44, 396, 'Nagad', 'NG-CTG-90009', 'paid', NOW() - INTERVAL '54 days', NOW() - INTERVAL '54 days'),
(10, 10, 13, 350, 35, 315, 'bKash', 'BK-CTG-90010', 'paid', NOW() - INTERVAL '48 days', NOW() - INTERVAL '48 days'),
(11, 11, 9, 270, 27, 243, 'Nagad', 'NG-CTG-90011', 'paid', NOW() - INTERVAL '35 days', NOW() - INTERVAL '35 days'),
(12, 12, 14, 780, 78, 702, 'Card', 'CD-CTG-90012', 'paid', NOW() - INTERVAL '28 days', NOW() - INTERVAL '28 days'),
(13, 13, 10, 380, 38, 342, 'bKash', 'BK-CTG-90013', 'paid', NOW() - INTERVAL '22 days', NOW() - INTERVAL '22 days'),
(14, 14, 11, 520, 52, 468, 'Rocket', 'RK-CTG-90014', 'paid', NOW() - INTERVAL '18 days', NOW() - INTERVAL '18 days'),
(15, 15, 7, 560, 56, 504, 'bKash', 'BK-CTG-90015', 'paid', NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days'),
(16, 16, 12, 240, 24, 216, 'Nagad', 'NG-CTG-90016', 'refunded', NOW() - INTERVAL '8 days', NOW() - INTERVAL '8 days'),
(17, 17, 7, 360, 36, 324, 'bKash', 'BK-CTG-90017', 'paid', NOW() - INTERVAL '12 hours', NOW() - INTERVAL '12 hours'),
(18, 22, 14, 260, 26, 234, 'Nagad', 'NG-CTG-90022', 'paid', NOW() - INTERVAL '3 hours', NOW() - INTERVAL '3 hours')
ON CONFLICT (id) DO NOTHING;

INSERT INTO reviews (id, booking_id, rating, comment, created_at) VALUES
(1, 1, 5, 'Very clean covered bay right near GEC Circle. Guard helped with smooth exit.', NOW() - INTERVAL '139 days'),
(2, 2, 5, 'Excellent underground basement parking in Agrabad. Safe and cool even in midday heat.', NOW() - INTERVAL '133 days'),
(3, 3, 4, 'Quiet residential driveway in South Khulshi, easy gate access.', NOW() - INTERVAL '114 days'),
(4, 4, 5, 'Spacious enough for a wide sedan and very close to Finlay Square.', NOW() - INTERVAL '104 days'),
(5, 5, 4, 'Helpful attendant near CMC Hospital. Slightly busy ramp at noon.', NOW() - INTERVAL '88 days'),
(6, 6, 4, 'Affordable open lot near Muradpur flyover, quick entry.', NOW() - INTERVAL '81 days'),
(7, 7, 5, 'Top-tier executive deck in Agrabad. Valet assistance saved me 20 minutes.', NOW() - INTERVAL '73 days'),
(8, 8, 5, 'Consistently reliable Agrabad basement spot with clear markings.', NOW() - INTERVAL '61 days'),
(9, 9, 4, 'Right beside Sanmar Ocean City, super convenient for weekend errands.', NOW() - INTERVAL '53 days'),
(10, 11, 5, 'Always well lit at night and guard checks vehicle plate properly.', NOW() - INTERVAL '34 days'),
(11, 12, 5, 'Modern corporate basement with RFID barrier and spotless lanes.', NOW() - INTERVAL '27 days'),
(12, 14, 4, 'Shaded private villa bay in North Khulshi, peaceful street.', NOW() - INTERVAL '16 days')
ON CONFLICT (id) DO NOTHING;

-- Sync PostgreSQL sequences so future inserts start cleanly after seeded IDs
SELECT setval('parking_categories_id_seq', COALESCE((SELECT MAX(id) FROM parking_categories), 1));
SELECT setval('users_id_seq', COALESCE((SELECT MAX(id) FROM users), 1));
SELECT setval('parking_spaces_id_seq', COALESCE((SELECT MAX(id) FROM parking_spaces), 1));
SELECT setval('space_images_id_seq', COALESCE((SELECT MAX(id) FROM space_images), 1));
SELECT setval('bookings_id_seq', COALESCE((SELECT MAX(id) FROM bookings), 1));
SELECT setval('payments_id_seq', COALESCE((SELECT MAX(id) FROM payments), 1));
SELECT setval('reviews_id_seq', COALESCE((SELECT MAX(id) FROM reviews), 1));
SELECT setval('notifications_id_seq', COALESCE((SELECT MAX(id) FROM notifications), 1));
SELECT setval('audit_logs_id_seq', COALESCE((SELECT MAX(id) FROM audit_logs), 1));
