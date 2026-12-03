// Downscale a camera photo on the phone before upload.
// - longest side at most 800 px
// - JPEG at ~0.8 quality
// - EXIF orientation applied (createImageBitmap 'from-image', or the
//   browser's default image-orientation for <img>), so the pixels are upright
// - re-encoding through a canvas drops all metadata, including GPS

const MAX_SIDE = 800;
const MAX_BYTES = 900 * 1024; // storage rules allow < 1 MB

async function decode(file) {
  if ('createImageBitmap' in window) {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { source: bmp, width: bmp.width, height: bmp.height, done: () => bmp.close && bmp.close() };
    } catch (e) {
      // fall through to <img>
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.style.imageOrientation = 'from-image';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('Could not read that photo.'));
      img.src = url;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

function toBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not process that photo.'))), 'image/jpeg', quality);
  });
}

export async function downscale(file) {
  const img = await decode(file);
  try {
    let scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    let quality = 0.8;
    for (let attempt = 0; attempt < 4; attempt++) {
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img.source, 0, 0, w, h);
      const blob = await toBlob(canvas, quality);
      if (blob.size <= MAX_BYTES) return blob;
      quality -= 0.15;
      scale *= 0.8;
    }
    throw new Error('That photo is too large to upload.');
  } finally {
    img.done();
  }
}
