CREATE TABLE teams (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  api_key_hash TEXT NOT NULL UNIQUE,
  monthly_token_limit BIGINT NOT NULL,
  force_local BOOLEAN NOT NULL DEFAULT FALSE,
  markets TEXT[] NOT NULL DEFAULT '{ID}'
);

CREATE TABLE usage_logs (
  id BIGSERIAL PRIMARY KEY,
  team_id INT REFERENCES teams(id),
  model TEXT,
  prompt_tokens INT,
  completion_tokens INT,
  cached BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now()
);