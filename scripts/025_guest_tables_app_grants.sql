-- 025_guest_tables_app_grants.sql — let eldoria_app read/write guest + checkout consent rows.

GRANT SELECT, INSERT, UPDATE, DELETE ON guest_consent_log TO eldoria_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON guest_ip_turns TO eldoria_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON checkout_consent_log TO eldoria_app;

DROP POLICY IF EXISTS eldoria_app_all ON guest_consent_log;
CREATE POLICY eldoria_app_all ON guest_consent_log
  FOR ALL TO eldoria_app USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS eldoria_app_all ON guest_ip_turns;
CREATE POLICY eldoria_app_all ON guest_ip_turns
  FOR ALL TO eldoria_app USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS eldoria_app_all ON checkout_consent_log;
CREATE POLICY eldoria_app_all ON checkout_consent_log
  FOR ALL TO eldoria_app USING (true) WITH CHECK (true);

INSERT INTO schema_migrations (id)
VALUES ('025_guest_tables_app_grants')
ON CONFLICT (id) DO NOTHING;