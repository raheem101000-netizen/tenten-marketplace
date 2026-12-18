-- Achievements are no longer something every account can hand out.
-- New accounts start with can_issue_achievements = 0 (shared/schema.ts), and
-- every existing non-admin account is set to 0. Admins can still switch it on
-- per user in the admin panel; tournament organizers and their server staff can
-- still award achievements for their own tournaments (server-side rule).
--
-- Usage:  psql "$DATABASE_URL" -f scripts/achievements-off-by-default.sql

BEGIN;

ALTER TABLE users ALTER COLUMN can_issue_achievements SET DEFAULT 0;

UPDATE users
SET can_issue_achievements = 0
WHERE coalesce(can_issue_achievements, 1) <> 0
  AND coalesce(is_admin, 0) <> 1
  AND coalesce(role, '') <> 'admin';

SELECT count(*) AS non_admins_still_allowed
FROM users
WHERE can_issue_achievements = 1 AND coalesce(is_admin, 0) <> 1 AND coalesce(role, '') <> 'admin';

COMMIT;
