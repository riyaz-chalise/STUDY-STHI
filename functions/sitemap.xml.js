function getBaseUrl(request, env) {
  const configured = String(env?.APP_URL || '').trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\/[a-zA-Z0-9.:-]+$/i.test(configured)) {
    return configured;
  }
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export async function onRequestGet({ request, env }) {
  const baseUrl = getBaseUrl(request, env);
  const lastMod = new Date().toISOString().slice(0, 10);
  const urls = [
    { path: '/', priority: '1.0', freq: 'weekly' },
    { path: '/community', priority: '0.8', freq: 'daily' },
    { path: '/events', priority: '0.8', freq: 'weekly' },
    { path: '/verify', priority: '0.7', freq: 'monthly' },
    { path: '/pricing', priority: '0.9', freq: 'weekly' },
    { path: '/brand', priority: '0.7', freq: 'monthly' },
    { path: '/about', priority: '0.8', freq: 'monthly' },
    { path: '/faq', priority: '0.9', freq: 'monthly' },
    { path: '/contact', priority: '0.7', freq: 'monthly' },
    { path: '/privacy', priority: '0.5', freq: 'yearly' },
    { path: '/terms', priority: '0.5', freq: 'yearly' },
  ];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (u) =>
        `  <url>\n    <loc>${baseUrl}${u.path}</loc>\n    <lastmod>${lastMod}</lastmod>\n    <changefreq>${u.freq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
    ),
    '</urlset>',
  ].join('\n');

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
