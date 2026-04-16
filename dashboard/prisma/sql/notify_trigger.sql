-- Trigger Postgres NOTIFY setiap kali baris baru masuk ke tabel transmissions.
-- Dipakai oleh SSE route (/api/stream) untuk push update live ke browser
-- tanpa perlu polling. Dijalankan SEKALI setelah `prisma migrate dev --name init`.
--
-- Cara apply:
--   psql -d uts_iot -f prisma/sql/notify_trigger.sql
-- atau paste isi file ini ke `prisma/migrations/<timestamp>_notify_trigger/migration.sql`
-- kalau mau diatur sebagai migration Prisma.

CREATE OR REPLACE FUNCTION notify_tx() RETURNS trigger AS $$
BEGIN
  PERFORM pg_notify(
    'tx_channel',
    NEW.session_id || ':' || NEW.seq || ':' || NEW.latency_ms
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tx_notify ON transmissions;

CREATE TRIGGER tx_notify
  AFTER INSERT ON transmissions
  FOR EACH ROW EXECUTE FUNCTION notify_tx();
