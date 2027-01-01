import {
  PUBLIC_SEO_ROUTES,
  RouteSeoMeta,
  SEO_ORIGIN,
  SHARED_FAQ_ITEMS,
  isPrivateOrAuthPath,
} from '../../shared/seoRoutes';

export type { RouteSeoMeta };

function upsertMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function removeCanonical() {
  const el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (el) el.remove();
}

function upsertRouteJsonLd(meta: RouteSeoMeta) {
  const scriptId = 'gyanzy-route-jsonld';
  let el = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement('script');
    el.id = scriptId;
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }

  const pageUrl = `${SEO_ORIGIN}${meta.canonicalPath}`;
  const breadcrumbItems =
    meta.canonicalPath === '/'
      ? [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${SEO_ORIGIN}/`,
          },
        ]
      : [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${SEO_ORIGIN}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: meta.breadcrumbName,
            item: pageUrl,
          },
        ];

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: meta.title,
      description: meta.description,
      isPartOf: { '@id': `${SEO_ORIGIN}/#website` },
      about: { '@id': `${SEO_ORIGIN}/#organization` },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${pageUrl}#breadcrumb`,
      itemListElement: breadcrumbItems,
    },
  ];

  if (meta.includeFaqSchema) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      mainEntity: SHARED_FAQ_ITEMS.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    });
  }

  el.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  });
}

function clearRouteJsonLd() {
  const el = document.getElementById('gyanzy-route-jsonld');
  if (el) el.remove();
}

export function applyRouteSeo(pathname: string) {
  if (typeof document === 'undefined') return;

  const cleanPath = (pathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const normalized = cleanPath.toLowerCase();
  const meta = PUBLIC_SEO_ROUTES[normalized];

  if (meta) {
    document.title = meta.title;
    upsertMeta('meta[name="description"]', 'name', 'description', meta.description);
    upsertMeta('meta[property="og:type"]', 'property', 'og:type', meta.ogType || 'website');
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', `${SEO_ORIGIN}${meta.canonicalPath}`);
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
    upsertMeta(
      'meta[name="robots"]',
      'name',
      'robots',
      'index, follow, max-image-preview:large, max-snippet:-1',
    );
    upsertCanonical(`${SEO_ORIGIN}${meta.canonicalPath}`);
    upsertRouteJsonLd(meta);
    return;
  }

  if (isPrivateOrAuthPath(normalized)) {
    const segment = normalized.split('/').filter(Boolean).pop() || 'workspace';
    const pretty = segment
      .split('-')
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ');
    document.title = `${pretty} · Gyanzy`;
    upsertMeta('meta[name="robots"]', 'name', 'robots', 'noindex, nofollow');
    removeCanonical();
    clearRouteJsonLd();
    return;
  }

  document.title = 'Page Not Found · Gyanzy';
  upsertMeta('meta[name="robots"]', 'name', 'robots', 'noindex, nofollow');
  removeCanonical();
  clearRouteJsonLd();
}
