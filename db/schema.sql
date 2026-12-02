CREATE TABLE IF NOT EXISTS app_state (id integer PRIMARY KEY CHECK(id=1), revision bigint NOT NULL DEFAULT 0, payload jsonb NOT NULL DEFAULT '{"bases":{},"confirmations":{}}', updated_at timestamptz NOT NULL DEFAULT now());
INSERT INTO app_state(id) VALUES(1) ON CONFLICT DO NOTHING;
