/**
 * Strict URL sanitization utility.
 * Allows only specific safe protocols. Rejects javascript:, data:, vbscript: etc.
 */
export const sanitizeUrl = (url) => {
  if (!url) return '';
  try {
    // Attempt to parse the URL
    // If it's a relative path or email without mailto:, it might throw or not parse correctly.
    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch (e) {
      // If it fails to parse but starts with valid chars (e.g. "www.google.com" or "user@example.com"),
      // we can prepend https:// or mailto: and try again, but for safety, if it's relative or invalid,
      // we check for forbidden patterns directly.
      const lower = url.toLowerCase();
      if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
        return '#';
      }
      return url;
    }

    const allowedProtocols = ['http:', 'https:', 'mailto:', 'tel:'];
    
    if (allowedProtocols.includes(parsedUrl.protocol)) {
      return parsedUrl.href;
    }
    
    // If it's an unrecognized protocol (like javascript:), return a safe fallback
    return '#';
  } catch (error) {
    return '#';
  }
};

