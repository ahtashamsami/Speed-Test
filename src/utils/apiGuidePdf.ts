import { jsPDF } from 'jspdf';

export interface ApiGuidePdfLogo {
  dataUrl: string;
  watermarkDataUrl?: string | null;
  aspectRatio: number;
}

const BRAND_LOGO_PATH = '/assets/aistudio/test_logo_light.png';
const API_BASE_URL = 'https://testline.net/api/v1';

async function loadTrimmedLogoInBrowser(src: string): Promise<ApiGuidePdfLogo | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Logo load failed'));
      image.src = src;
    });

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return null;

    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = w;
    srcCanvas.height = h;
    const srcCtx = srcCanvas.getContext('2d');
    if (!srcCtx) return null;
    srcCtx.drawImage(img, 0, 0);

    const pixels = srcCtx.getImageData(0, 0, w, h).data;
    let minX = w;
    let minY = h;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const alpha = pixels[(y * w + x) * 4 + 3];
        if (alpha > 12) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }

    const cropX = maxX > minX ? Math.max(0, minX - 2) : 0;
    const cropY = maxY > minY ? Math.max(0, minY - 2) : 0;
    const cropW = maxX > minX ? Math.min(w - cropX, maxX - minX + 4) : w;
    const cropH = maxY > minY ? Math.min(h - cropY, maxY - minY + 4) : h;

    const trimmed = document.createElement('canvas');
    trimmed.width = cropW;
    trimmed.height = cropH;
    const tCtx = trimmed.getContext('2d');
    if (!tCtx) return null;
    tCtx.drawImage(srcCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

    const wmCanvas = document.createElement('canvas');
    wmCanvas.width = cropW;
    wmCanvas.height = cropH;
    const wmCtx = wmCanvas.getContext('2d');
    let watermarkDataUrl: string | null = null;
    if (wmCtx) {
      wmCtx.globalAlpha = 0.07;
      wmCtx.drawImage(trimmed, 0, 0);
      watermarkDataUrl = wmCanvas.toDataURL('image/png');
    }

    return {
      dataUrl: trimmed.toDataURL('image/png'),
      watermarkDataUrl,
      aspectRatio: cropW / cropH,
    };
  } catch {
    return null;
  }
}

