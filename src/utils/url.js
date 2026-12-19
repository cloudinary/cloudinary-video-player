const SAFE_PROTOCOLS = ['http:', 'https:'];

// Config URLs are opened or linked as-is, so only http(s) may pass (no `javascript:`, `data:`, ...).
// Relative URLs resolve against the page, so they pass when the page is http(s).
export const isSafeUrl = (url) => {
  if (typeof url !== 'string') {
    return false;
  }
  try {
    return SAFE_PROTOCOLS.includes(new URL(url, window.location.href).protocol);
  } catch {
    return false;
  }
};
