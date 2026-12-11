/**
 * Visually lossless client-side image compression for crisp uploads (PNG/JPG/WebP -> WebP).
 * Keeps Retina-grade resolution (up to maxWidth) and skips SVGs/GIFs or if output isn't smaller.
 */
export const compressImageHighQuality = async (
  file,
  { maxWidth = 1600, maxHeight = 1600, quality = 0.9 } = {}
) => {
  if (!file || !file.type || !file.type.startsWith('image/')) {
    return { file, originalSize: file?.size || 0, compressedSize: file?.size || 0, wasCompressed: false };
  }

  // Skip animated GIFs and vector SVGs
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return { file, originalSize: file.size, compressedSize: file.size, wasCompressed: false };
  }

  try {
    const img = await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const imageEl = new Image();
      imageEl.onload = () => {
        URL.revokeObjectURL(url);
        resolve(imageEl);
      };
      imageEl.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };
      imageEl.src = url;
    });

    let { width, height } = img;
    if (!width || !height) {
      return { file, originalSize: file.size, compressedSize: file.size, wasCompressed: false };
    }

    // Scale down proportionally only when image exceeds Retina cap
    const widthRatio = maxWidth / width;
    const heightRatio = maxHeight / height;
    const scale = Math.min(1, widthRatio, heightRatio);
    const targetWidth = Math.round(width * scale);
    const targetHeight = Math.round(height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { file, originalSize: file.size, compressedSize: file.size, wasCompressed: false };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (!blob || blob.size >= file.size) {
      return { file, originalSize: file.size, compressedSize: file.size, wasCompressed: false };
    }

    const baseName = (file.name || 'image').replace(/\.[^.]+$/, '');
    const compressedFile = new File([blob], `${baseName}.webp`, {
      type: 'image/webp',
      lastModified: Date.now()
    });

    return {
      file: compressedFile,
      originalSize: file.size,
      compressedSize: compressedFile.size,
      wasCompressed: true
    };
  } catch (err) {
    console.warn('Image compression skipped, using original:', err);
    return { file, originalSize: file.size, compressedSize: file.size, wasCompressed: false };
  }
};

/**
 * Inject lossless/high-quality Cloudinary delivery flags (f_auto, q_auto:best, capped width)
 * on existing or newly uploaded Cloudinary image URLs without duplicating transforms.
 */
export const optimizeCloudinaryUrl = (url, { width = 1200, quality = 'auto:best' } = {}) => {
  if (!url || typeof url !== 'string') return url;
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }

  // Only inject if no transformation segment already sits before version / folder
  const marker = '/image/upload/';
  const idx = url.indexOf(marker);
  const rest = url.slice(idx + marker.length);
  if (/^(v\d+\/|paultech_)/.test(rest)) {
    return `${url.slice(0, idx + marker.length)}f_auto,q_${quality},w_${width},c_limit/${rest}`;
  }
  return url;
};
