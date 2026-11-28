const STATIC_KNOWN_PATHS = new Set([
  '/',
  '/news',
  '/blog',
  '/chrome-extension',
  '/about',
  '/privacy-policy',
  '/contact',
  '/disclaimer',
  '/terms',
  '/cookies-policy',
  '/cookies-notice',
  '/gdpr',
  '/404',
  '/404.html',
]);

const KNOWN_BLOG_SLUGS = new Set([
  'why-real-world-download-speed-differs-from-advertised-plan',
  'ping-vs-jitter-what-ruins-video-calls-and-gaming',
  'ipv4-vs-ipv6-why-dual-stack-networks-matter',
  'public-ip-vs-private-ip-and-reverse-dns-ptr',
  'spot-fake-your-ip-has-been-compromised-scams',
  'ip-spoofing-header-fraud-and-residential-proxy-scams',
  'how-ip-geolocation-works-and-why-city-is-wrong',
  'timezone-mismatch-and-isp-routing-explained',
  'how-websites-detect-vpn-proxy-and-datacenter-ips',
  'vpn-dns-leaks-ipv6-leaks-and-split-tunneling-check',
]);

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const rawHost = url.hostname.toLowerCase();

  // Canonical host + protocol: always https://testline.net (fixes http:// URLs showing up in Search Console)
  if (rawHost === 'www.testline.net' || (rawHost === 'testline.net' && url.protocol === 'http:')) {
    const redirectUrl = new URL(context.request.url);
    redirectUrl.hostname = 'testline.net';
    redirectUrl.protocol = 'https:';
    redirectUrl.port = '';
    return Response.redirect(redirectUrl.toString(), 301);
  }

  if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
    const redirectUrl = new URL(context.request.url);
    redirectUrl.pathname = url.pathname.replace(/\/+$/, '') || '/';
    return Response.redirect(redirectUrl.toString(), 301);
  }

  const normalizedPath = url.pathname.toLowerCase().replace(/\/+$/, '') || '/';

  if (normalizedPath === '/404' || normalizedPath === '/404.html') {
    return renderNotFoundResponse(context, url);
  }

  if (normalizedPath === '/privacy' || normalizedPath === '/privacy.html') {
    const redirectUrl = new URL(context.request.url);
    redirectUrl.pathname = '/privacy-policy';
    return Response.redirect(redirectUrl.toString(), 301);
  }

  const routePathForCheck =
    normalizedPath === '/index.html'
      ? '/'
      : normalizedPath.endsWith('.html')
      ? normalizedPath.slice(0, -'.html'.length) || '/'
      : normalizedPath;

  const isAssetOrSystemPath =
    normalizedPath.startsWith('/assets/') ||
    normalizedPath.startsWith('/chrome-extension/') ||
    normalizedPath.startsWith('/downloads/') ||
    normalizedPath.startsWith('/.well-known/') ||
    normalizedPath.startsWith('/cdn-cgi/') ||
    (/\.[a-z0-9]+$/i.test(normalizedPath) && !normalizedPath.endsWith('.html'));

  if (isAssetOrSystemPath) {
    let response = await context.next();
    // Extension popup previews and downloads are not search landing pages: keep them out of the index
    if (normalizedPath.startsWith('/chrome-extension/') || normalizedPath.startsWith('/downloads/')) {
      response = new Response(response.body, response);
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    }
    // Guard against SPA fallback returning index.html for unknown static asset files
    if (
      /\.(?:json|webmanifest|xml|txt|zip|png|jpe?g|svg|webp|ico|js|css|woff2?)$/i.test(normalizedPath) &&
      response.headers.get('content-type')?.includes('text/html')
    ) {
      return renderNotFoundResponse(context, url);
    }
    return response;
  }

  const isKnownStaticRoute = STATIC_KNOWN_PATHS.has(routePathForCheck);
  let isKnownBlogArticle = false;
  if (routePathForCheck.startsWith('/blog/')) {
    const slug = decodeURIComponent(routePathForCheck.slice('/blog/'.length));
    isKnownBlogArticle =
      KNOWN_BLOG_SLUGS.has(slug) || (slug.startsWith('daily-hot-news-') && !slug.includes('/'));
  }

  if (!isKnownStaticRoute && !isKnownBlogArticle) {
    return renderNotFoundResponse(context, url);
  }

  return context.next();
}

async function renderNotFoundResponse(context, url) {
  const notFoundUrl = new URL('/404.html', url.origin);
  const assetRes = await context.env.ASSETS.fetch(new Request(notFoundUrl.toString()));
  const headers = new Headers(assetRes.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('Cache-Control', 'no-store');
  return new Response(assetRes.body, {
    status: 404,
    headers,
  });
}
