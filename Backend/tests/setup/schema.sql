CREATE TABLE IF NOT EXISTS users (
  user_id           SERIAL PRIMARY KEY,
  first_name        VARCHAR(50),
  last_name         VARCHAR(50),
  email             VARCHAR(100) UNIQUE NOT NULL,
  role              VARCHAR(20) DEFAULT 'participant',
  password_hash     VARCHAR(255),
  student_id_number INTEGER,
  created_at        TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_sensitive_info (
  sensitive_info_id       SERIAL PRIMARY KEY,
  user_id                 INTEGER UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  dietary_restrictions    TEXT,
  medical_info            TEXT,
  emergency_contact_name  TEXT,
  emergency_contact_phone VARCHAR(15),
  created_at              TIMESTAMPTZ DEFAULT NOW(),
  updated_at              TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organizations (
  organization_id   SERIAL PRIMARY KEY,
  user_id           INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
  name              VARCHAR(255),
  description       TEXT,
  organization_type VARCHAR(100),
  founded_date      DATE,
  email             VARCHAR(255),
  phone             VARCHAR(15),
  website           VARCHAR(255),
  address           TEXT,
  city              VARCHAR(100),
  state             VARCHAR(100),
  zip_code          VARCHAR(10),
  country           VARCHAR(100),
  is_verified       BOOLEAN DEFAULT false,
  is_active         BOOLEAN DEFAULT true,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS programs (
  program_id        SERIAL PRIMARY KEY,
  organization_id   INTEGER REFERENCES organizations(organization_id) ON DELETE CASCADE,
  program_name      VARCHAR,
  description       TEXT,
  max_participants  INTEGER,
  start_date        DATE,
  end_date          DATE,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  cost              NUMERIC DEFAULT 0,
  category          VARCHAR,
  image_url         TEXT,
  itinerary         TEXT,
  packing_list      TEXT,
  fullness          VARCHAR,
  status            VARCHAR DEFAULT 'open',
  waiver            TEXT
);

CREATE TABLE IF NOT EXISTS registrations (
  registration_id   SERIAL PRIMARY KEY,
  user_id           INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
  program_id        INTEGER REFERENCES programs(program_id) ON DELETE CASCADE,
  registration_date TIMESTAMP DEFAULT NOW(),
  status            VARCHAR(20) DEFAULT 'active',
  paid              BOOLEAN DEFAULT false,
  waiver            TEXT
);

CREATE TABLE IF NOT EXISTS program_leaders (
  id          SERIAL PRIMARY KEY,
  program_id  INTEGER REFERENCES programs(program_id) ON DELETE CASCADE,
  user_id     INTEGER REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS token_blocklist (
  token       TEXT PRIMARY KEY,
  expires_at  TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS announcements (
  announcement_id  SERIAL PRIMARY KEY,
  program_id       INTEGER REFERENCES programs(program_id) ON DELETE CASCADE,
  sender_id        INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
  subject          VARCHAR(255) NOT NULL,
  message          TEXT NOT NULL,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS announcement_reads (
  announcement_id  INTEGER REFERENCES announcements(announcement_id) ON DELETE CASCADE,
  user_id          INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
  read_at          TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (announcement_id, user_id)
);
