-- نظام تحليل الشكاوى والمقترحات بالذكاء الاصطناعي — مخطط PostgreSQL
-- Idempotent: safe to run on every start.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS categories (
  code         varchar(60) PRIMARY KEY,
  report_type  varchar(20) NOT NULL CHECK (report_type IN ('complaint','suggestion')),
  name_ar      varchar(120) NOT NULL,
  description  text,
  is_active    boolean NOT NULL DEFAULT true,
  sort_order   int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS admins (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          varchar(100) NOT NULL,
  email         varchar(255) NOT NULL UNIQUE,
  password_hash text NOT NULL,
  is_active     boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reference_counters (
  year      int PRIMARY KEY,
  last_value int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reports (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number     varchar(30) NOT NULL UNIQUE,
  student_name         varchar(100) NOT NULL,
  phone_encrypted      text NOT NULL,
  report_type          varchar(20) NOT NULL CHECK (report_type IN ('complaint','suggestion')),
  original_description text NOT NULL,
  category_code        varchar(60) NOT NULL REFERENCES categories(code),
  summary              text NOT NULL,
  location             varchar(255),
  location_key         varchar(255),
  affected_service     varchar(150),
  duration_text        varchar(100),
  impact_level         varchar(20) CHECK (impact_level IS NULL OR impact_level IN ('low','medium','high','unknown')),
  scope_status         varchar(20) CHECK (scope_status IS NULL OR scope_status IN ('in_scope','out_of_scope','unclear')),
  status               varchar(30) NOT NULL DEFAULT 'submitted'
                       CHECK (status IN ('submitted','under_review','in_progress','completed','closed')),
  analysis_source      varchar(20) NOT NULL DEFAULT 'ai' CHECK (analysis_source IN ('ai','manual')),
  was_ai_edited        boolean NOT NULL DEFAULT false,
  edited_fields        text[] NOT NULL DEFAULT '{}',
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  completed_at         timestamptz,
  closed_at            timestamptz
);
CREATE INDEX IF NOT EXISTS ix_reports_category ON reports(category_code);
CREATE INDEX IF NOT EXISTS ix_reports_status ON reports(status);
CREATE INDEX IF NOT EXISTS ix_reports_created ON reports(created_at DESC);
CREATE INDEX IF NOT EXISTS ix_reports_location_key ON reports(location_key);

CREATE TABLE IF NOT EXISTS report_drafts (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash          char(64) NOT NULL,
  report_type         varchar(20) NOT NULL CHECK (report_type IN ('complaint','suggestion')),
  description         text NOT NULL,
  ai_result           jsonb NOT NULL,
  model_id            varchar(100),
  prompt_version      varchar(60),
  latency_ms          int,
  status              varchar(20) NOT NULL DEFAULT 'analyzed' CHECK (status IN ('analyzed','submitted','expired')),
  created_at          timestamptz NOT NULL DEFAULT now(),
  expires_at          timestamptz NOT NULL,
  submitted_report_id uuid REFERENCES reports(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS ix_drafts_expires ON report_drafts(expires_at);

CREATE TABLE IF NOT EXISTS ai_analyses (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id      uuid NOT NULL UNIQUE REFERENCES reports(id) ON DELETE CASCADE,
  model_id       varchar(100) NOT NULL,
  prompt_version varchar(60) NOT NULL,
  result_json    jsonb NOT NULL,
  latency_ms     int,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS report_events (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id   uuid NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  event_type  varchar(40) NOT NULL,
  old_status  varchar(30),
  new_status  varchar(30),
  actor_id    uuid REFERENCES admins(id) ON DELETE SET NULL,
  actor_label varchar(100) NOT NULL,
  note        text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_events_report ON report_events(report_id, created_at);

CREATE TABLE IF NOT EXISTS report_notes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id  uuid NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  admin_id   uuid REFERENCES admins(id) ON DELETE SET NULL,
  admin_name varchar(100) NOT NULL,
  body       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_notes_report ON report_notes(report_id, created_at);
