-- WARNING: This script destroys all schemas and data in the target database.
-- Use only in development or on a disposable database.
-- Backup first.

DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT schema_name
        FROM information_schema.schemata
        WHERE schema_name NOT IN (
            'pg_catalog',
            'information_schema',
            'pg_toast',
            'pg_temp_1',
            'pg_toast_temp_1'
        )
        AND schema_name NOT LIKE 'pg_%'
    )
    LOOP
        EXECUTE format('DROP SCHEMA IF EXISTS %I CASCADE', r.schema_name);
    END LOOP;
END $$;

CREATE SCHEMA public;
ALTER SCHEMA public OWNER TO postgres;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;
