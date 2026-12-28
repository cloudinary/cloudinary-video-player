// The random part keeps the IDs of two bundles on one page apart (CDN and npm, or two versions): each has its own count
const bundle = Math.random().toString(36).slice(2, 8);
let count = 0;

/** An element ID that no other player part on the page has: `cld-vp-{name}-…`. */
export const uniqueId = (name: string): string => `cld-vp-${name}-${bundle}-${++count}`;
