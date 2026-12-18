-- Run ONCE on the production database right after the security fix is deployed.
--
-- Before the fix, anyone could read every user's password-reset and
-- email-verification tokens through the public user endpoints. This makes
-- every outstanding token useless. Nothing else changes:
--   * a user who still needs a reset just asks for a new link ("Forgot password");
--   * an unverified user asks for a new verification email ("Resend").
--
-- Usage:  psql "$DATABASE_URL" -f scripts/clear-auth-tokens.sql

BEGIN;

SELECT
  count(*) FILTER (WHERE password_reset_token IS NOT NULL) AS reset_tokens_before,
  count(*) FILTER (WHERE verification_token IS NOT NULL)   AS verification_tokens_before
FROM users;

UPDATE users
SET password_reset_token      = NULL,
    password_reset_expiry     = NULL,
    verification_token        = NULL,
    verification_token_expiry = NULL
WHERE password_reset_token IS NOT NULL
   OR verification_token IS NOT NULL;

SELECT
  count(*) FILTER (WHERE password_reset_token IS NOT NULL) AS reset_tokens_after,
  count(*) FILTER (WHERE verification_token IS NOT NULL)   AS verification_tokens_after
FROM users;

-- Optional, stronger: also log everyone out, in case a leaked token was
-- already used to take over an account. Users simply log in again.
-- DELETE FROM session;

COMMIT;
