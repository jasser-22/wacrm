-- ============================================================
-- whatsapp_config: optional per-account Meta App Secret
--
-- Root cause addressed:
--   Webhook signature verification previously used only the global
--   META_APP_SECRET env var. That works for exactly one Meta App,
--   but fails for additional accounts connected to different apps:
--   Meta signs each webhook with that app's own secret.
--
-- This column stores the account-specific app secret encrypted
-- (same encryption helper used for tokens). The webhook route can
-- then verify signatures against the matched number's app secret.
-- ============================================================

ALTER TABLE whatsapp_config
	ADD COLUMN IF NOT EXISTS app_secret TEXT;

COMMENT ON COLUMN whatsapp_config.app_secret IS
	'Encrypted Meta App Secret for webhook signature verification (optional; falls back to global env secret).';
