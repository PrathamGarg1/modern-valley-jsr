CREATE TABLE IF NOT EXISTS property_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  headline TEXT NOT NULL DEFAULT 'TO-LET',
  property_name TEXT NOT NULL DEFAULT 'House No. 78 PG',
  subtitle TEXT NOT NULL DEFAULT 'PG FOR BOYS / GIRLS',
  address TEXT NOT NULL DEFAULT 'House No. 78, Modern Valley, Khanpur, Near CU',
  landmark TEXT NOT NULL DEFAULT 'Walking distance from Chandigarh University route & Khanpur market',
  maps_url TEXT NOT NULL DEFAULT 'https://maps.google.com/?q=Modern+Valley+Khanpur+Near+Chandigarh+University',
  phone_primary TEXT NOT NULL DEFAULT '7986988970',
  phone_secondary TEXT NOT NULL DEFAULT '9646103945',
  overall_status TEXT NOT NULL DEFAULT 'available' CHECK (overall_status IN ('available', 'limited', 'full')),
  announcement TEXT NOT NULL DEFAULT 'Admissions open for Chandigarh University students — immediate move-in available.',
  amenities JSONB NOT NULL DEFAULT '["High-Speed Wi-Fi","Homely Meals (3 Times)","RO Drinking Water","24x7 Power Backup","CCTV Security","Attached Washrooms","Study Table & Almirah","Two-Wheeler Parking"]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_listings (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('boys', 'girls')),
  ac_type TEXT NOT NULL CHECK (ac_type IN ('AC', 'Non-AC', 'Cooler')),
  total_beds INTEGER NOT NULL CHECK (total_beds >= 1 AND total_beds <= 50),
  available_beds INTEGER NOT NULL CHECK (available_beds >= 0 AND available_beds <= 50),
  monthly_rent INTEGER NOT NULL CHECK (monthly_rent >= 500 AND monthly_rent <= 100000),
  security_deposit INTEGER NOT NULL DEFAULT 0 CHECK (security_deposit >= 0 AND security_deposit <= 100000),
  highlights TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions (expires_at);
CREATE INDEX IF NOT EXISTS idx_room_listings_sort ON room_listings (gender, sort_order, id);

INSERT INTO property_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

INSERT INTO room_listings (title, gender, ac_type, total_beds, available_beds, monthly_rent, security_deposit, highlights, is_active, sort_order)
SELECT v.title, v.gender, v.ac_type, v.total_beds, v.available_beds, v.monthly_rent, v.security_deposit, v.highlights, TRUE, v.sort_order
FROM (
  VALUES
    ('Double Sharing (AC)', 'boys', 'AC', 4, 2, 7500, 3000, 'Attached bath, balcony, study desk, Wi-Fi & meals included', 1),
    ('Triple Sharing (Non-AC)', 'boys', 'Non-AC', 6, 3, 6000, 2500, 'Spacious ventilated room, cooler-ready, Wi-Fi & meals included', 2),
    ('Single Private Room', 'boys', 'AC', 2, 1, 10500, 5000, 'Private room with attached washroom, quiet study corner', 3),
    ('Double Sharing (AC)', 'girls', 'AC', 4, 2, 7500, 3000, 'Secure floor, attached washroom, wardrobe, Wi-Fi & homely food', 1),
    ('Triple Sharing (Cooler)', 'girls', 'Cooler', 6, 2, 6200, 2500, 'Bright airy room, individual almirah, RO water & 3 meals', 2),
    ('Single Private Room', 'girls', 'Non-AC', 2, 0, 9500, 4000, 'Independent room with balcony & attached bathroom', 3)
) AS v(title, gender, ac_type, total_beds, available_beds, monthly_rent, security_deposit, highlights, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM room_listings LIMIT 1);
