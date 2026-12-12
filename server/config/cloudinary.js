const cloudinary = require('cloudinary').v2;
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Upload a buffer/stream to Cloudinary
 */
const uploadToCloudinary = (fileBuffer, options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder || 'cloudgallery',
        resource_type: options.resource_type || 'image',
        // HEIC/HEIF (iPhone) accepted; Cloudinary stores original and serves JPG/WebP via fetch_format
        transformation: options.skipTransform
          ? undefined
          : [
              { quality: 'auto:good' },
              { fetch_format: 'auto' },
            ],
        ...options,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    uploadStream.end(fileBuffer);
  });
};

/**
 * Generate optimized thumbnail URL
 */
const getThumbnailUrl = (publicId, width = 400) => {
  return cloudinary.url(publicId, {
    width,
    height: width,
    crop: 'fill',
    quality: 'auto:good',
    fetch_format: 'auto',
  });
};

/**
 * Build a Cloudinary URL with optional text + logo watermark overlays.
 * Applied at delivery time so originals stay clean in storage.
 */
/**
 * @param {string} publicId
 * @param {object} gallery watermark settings
 * @param {{ attachment?: string|boolean }} [options] if attachment set, force Content-Disposition download
 */
/**
 * Build a Cloudinary URL with optional text + logo watermark overlays.
 * Applied at delivery time so originals stay clean in storage.
 *
 * @param {string} publicId
 * @param {object} gallery watermark settings from DB
 * @param {{ attachment?: string|boolean }} [opts]
 *   If attachment is set, adds fl_attachment so the browser downloads
 *   instead of navigating. Pass a filename (extension stripped for Cloudinary).
 *   Skips fetch_format:'auto' so the file keeps its original format.
 */
const getWatermarkedUrl = (publicId, gallery = {}, opts = {}) => {
  if (!publicId) return null;

  // fl_attachment forces Content-Disposition: attachment; Cloudinary adds the correct extension
  const flags = opts.attachment
    ? `attachment:${String(opts.attachment).replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '_')}`
    : undefined;

  // No fetch_format:'auto' — downloads keep the ORIGINAL format
  // (otherwise visitors may get a .webp file named .jpg)
  const deliver = (extra) =>
    cloudinary.url(publicId, {
      transformation: extra,
      flags,
      secure: true,
    });

  if (!gallery.watermark_enabled) {
    return deliver([{ quality: 'auto:best' }]);
  }

  const gravity = gallery.watermark_position || 'south_east';
  const opacity = Math.min(100, Math.max(10, parseInt(gallery.watermark_opacity, 10) || 50));
  // From gallery settings (Edit Gallery UI); defaults match previous hardcodes
  const logoSize = Math.min(800, Math.max(60, parseInt(gallery.watermark_logo_size, 10) || 200));
  const textSize = Math.min(120, Math.max(12, parseInt(gallery.watermark_text_size, 10) || 36));
  const transformation = [];

  // Logo overlay (public_id uses : instead of / in overlays)
  if (gallery.watermark_logo_public_id) {
    transformation.push({
      overlay: String(gallery.watermark_logo_public_id).replace(/\//g, ':'),
      gravity,
      opacity,
      width: logoSize,
      flags: 'relative',
      x: 20,
      y: 20,
    });
  }

  // Text watermark
  if (gallery.watermark_text && String(gallery.watermark_text).trim()) {
    transformation.push({
      overlay: {
        font_family: 'Arial',
        font_size: textSize,
        font_weight: 'bold',
        text: String(gallery.watermark_text).trim().slice(0, 80),
      },
      gravity: gallery.watermark_logo_public_id ? 'south' : gravity,
      opacity,
      color: 'white',
      x: 20,
      y: 20,
    });
  }

  // If enabled but no text/logo, still return clean high-quality URL
  if (transformation.length === 0) {
    return cloudinary.url(publicId, {
      quality: 'auto:best',
      fetch_format: 'auto',
      secure: true,
      ...(attachName ? { flags: `attachment:${attachName}` } : {}),
    });
  }

  return cloudinary.url(publicId, {
    transformation: [
      ...transformation,
      { quality: 'auto:best' },
      { fetch_format: 'auto' },
    ],
    secure: true,
    ...(attachName ? { flags: `attachment:${attachName}` } : {}),
  });
};

/**
 * Delete image from Cloudinary
 */
const deleteFromCloudinary = async (publicId) => {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result;
  } catch (error) {
    console.error('Cloudinary delete error:', error);
    throw error;
  }
};

module.exports = {
  cloudinary,
  uploadToCloudinary,
  getThumbnailUrl,
  getWatermarkedUrl,
  deleteFromCloudinary,
};
