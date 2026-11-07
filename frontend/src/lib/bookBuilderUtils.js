import { BACKEND_URL } from '@/lib/api';

/** Resolves a Book Builder section/photo's image reference (relative
 * `/api/book-images/{id}` path or legacy inline data URI) into a usable
 * <img loading="lazy" decoding="async" src>. Shared between BookBuilderPage and its sub-components
 * (PhotosTray, BookSpreadCanvas) so there's one source of truth. */
export const resolveImageSrc = (obj) => {
  if (!obj) return '';
  if (obj.image_url) return obj.image_url.startsWith('http') ? obj.image_url : `${BACKEND_URL}${obj.image_url}`;
  if (obj.url) return obj.url.startsWith('http') ? obj.url : `${BACKEND_URL}${obj.url}`;
  return obj.image_data_uri || '';
};
