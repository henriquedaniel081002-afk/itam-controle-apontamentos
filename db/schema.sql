CREATE TABLE IF NOT EXISTS app_state (id integer PRIMARY KEY CHECK(id=1), revision bigint NOT NULL DEFAULT 0, base_revision bigint NOT NULL DEFAULT 0, payload jsonb NOT NULL DEFAULT '{"bases":{},"confirmations":{}}', updated_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE app_state ADD COLUMN IF NOT EXISTS base_revision bigint NOT NULL DEFAULT 0;
INSERT INTO app_state(id) VALUES(1) ON CONFLICT DO NOTHING;