export function buildApiGuidePdfDocument(logo?: ApiGuidePdfLogo | null): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  let cursorY = 16;

  const drawWatermark = () => {
    if (!logo?.watermarkDataUrl) return;
    const wmWidth = 112;
    const wmHeight = wmWidth / logo.aspectRatio;
    const wmX = (pageWidth - wmWidth) / 2;
    const wmY = (pageHeight - wmHeight) / 2;
    doc.addImage(logo.watermarkDataUrl, 'PNG', wmX, wmY, wmWidth, wmHeight);
  };

  drawWatermark();

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > pageHeight - 19) {
      doc.addPage();
      drawWatermark();
      cursorY = 18;
    }
  };

  const addSectionHeading = (num: string, title: string) => {
    ensureSpace(14);
    cursorY += 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(`${num}. ${title}`, marginX, cursorY);
    cursorY += 2;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
    cursorY += 5;
  };

  const addParagraph = (text: string, fontSize = 9.5, color: [number, number, number] = [51, 65, 85]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, contentWidth);
    ensureSpace(lines.length * 4.5 + 3);
    doc.text(lines, marginX, cursorY);
    cursorY += lines.length * 4.4 + 2.5;
  };

  const addBullet = (label: string, detail: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const fullText = `- ${label}: ${detail}`;
    const lines = doc.splitTextToSize(fullText, contentWidth - 4);
    ensureSpace(lines.length * 4.2 + 2);
    doc.setTextColor(30, 41, 59);
    doc.text(lines, marginX + 2, cursorY);
    cursorY += lines.length * 4.2 + 1.5;
  };

  const addCodeBlock = (title: string, code: string) => {
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.8);
    const rawLines = code.split('\n');
    const wrappedLines: string[] = [];
    for (const line of rawLines) {
      if (line.length === 0) {
        wrappedLines.push('');
      } else {
        const split = doc.splitTextToSize(line, contentWidth - 8);
        wrappedLines.push(...split);
      }
    }

    const lineHeight = 3.7;
    const boxHeight = wrappedLines.length * lineHeight + 7;

    ensureSpace(Math.min(boxHeight + 9, 95));

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(2, 132, 199);
    doc.text(title, marginX, cursorY);
    cursorY += 3;

    // If block fits on current page, draw clean bordered box
    if (cursorY + boxHeight <= pageHeight - 19) {
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.roundedRect(marginX, cursorY, contentWidth, boxHeight, 1.5, 1.5, 'FD');

      doc.setFont('courier', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(15, 23, 42);
      let lineY = cursorY + 4.8;
      for (const l of wrappedLines) {
        doc.text(l, marginX + 4, lineY);
        lineY += lineHeight;
      }
      cursorY += boxHeight + 4;
    } else {
      // Multi-page safe code block rendering
      doc.setFont('courier', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(15, 23, 42);
      for (const l of wrappedLines) {
        ensureSpace(lineHeight + 2);
        doc.text(l, marginX + 3, cursorY);
        cursorY += lineHeight;
      }
      cursorY += 3;
    }
  };

  // Top Header Bar with TestLine Logo
  let headerBottomY = cursorY;
  let headerTextWidth = contentWidth;
  if (logo) {
    const logoH = 15;
    const logoW = Math.min(logoH * logo.aspectRatio, 40);
    const logoX = pageWidth - marginX - logoW;
    const logoY = cursorY - 2;
    doc.addImage(logo.dataUrl, 'PNG', logoX, logoY, logoW, logoH);
    headerBottomY = logoY + logoH + 3;
    headerTextWidth = contentWidth - logoW - 8;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(2, 132, 199);
  doc.text('TESTLINE BY ECORZO LLC  |  DEVELOPER HANDOFF GUIDE', marginX, cursorY + 1);
  cursorY += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize('TestLine Site Data API Reference for Claude', headerTextWidth);
  doc.text(titleLines, marginX, cursorY);
  cursorY += titleLines.length * 6.8 + 1;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Base URL: ${API_BASE_URL}   |   OpenAPI 3.1: ${API_BASE_URL}/openapi.json`, marginX, cursorY);
  cursorY += 4.5;

  cursorY = Math.max(cursorY, headerBottomY);
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.35);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 7;

  // Section 1: Overview & Quick Start
  addSectionHeading('1', 'Overview & Authentication');
  addParagraph(
    'This single-file reference contains everything an external AI assistant (such as Claude) or HTTP client needs to read and write live site data on testline.net, including blog articles, editable site settings, and live cybersecurity news feeds.'
  );
  addBullet('Base URL', API_BASE_URL);
  addBullet('OpenAPI Schema', `GET ${API_BASE_URL}/openapi.json (requires Read or Write key)`);
  addBullet('Auth Header (Option A)', 'Authorization: Bearer <YOUR_API_KEY>');
  addBullet('Auth Header (Option B)', 'X-API-Key: <YOUR_API_KEY>');
  addBullet('Read-Only Key Env Var', 'TESTLINE_API_READ_KEY (prefix: tl_read_..., allows GET only, 60 req/min)');
  addBullet('Read + Write Key Env Var', 'TESTLINE_API_WRITE_KEY (prefix: tl_write_..., allows GET/POST/PUT/PATCH/DELETE, 20 writes/min)');
  addBullet('Zero-Downtime Key Rotation', 'Set comma-separated keys in TESTLINE_API_READ_KEYS or TESTLINE_API_WRITE_KEYS; run "npm run generate-api-keys" anytime to generate fresh keys.');
  addParagraph(
    'Security Note: Actual secret key values are intentionally omitted from this downloadable PDF so public visitors cannot steal credentials. Provide your server-configured READ or WRITE key directly to Claude alongside this PDF.',
    8.5,
    [71, 85, 105]
  );

  // Section 2: Ready-to-Paste Claude Handoff Prompt
  addSectionHeading('2', 'One-Time Claude Handoff Instructions');
  addParagraph(
    'Attach this PDF to your Claude conversation (or paste the prompt below) and supply either your READ key (read-only tasks) or your WRITE key (publishing blogs and updating site settings):'
  );
  addCodeBlock(
    'Claude Prompt (Read + Write Access)',
    `You are connected to the TestLine Site Data API at ${API_BASE_URL}.
Use this header on every HTTP request:
  Authorization: Bearer <PASTE_YOUR_TESTLINE_API_WRITE_KEY_HERE>

Workflow:
1. Call GET ${API_BASE_URL}/openapi.json or GET ${API_BASE_URL}/site to inspect current counts and settings.
2. Read existing posts via GET ${API_BASE_URL}/blogs before publishing so slugs do not collide.
3. Publish new custom articles via POST ${API_BASE_URL}/blogs (immediately live on testline.net/blog & sitemap.xml).
4. Edit or remove custom articles via PUT/DELETE ${API_BASE_URL}/blogs/:slug (built-in & daily posts are read-only).
5. Read or update site notices & banner metadata via GET/PATCH ${API_BASE_URL}/site-settings.`
  );

  // Section 3: Complete Endpoint Reference Table
  addSectionHeading('3', 'Complete Endpoint Reference');
  const endpoints: Array<[string, string, string, string, string]> = [
    ['GET', '/openapi.json', 'Read/Write', '60/m', 'Machine-readable OpenAPI 3.1 schema'],
    ['GET', '/site', 'Read/Write', '60/m', 'Site overview, blog counts, categories, settings'],
    ['GET', '/blogs', 'Read/Write', '60/m', 'List articles (?source=all|custom|daily|builtin, ?category, ?limit, ?offset)'],
    ['GET', '/blogs/:slug', 'Read/Write', '60/m', 'Fetch one article by slug with _source & _writable flags'],
    ['POST', '/blogs', 'Write only', '20/m', 'Create & publish a custom blog article (201 Created)'],
    ['PUT', '/blogs/:slug', 'Write only', '20/m', 'Update an existing custom article (403 on built-in/daily)'],
    ['DELETE', '/blogs/:slug', 'Write only', '20/m', 'Delete a custom article by slug (403 on built-in/daily)'],
    ['GET', '/site-settings', 'Read/Write', '60/m', 'Read editable site settings'],
    ['PATCH', '/site-settings', 'Write only', '20/m', 'Update siteNotice, banner, meta description, editorialNotes'],
    ['GET', '/news', 'Read/Write', '60/m', 'Read live aggregated security & tech RSS news (?limit=1..50)'],
  ];

  ensureSpace(14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('METHOD', marginX, cursorY);
  doc.text('PATH (under /api/v1)', marginX + 18, cursorY);
  doc.text('SCOPE', marginX + 55, cursorY);
  doc.text('LIMIT', marginX + 76, cursorY);
  doc.text('DESCRIPTION', marginX + 90, cursorY);
  cursorY += 2;
  doc.setDrawColor(203, 213, 225);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  cursorY += 4.2;

  for (const [method, pathStr, scope, limit, desc] of endpoints) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const descLines = doc.splitTextToSize(desc, pageWidth - marginX - (marginX + 90));
    const rowHeight = Math.max(5.2, descLines.length * 3.8 + 1.5);
    ensureSpace(rowHeight + 1);

    doc.setFont('courier', 'bold');
    doc.setTextColor(2, 132, 199);
    doc.text(method, marginX, cursorY);

    doc.setFont('courier', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(pathStr, marginX + 18, cursorY);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(scope, marginX + 55, cursorY);
    doc.text(limit, marginX + 76, cursorY);
    doc.text(descLines, marginX + 90, cursorY);

    cursorY += rowHeight;
    doc.setDrawColor(241, 245, 249);
    doc.line(marginX, cursorY - 1.5, pageWidth - marginX, cursorY - 1.5);
  }
  cursorY += 2;

  // Section 4: Request Schemas & Strict Validation Rules
  addSectionHeading('4', 'JSON Schemas & Validation Rules');
  addParagraph('All write bodies must be valid JSON under 256 KB with Content-Type: application/json.');
  addBullet(
    'Blog Categories (exact values)',
    '"Hot News", "Internet Speed", "IP Addresses", "IP Scams", "IP Location", "VPN IP Status"'
  );
  addBullet(
    'POST /blogs & PUT /blogs/:slug Rules',
    'slug: 3-120 chars matching ^[a-z0-9]+(?:-[a-z0-9]+)*$; title: 5-180 chars; summary: 10-600 chars; sections: 1-25 items (each heading 2-160 chars, paragraphs 1-15 strings <= 2500 chars); keyTakeaways: 0-10 strings <= 300 chars; publishedDateIso: YYYY-MM-DD; sourceUrl: http:// or https:// only (max 200 custom posts).'
  );
  addBullet(
    'PATCH /site-settings Allowed Fields',
    'siteNotice (string|null <=300), featuredBannerTitle (string|null <=140), featuredBannerUrl (http/https URL or relative /path <=300), defaultMetaDescription (string|null <=320), editorialNotes (string|null <=2000). Unknown keys return 400 Bad Request.'
  );
  addBullet(
    'HTTP Status Codes',
    '200 OK, 201 Created, 400 Validation Error, 401 Missing/Invalid Key, 403 Read Key on Write or Immutable Built-In Post, 404 Not Found, 409 Duplicate Slug or Post Limit, 413 Payload >256KB, 429 Rate Limit Exceeded, 503 Server Keys Not Configured.'
  );

  // Section 5: Complete Request Examples
  addSectionHeading('5', 'cURL Examples (Read & Write)');
  addCodeBlock(
    '1) Read Site Overview & List Blogs (READ or WRITE Key)',
    `curl -sS "${API_BASE_URL}/site" \\
  -H "Authorization: Bearer $TESTLINE_API_READ_KEY"

curl -sS "${API_BASE_URL}/blogs?source=all&limit=10&offset=0" \\
  -H "X-API-Key: $TESTLINE_API_READ_KEY"`
  );

  addCodeBlock(
    '2) Publish a New Blog Article (WRITE Key Required)',
    `curl -sS -X POST "${API_BASE_URL}/blogs" \\
  -H "Authorization: Bearer $TESTLINE_API_WRITE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "slug": "wifi-7-latency-benchmark-guide",
    "title": "Wi-Fi 7 Latency Benchmarks for Home Fiber",
    "category": "Internet Speed",
    "summary": "How Multi-Link Operation reduces wireless jitter on gigabit fiber.",
    "author": "TestLine Editorial",
    "publishedDateIso": "2026-11-27",
    "keyTakeaways": [
      "Wi-Fi 7 MLO bonds 5 GHz and 6 GHz channels to cut packet jitter.",
      "Wired Ethernet remains the baseline for bufferbloat verification."
    ],
    "sections": [
      {
        "heading": "Why Jitter Matters More Than Peak Mbps",
        "paragraphs": [
          "Consistent round-trip latency determines video call clarity and gaming responsiveness."
        ]
      }
    ]
  }'`
  );

  addCodeBlock(
    '3) Update or Delete a Custom Article & Patch Site Settings (WRITE Key Required)',
    `curl -sS -X PUT "${API_BASE_URL}/blogs/wifi-7-latency-benchmark-guide" \\
  -H "Authorization: Bearer $TESTLINE_API_WRITE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "title": "Wi-Fi 7 Latency Benchmarks (Updated)",
    "category": "Internet Speed",
    "summary": "Updated benchmarks comparing 6 GHz MLO against Cat6a Ethernet.",
    "sections": [
      {
        "heading": "Updated Test Results",
        "paragraphs": ["Average unloaded ping dropped from 14 ms to 7 ms on 6 GHz."]
      }
    ]
  }'

curl -sS -X DELETE "${API_BASE_URL}/blogs/wifi-7-latency-benchmark-guide" \\
  -H "Authorization: Bearer $TESTLINE_API_WRITE_KEY"

curl -sS -X PATCH "${API_BASE_URL}/site-settings" \\
  -H "Authorization: Bearer $TESTLINE_API_WRITE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "siteNotice": "New Wi-Fi 7 benchmark guide published.",
    "featuredBannerTitle": "Read our 2026 Fiber & Latency Report",
    "featuredBannerUrl": "/blog/wifi-7-latency-benchmark-guide"
  }'`
  );

  // Section 6: JavaScript & Python Quick Snippets
  addSectionHeading('6', 'JavaScript (fetch) & Python (requests)');
  addCodeBlock(
    'JavaScript / Node.js (Read + Publish)',
    `const headers = {
  Authorization: \`Bearer \${process.env.TESTLINE_API_WRITE_KEY}\`,
  'Content-Type': 'application/json',
};
const site = await fetch('${API_BASE_URL}/site', { headers }).then((r) => r.json());
const created = await fetch('${API_BASE_URL}/blogs', {
  method: 'POST',
  headers,
  body: JSON.stringify({
    slug: 'ipv6-dual-stack-checklist',
    title: 'IPv6 Dual-Stack Checklist for Modern Routers',
    category: 'IP Addresses',
    summary: 'Verify dual-stack IPv4 and IPv6 routing and DNS-over-HTTPS latency.',
    sections: [{ heading: 'Checklist', paragraphs: ['Confirm both A and AAAA resolution.'] }],
  }),
}).then((r) => r.json());
console.log(site.counts, created.url);`
  );

  addCodeBlock(
    'Python (requests)',
    `import os, requests

headers = {"Authorization": f"Bearer {os.environ['TESTLINE_API_WRITE_KEY']}"}
site = requests.get("${API_BASE_URL}/site", headers=headers, timeout=15).json()
res = requests.patch(
    "${API_BASE_URL}/site-settings",
    headers=headers,
    json={"editorialNotes": "Audit IPv6 and VPN guides weekly."},
    timeout=15,
)
print(site["counts"], res.status_code)`
  );

  // Section 7: Server Configuration & Key Rotation
  addSectionHeading('7', 'Server Setup & Storage Configuration');
  addBullet('Activate Keys', 'Add TESTLINE_API_READ_KEY and TESTLINE_API_WRITE_KEY to AI Studio Settings -> Secrets or your production server .env file, then restart the server.');
  addBullet('Persistent Storage', 'Set TESTLINE_DATA_DIR to a persistent directory path on your server so custom-blogs.json and site-settings.json survive container restarts.');
  addBullet('Generate / Rotate Keys', 'Run "npm run generate-api-keys" to output fresh cryptographically random keys. Keep old + new keys temporarily in TESTLINE_API_WRITE_KEYS="old,new" for zero-downtime rollover.');

  // Page Footers
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `TestLine (testline.net)  |  ECORZO LLC  |  Site Data API v1 Reference  |  Page ${p} of ${pageCount}`,
      marginX,
      pageHeight - 10
    );
  }

  return doc;
}

export async function exportApiGuidePdf(): Promise<void> {
  const logo = await loadTrimmedLogoInBrowser(BRAND_LOGO_PATH);
  const doc = buildApiGuidePdfDocument(logo);
  doc.save('testline-api-guide-for-claude.pdf');
}
