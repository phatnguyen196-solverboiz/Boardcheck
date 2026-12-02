import { createHash } from 'node:crypto';
import { imageSize } from 'image-size';
import type { PhotoInput } from '../../core/src/index.ts';
import { ApiError } from './errors.ts';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES = 2;
export const MAX_BODY_BYTES = 15 * 1024 * 1024;

export interface ImageMetadata {
  id: string;
  side: PhotoInput['side'];
  mime: string;
  width: number;
  height: number;
  sha256: string;
}

export function inspectImage(image: PhotoInput): ImageMetadata {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(image.dataUrl);
  if (!match || match[2].length % 4 !== 0) throw new ApiError(400, 'invalid_image', 'The image must be a valid PNG, JPEG, or WebP file.');
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length > MAX_IMAGE_BYTES) throw new ApiError(413, 'image_too_large', 'Each image must be 5 MB or smaller.');
  if (!bytes.length || bytes.toString('base64') !== match[2]) throw new ApiError(400, 'invalid_image', 'The image data is invalid.');
  let dimensions;
  try { dimensions = imageSize(bytes); } catch { throw new ApiError(400, 'invalid_image', 'Could not read the image dimensions.'); }
  const mimeType = dimensions.type === 'jpg' ? 'image/jpeg' : `image/${dimensions.type}`;
  if (mimeType !== match[1]) throw new ApiError(400, 'image_type_mismatch', 'The file format does not match the declared image format.');
  const { width, height } = dimensions;
  if (!width || !height || width * height > 40_000_000) throw new ApiError(400, 'image_dimensions', 'The image must have valid dimensions and no more than 40 million pixels.');
  return { id: image.id, side: image.side, mime: match[1], width, height, sha256: createHash('sha256').update(bytes).digest('hex') };
}
