// functions/_middleware.js
// Normalize portal routes and inject dynamic SEO / OpenGraph / Product JSON-LD on product.html?id=...

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function onRequest(context) {
  const { request, env, next } = context;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return next();
  }

  const url = new URL(request.url);
  const path = url.pathname;
  const lower = path.toLowerCase();

  for (const portal of ['/seller', '/technician', '/marketing', '/creator', '/admin']) {
    if (lower === portal || lower === `${portal}/`) {
      const canonical = `${portal}/`;
      if (path !== canonical) {
        return Response.redirect(`${url.origin}${canonical}${url.search}`, 301);
      }
    } else if (lower.startsWith(`${portal}/`) && path !== lower) {
      return Response.redirect(`${url.origin}${lower}${url.search}`, 301);
    }
  }

  const response = await next();

  // Dynamic edge SEO injection for /product.html?id=...
  if (lower === '/product.html' && env?.DB && response.ok) {
    const productId = Number(url.searchParams.get('id') || 0);
    if (productId > 0) {
      try {
        const prod = await env.DB.prepare(
          `SELECT p.id, p.name, p.category, p.brand, p.price, p.stock, p.description,
                  CASE
                    WHEN p.image_url LIKE 'data:image/%' AND EXISTS(SELECT 1 FROM product_media m WHERE m.product_id = p.id AND m.media_type = 'image')
                    THEN '/api/media?id=' || (SELECT m.id FROM product_media m WHERE m.product_id = p.id AND m.media_type = 'image' ORDER BY m.sort_order ASC, m.id ASC LIMIT 1)
                    ELSE p.image_url
                  END AS image_url
           FROM products p
           WHERE p.id = ? AND p.approved = 1`
        )
          .bind(productId)
          .first();

        if (prod && typeof HTMLRewriter !== 'undefined') {
          const baseOrigin = 'https://www.galaxyreboot.com';
          const canonicalUrl = `${baseOrigin}/product.html?id=${prod.id}`;
          const pageTitle = `${prod.name} — ₹${Number(prod.price || 0).toLocaleString('en-IN')} | Galaxy Reboot`;
          const descText = String(prod.description || `${prod.name} in ${prod.category} at Galaxy Reboot`).slice(0, 160);
          let ogImage = `${baseOrigin}/assets/logo.png`;
          if (prod.image_url && !String(prod.image_url).startsWith('data:')) {
            ogImage = String(prod.image_url).startsWith('http')
              ? prod.image_url
              : `${baseOrigin}${String(prod.image_url).startsWith('/') ? '' : '/'}${prod.image_url}`;
          }

          const ldJson = JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: prod.name,
            description: descText,
            image: ogImage,
            brand: prod.brand ? { '@type': 'Brand', name: prod.brand } : undefined,
            offers: {
              '@type': 'Offer',
              url: canonicalUrl,
              priceCurrency: 'INR',
              price: Number(prod.price || 0),
              availability: Number(prod.stock || 0) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
            }
          }).replace(/</g, '\\u003c');

          return new HTMLRewriter()
            .on('title', {
              element(el) {
                el.setInnerContent(pageTitle);
              }
            })
            .on('meta[name="description"]', {
              element(el) {
                el.setAttribute('content', descText);
              }
            })
            .on('head', {
              element(el) {
                el.append(
                  `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />` +
                    `<meta property="og:type" content="product" />` +
                    `<meta property="og:title" content="${escapeAttr(pageTitle)}" />` +
                    `<meta property="og:description" content="${escapeAttr(descText)}" />` +
                    `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />` +
                    `<meta property="og:image" content="${escapeAttr(ogImage)}" />` +
                    `<script type="application/ld+json">${ldJson}</script>`,
                  { html: true }
                );
              }
            })
            .transform(response);
        }
      } catch {}
    }
  }

  return response;
}
