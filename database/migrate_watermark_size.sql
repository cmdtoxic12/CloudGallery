-- Watermark size settings (safe to re-run)
ALTER TABLE galleries ADD COLUMN IF NOT EXISTS watermark_logo_size INTEGER DEFAULT 200;
ALTER TABLE galleries ADD COLUMN IF NOT EXISTS watermark_text_size INTEGER DEFAULT 36;
