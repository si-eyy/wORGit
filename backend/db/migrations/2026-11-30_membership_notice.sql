-- =====================================================================
-- wORGit migration 2026-11-30: the MEMBERSHIP notification
-- When the System Administrator removes a member (AD-04), the student gets a notification
-- "You were removed from {org}." with the optional reason. Only notifications.type changes:
-- its CHECK list gets MEMBERSHIP. No new table or column; the reason lives in the message text.
-- Safe to run more than once. Run it after 2026-11-29_avatars.sql.
-- Fresh installs do not need this file: worgit_schema_empty.sql already has it.
-- =====================================================================
BEGIN;
SET LOCAL search_path TO worgit;

-- Drops whichever CHECK lists the notification types (whatever its name), then adds the new list.
DO $$
DECLARE c record;
BEGIN
  FOR c IN SELECT conname FROM pg_constraint
            WHERE conrelid = 'worgit.notifications'::regclass AND contype = 'c'
              AND pg_get_constraintdef(oid) LIKE '%PEER_CONNECTION%' LOOP
    EXECUTE format('ALTER TABLE worgit.notifications DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN ('PEER_CONNECTION', 'APPLICATION', 'ACHIEVEMENT', 'AVATAR', 'MEMBERSHIP'));

COMMIT;
