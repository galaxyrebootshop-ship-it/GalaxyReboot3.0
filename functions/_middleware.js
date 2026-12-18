// functions/_middleware.js
// Block public HTTP access to internal/backup files and normalize portal routes case-insensitively.

const BLOCKED_EXACT_PATHS = new Set([
  '/full_page.html',
  '/live.html',
  '/repo_bundle.zip.url'
]);

const BLOCKED_EXTENSIONS = ['.sql', '.md', '.zip', '.7z', '.url', '.bak', '.log', '.env'];

const BLOCKED_PREFIXES = [
  '/browser_evidence/',
  '/src/',
  '/galaxy-reboot/',
  '/galaxy-reboot-full/'
];

export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);
  const path = url.pathname;
  const lower = path.toLowerCase();

  if (
    BLOCKED_EXACT_PATHS.has(lower) ||
    lower.endsWith('.metadata.json') ||
    BLOCKED_EXTENSIONS.some((ext) => lower.endsWith(ext)) ||
    BLOCKED_PREFIXES.some((prefix) => lower === prefix.slice(0, -1) || lower.startsWith(prefix))
  ) {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Cache-Control': 'no-store' }
    });
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return next();
  }

  for (const portal of ['/seller', '/marketing', '/creator', '/admin']) {
    if (lower === portal || lower === `${portal}/`) {
      const canonical = `${portal}/`;
      if (path !== canonical) {
        return Response.redirect(`${url.origin}${canonical}${url.search}`, 301);
      }
    } else if (lower.startsWith(`${portal}/`) && path !== lower) {
      return Response.redirect(`${url.origin}${lower}${url.search}`, 301);
    }
  }

  return next();
}
