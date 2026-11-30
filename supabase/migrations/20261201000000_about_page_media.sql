-- T11: photos of the store and office, and a promo video, shown on the About page.
-- about_photos: [{ "url": text, "caption_fa": text, "caption_ar": text, "caption_en": text }]
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS about_photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS about_video_url TEXT;

ALTER TABLE public.store_settings
  DROP CONSTRAINT IF EXISTS store_settings_about_photos_check;
ALTER TABLE public.store_settings
  ADD CONSTRAINT store_settings_about_photos_check
  CHECK (jsonb_typeof(about_photos) = 'array' AND jsonb_array_length(about_photos) <= 12);
