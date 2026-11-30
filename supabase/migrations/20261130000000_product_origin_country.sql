-- T08/T09: country of origin per product (ISO 3166-1 alpha-2, e.g. 'IN', 'OM').
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS origin_country TEXT;

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_origin_country_check;
ALTER TABLE public.products
  ADD CONSTRAINT products_origin_country_check
  CHECK (origin_country IS NULL OR origin_country ~ '^[A-Z]{2}$');

CREATE INDEX IF NOT EXISTS products_origin_country_idx ON public.products (origin_country);

-- T10: brand names per language (brands.name stays the Persian/default name).
ALTER TABLE public.brands
  ADD COLUMN IF NOT EXISTS name_en TEXT,
  ADD COLUMN IF NOT EXISTS name_ar TEXT;
