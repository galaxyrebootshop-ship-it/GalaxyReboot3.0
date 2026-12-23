// functions/sitemap.xml.js
// Dynamic XML sitemap listing the storefront and all approved product detail pages on www.galaxyreboot.com.

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function onRequestGet({ env }) {
  const baseUrl = 'https://www.galaxyreboot.com';
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    {
      loc: `${baseUrl}/`,
      lastmod: today,
      changefreq: 'daily',
      priority: '1.0'
    }
  ];

  try {
    const { results } = await env.DB.prepare(
      'SELECT id, created_at FROM products WHERE approved = 1 ORDER BY featured DESC, id DESC LIMIT 500'
    ).all();
    for (const p of results || []) {
      const lastmod = /^\d{4}-\d{2}-\d{2}/.test(String(p.created_at || ''))
        ? String(p.created_at).slice(0, 10)
        : today;
      urls.push({
        loc: `${baseUrl}/product.html?id=${p.id}`,
        lastmod,
        changefreq: 'weekly',
        priority: '0.8'
      });
    }
  } catch {}

  const xmlBody = urls
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <changefreq>${escapeXml(u.changefreq)}</changefreq>
    <priority>${escapeXml(u.priority)}</priority>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlBody}\n</urlset>\n`;
  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=UTF-8',
      'Cache-Control': 'public, max-age=3600'
    }
  });
}
