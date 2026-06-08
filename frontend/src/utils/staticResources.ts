const STATIC_RESOURCE_PREFIX = '/static/';
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001F\u007F]/;
const PATH_TRAVERSAL_PATTERN = /(^|\/)\.\.($|\/)/;
const SAFE_RESOURCE_PART_PATTERN = /^[a-zA-Z0-9_-]+$/;

const normalizeStaticResourceUrl = (url?: string) => {
  if (!url) return '';

  const trimmedUrl = url.trim();
  if (!trimmedUrl.startsWith(STATIC_RESOURCE_PREFIX)) return '';
  if (CONTROL_CHARACTER_PATTERN.test(trimmedUrl)) return '';
  if (PATH_TRAVERSAL_PATTERN.test(trimmedUrl)) return '';

  try {
    const decodedUrl = decodeURIComponent(trimmedUrl);
    if (PATH_TRAVERSAL_PATTERN.test(decodedUrl)) return '';
  } catch {
    return '';
  }

  return trimmedUrl;
};

export const isSafeStaticResourceUrl = (url?: string) => Boolean(normalizeStaticResourceUrl(url));

export const getSafeStaticResourceUrl = (url?: string) => normalizeStaticResourceUrl(url);

export const getDownloadFileName = (url?: string) => {
  const safeUrl = getSafeStaticResourceUrl(url);
  if (!safeUrl) return undefined;

  const fileName = safeUrl.split('/').filter(Boolean).pop();
  if (!fileName) return undefined;

  try {
    return decodeURIComponent(fileName);
  } catch {
    return fileName;
  }
};

export const getSafeExerciseResourceUrl = (
  category: 'reading' | 'listening' | 'writing' | 'speaking',
  id: string,
  type: string,
  suffix = '.txt'
) => {
  if (!SAFE_RESOURCE_PART_PATTERN.test(id) || !SAFE_RESOURCE_PART_PATTERN.test(type)) return '';
  if (!/^(?:_[a-z])?\.json$|^\.txt$/.test(suffix)) return '';

  return getSafeStaticResourceUrl(`${STATIC_RESOURCE_PREFIX}${category}/${id}_${type}${suffix}`);
};
