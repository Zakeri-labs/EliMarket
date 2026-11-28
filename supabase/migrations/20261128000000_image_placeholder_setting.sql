-- T02: what the storefront shows while an image loads — grey shimmer or the store logo.
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS image_placeholder TEXT NOT NULL DEFAULT 'skeleton';

ALTER TABLE public.store_settings
  DROP CONSTRAINT IF EXISTS store_settings_image_placeholder_check;
ALTER TABLE public.store_settings
  ADD CONSTRAINT store_settings_image_placeholder_check
  CHECK (image_placeholder IN ('skeleton', 'logo'));
