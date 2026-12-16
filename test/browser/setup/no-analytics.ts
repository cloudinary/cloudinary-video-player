// The browser tests send no analytics to production: the usage report (`fetch`) and Cloudinary analytics
// (`navigator.sendBeacon`) to these hosts end here. Plain replacements, not mocks: `vi.restoreAllMocks()` keeps them.
const HOSTS = new Set(['analytics-api-s.cloudinary.com', 'video-analytics-api.cloudinary.com']);
const blocked = (url: string | URL | Request): boolean => HOSTS.has(new URL(url instanceof Request ? url.url : url, location.href).host);

const network = window.fetch.bind(window);
window.fetch = (input, init) => (blocked(input) ? Promise.resolve(new Response(null, { status: 204 })) : network(input, init));
const beacon = navigator.sendBeacon.bind(navigator);
navigator.sendBeacon = (url, data) => blocked(url) || beacon(url, data);
