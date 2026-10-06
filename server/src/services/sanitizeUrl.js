/**
 * Strict URL sanitization utility.
 * Allows only specific safe protocols. Rejects javascript:, data:, vbscript: etc.
 */
export const sanitizeUrl = (url) => {
  if (!url) return '';
  try {
    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch (e) {
      const lower = String(url).toLowerCase();
      if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
        return '#';
      }
      return url;
    }

    const allowedProtocols = ['http:', 'https:', 'mailto:', 'tel:'];
    
    if (allowedProtocols.includes(parsedUrl.protocol)) {
      return parsedUrl.href;
    }
    
    return '#';
  } catch (error) {
    return '#';
  }
};

