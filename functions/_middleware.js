// functions/_middleware.js
// Normalize portal routes (/seller, /marketing, /admin) case-insensitively to lowercase with trailing slash.

export async function onRequest(context) {
  const { request, next } = context;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return next();
  }

  const url = new URL(request.url);
  const path = url.pathname;
  const lower = path.toLowerCase();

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
