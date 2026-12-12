const getWatermarkedUrl = (publicId, gallery = {}, opts = {}) => {
  if (!publicId) return null;

  // fl_attachment forces Content-Disposition: attachment; Cloudinary adds the correct extension
  const flags = opts.attachment
    ? `attachment:${String(opts.attachment).replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '_')}`
    : undefined;

  const deliver = (extra) =>
    cloudinary.url(publicId, { transformation: extra, flags, secure: true });

  if (!gallery.watermark_enabled) {
    // Note: skip fetch_format:'auto' here so downloads keep the ORIGINAL format
    // (otherwise visitors may get a .webp file named .jpg)
    return deliver([{ quality: 'auto:best' }]);
  }

  const gravity = gallery.watermark_position || 'south_east';
  const opacity = Math.min(100, Math.max(10, parseInt(gallery.watermark_opacity, 10) || 50));
  const transformation = [];

  if (gallery.watermark_logo_public_id) {
    transformation.push({
      overlay: String(gallery.watermark_logo_public_id).replace(/\//g, ':'),
      gravity, opacity, width: 200, flags: 'relative', x: 20, y: 20,
    });
  }

  if (gallery.watermark_text && String(gallery.watermark_text).trim()) {
    transformation.push({
      overlay: { font_family: 'Arial', font_size: 36, font_weight: 'bold',
                 text: String(gallery.watermark_text).trim().slice(0, 80) },
      gravity: gallery.watermark_logo_public_id ? 'south' : gravity,
      opacity, color: 'white', x: 20, y: 20,
    });
  }

  if (transformation.length === 0) {
    return deliver([{ quality: 'auto:best' }]);
  }

  return deliver([...transformation, { quality: 'auto:best' }]);
};