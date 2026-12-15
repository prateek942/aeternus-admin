-- Database schema for Aeternus Admin

CREATE TABLE IF NOT EXISTS plants (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  location VARCHAR(150) NOT NULL,
  capacity_mw NUMERIC(8, 2) NOT NULL,
  status VARCHAR(40) NOT NULL CHECK (status IN ('Operational', 'Maintenance', 'Offline', 'Under Construction')),
  plant_code VARCHAR(30) UNIQUE NOT NULL,
  commissioned_on DATE,
  latitude NUMERIC(9, 6),
  longitude NUMERIC(9, 6),
  current_output_mw NUMERIC(8, 2) DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assets (
  id SERIAL PRIMARY KEY,
  plant_id INTEGER NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  type VARCHAR(60) NOT NULL,
  status VARCHAR(40) NOT NULL CHECK (status IN ('Operational', 'Under Maintenance', 'Faulty')),
  serial_no VARCHAR(80) UNIQUE NOT NULL,
  location VARCHAR(150),
  installed_on DATE,
  last_activity TIMESTAMPTZ,
  image_url TEXT
);

CREATE TABLE IF NOT EXISTS performance_logs (
  id SERIAL PRIMARY KEY,
  plant_id INTEGER NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  energy_kwh NUMERIC(12, 2) NOT NULL,
  efficiency_pct NUMERIC(5, 2) NOT NULL,
  UNIQUE (plant_id, log_date)
);

CREATE TABLE IF NOT EXISTS maintenance_logs (
  id SERIAL PRIMARY KEY,
  plant_id INTEGER NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  asset_id INTEGER REFERENCES assets(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  performed_on DATE NOT NULL,
  status VARCHAR(40) NOT NULL
);

CREATE TABLE IF NOT EXISTS alerts (
  id SERIAL PRIMARY KEY,
  plant_id INTEGER NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  asset_id INTEGER REFERENCES assets(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  severity VARCHAR(20) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'viewer' CHECK (role IN ('admin', 'viewer'))
);
