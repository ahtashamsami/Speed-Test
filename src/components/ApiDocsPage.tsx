import {
  ArrowLeft,
  Check,
  Copy,
  FileDown,
  KeyRound,
  Lock,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { memo, useMemo, useState } from 'react';

interface ApiDocsPageProps {
  onBackHome: () => void;
}

type CodeLang = 'curl' | 'javascript' | 'python';
type OperationId = 'site' | 'list-blogs' | 'create-blog' | 'update-blog' | 'site-settings';
type ClaudeScopeMode = 'read' | 'write';

interface EndpointRow {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  scope: 'Read or Write' | 'Write only';
  rateLimit: string;
  summary: string;
}

const API_BASE_URL = 'https://testline.net/api/v1';

const ENDPOINT_ROWS: EndpointRow[] = [
  {
    method: 'GET',
    path: '/api/v1/openapi.json',
    scope: 'Read or Write',
    rateLimit: '60 / min',
    summary: 'Machine-readable OpenAPI 3.1 schema for Claude and HTTP clients.',
  },
  {
    method: 'GET',
    path: '/api/v1/site',
    scope: 'Read or Write',
    rateLimit: '60 / min',
    summary: 'Site overview, blog counts, active categories, and current site settings.',
  },
  {
    method: 'GET',
    path: '/api/v1/blogs',
    scope: 'Read or Write',
    rateLimit: '60 / min',
    summary: 'List custom, daily, and built-in articles with source, category, limit, and offset filters.',
  },
  {
    method: 'GET',
    path: '/api/v1/blogs/:slug',
    scope: 'Read or Write',
    rateLimit: '60 / min',
    summary: 'Fetch full structured content for a single article by slug.',
  },
  {
    method: 'POST',
    path: '/api/v1/blogs',
    scope: 'Write only',
    rateLimit: '20 / min',
    summary: 'Publish a new custom article live to /blog and /sitemap.xml.',
  },
  {
    method: 'PUT',
    path: '/api/v1/blogs/:slug',
    scope: 'Write only',
    rateLimit: '20 / min',
    summary: 'Replace an existing custom article (built-in and daily posts remain read-only).',
  },
  {
    method: 'DELETE',
    path: '/api/v1/blogs/:slug',
    scope: 'Write only',
    rateLimit: '20 / min',
    summary: 'Remove a custom article by slug.',
  },
  {
    method: 'GET',
    path: '/api/v1/site-settings',
    scope: 'Read or Write',
    rateLimit: '60 / min',
    summary: 'Read editable site notices, banner metadata, and editorial notes.',
  },
  {
    method: 'PATCH',
    path: '/api/v1/site-settings',
    scope: 'Write only',
    rateLimit: '20 / min',
    summary: 'Update siteNotice, featuredBannerTitle, featuredBannerUrl, defaultMetaDescription, or editorialNotes.',
  },
  {
    method: 'GET',
    path: '/api/v1/news',
    scope: 'Read or Write',
    rateLimit: '60 / min',
    summary: 'Read the live aggregated cybersecurity and networking RSS feed.',
  },
];

const OPERATIONS: Array<{
  id: OperationId;
  label: string;
  scope: 'READ' | 'WRITE';
  method: string;
  endpoint: string;
  description: string;
}> = [
  {
    id: 'site',
    label: 'Inspect Site',
    scope: 'READ',
    method: 'GET',
    endpoint: '/api/v1/site',
    description: 'Verify your key scope, read blog totals, and inspect active site settings.',
  },
  {
    id: 'list-blogs',
    label: 'Read Blogs',
    scope: 'READ',
    method: 'GET',
    endpoint: '/api/v1/blogs?limit=10',
    description: 'Retrieve published articles with optional source and category filters.',
  },
  {
    id: 'create-blog',
    label: 'Publish Blog',
    scope: 'WRITE',
    method: 'POST',
    endpoint: '/api/v1/blogs',
    description: 'Create and immediately publish a structured article to testline.net/blog.',
  },
  {
    id: 'update-blog',
    label: 'Update / Delete',
    scope: 'WRITE',
    method: 'PUT / DELETE',
    endpoint: '/api/v1/blogs/:slug',
    description: 'Edit or remove any custom article previously created via the API.',
  },
  {
    id: 'site-settings',
    label: 'Site Settings',
    scope: 'WRITE',
    method: 'PATCH',
    endpoint: '/api/v1/site-settings',
    description: 'Update site notices, featured banners, or default editorial notes.',
  },
];

function getCodeSnippet(operation: OperationId, lang: CodeLang): string {
  switch (operation) {
    case 'site':
      if (lang === 'curl') {
        return `curl -sS "${API_BASE_URL}/site" \\
  -H "Authorization: Bearer $TESTLINE_API_READ_KEY"`;
      }
      if (lang === 'javascript') {
        return `const response = await fetch('${API_BASE_URL}/site', {
  headers: {
    Authorization: \`Bearer \${process.env.TESTLINE_API_READ_KEY}\`,
  },
});

const data = await response.json();
console.log(data.counts, data.siteSettings);`;
      }
      return `import os, requests

res = requests.get(
    "${API_BASE_URL}/site",
    headers={"Authorization": f"Bearer {os.environ['TESTLINE_API_READ_KEY']}"},
    timeout=15,
)
res.raise_for_status()
print(res.json())`;

    case 'list-blogs':
      if (lang === 'curl') {
        return `curl -sS "${API_BASE_URL}/blogs?source=all&limit=10&offset=0" \\
  -H "X-API-Key: $TESTLINE_API_READ_KEY"`;
      }
      if (lang === 'javascript') {
        return `const params = new URLSearchParams({
  source: 'all',
  category: 'Internet Speed',
  limit: '10',
});

const response = await fetch(\`${API_BASE_URL}/blogs?\${params}\`, {
  headers: { 'X-API-Key': process.env.TESTLINE_API_READ_KEY },
});

const { total, items } = await response.json();
console.log(\`Loaded \${items.length} of \${total} articles\`);`;
      }
      return `import os, requests

res = requests.get(
    "${API_BASE_URL}/blogs",
    params={"source": "all", "limit": 10, "offset": 0},
    headers={"X-API-Key": os.environ["TESTLINE_API_READ_KEY"]},
    timeout=15,
)
res.raise_for_status()
for post in res.json()["items"]:
    print(post["slug"], "-", post["title"])`;

    case 'create-blog':
      if (lang === 'curl') {
        return `curl -sS -X POST "${API_BASE_URL}/blogs" \\
  -H "Authorization: Bearer $TESTLINE_API_WRITE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "slug": "wifi-7-latency-benchmark-guide",
    "title": "Wi-Fi 7 Latency Benchmarks for Home Fiber",
    "category": "Internet Speed",
    "summary": "How Multi-Link Operation (MLO) reduces wireless jitter on gigabit fiber lines.",
    "author": "TestLine Editorial",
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
  }'`;
      }
      if (lang === 'javascript') {
        return `const response = await fetch('${API_BASE_URL}/blogs', {
  method: 'POST',
  headers: {
    Authorization: \`Bearer \${process.env.TESTLINE_API_WRITE_KEY}\`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    slug: 'wifi-7-latency-benchmark-guide',
    title: 'Wi-Fi 7 Latency Benchmarks for Home Fiber',
    category: 'Internet Speed',
    summary: 'How Multi-Link Operation (MLO) reduces wireless jitter on gigabit fiber lines.',
    author: 'TestLine Editorial',
    keyTakeaways: [
      'Wi-Fi 7 MLO bonds 5 GHz and 6 GHz channels to cut packet jitter.',
    ],
    sections: [
      {
        heading: 'Why Jitter Matters More Than Peak Mbps',
        paragraphs: [
          'Consistent round-trip latency determines video call clarity and gaming responsiveness.',
        ],
      },
    ],
  }),
});

const created = await response.json();
console.log(created.url);`;
      }
      return `import os, requests

payload = {
    "slug": "wifi-7-latency-benchmark-guide",
    "title": "Wi-Fi 7 Latency Benchmarks for Home Fiber",
    "category": "Internet Speed",
    "summary": "How Multi-Link Operation (MLO) reduces wireless jitter on gigabit fiber lines.",
    "author": "TestLine Editorial",
    "keyTakeaways": [
        "Wi-Fi 7 MLO bonds 5 GHz and 6 GHz channels to cut packet jitter."
    ],
    "sections": [
        {
            "heading": "Why Jitter Matters More Than Peak Mbps",
            "paragraphs": [
                "Consistent round-trip latency determines video call clarity and gaming responsiveness."
            ],
        }
    ],
}

res = requests.post(
    "${API_BASE_URL}/blogs",
    headers={"Authorization": f"Bearer {os.environ['TESTLINE_API_WRITE_KEY']}"},
    json=payload,
    timeout=15,
)
res.raise_for_status()
print(res.json()["url"])`;

    case 'update-blog':
      if (lang === 'curl') {
        return `# Update an existing custom blog post
curl -sS -X PUT "${API_BASE_URL}/blogs/wifi-7-latency-benchmark-guide" \\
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

# Delete a custom blog post
curl -sS -X DELETE "${API_BASE_URL}/blogs/wifi-7-latency-benchmark-guide" \\
  -H "Authorization: Bearer $TESTLINE_API_WRITE_KEY"`;
      }
      if (lang === 'javascript') {
        return `// Update an existing custom article
await fetch('${API_BASE_URL}/blogs/wifi-7-latency-benchmark-guide', {
  method: 'PUT',
  headers: {
    Authorization: \`Bearer \${process.env.TESTLINE_API_WRITE_KEY}\`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    title: 'Wi-Fi 7 Latency Benchmarks (Updated)',
    category: 'Internet Speed',
    summary: 'Updated benchmarks comparing 6 GHz MLO against Cat6a Ethernet.',
    sections: [
      {
        heading: 'Updated Test Results',
        paragraphs: ['Average unloaded ping dropped from 14 ms to 7 ms on 6 GHz.'],
      },
    ],
  }),
});

// Delete a custom article
await fetch('${API_BASE_URL}/blogs/wifi-7-latency-benchmark-guide', {
  method: 'DELETE',
  headers: {
    Authorization: \`Bearer \${process.env.TESTLINE_API_WRITE_KEY}\`,
  },
});`;
      }
      return `import os, requests

headers = {"Authorization": f"Bearer {os.environ['TESTLINE_API_WRITE_KEY']}"}

# Update an existing custom article
requests.put(
    "${API_BASE_URL}/blogs/wifi-7-latency-benchmark-guide",
    headers=headers,
    json={
        "title": "Wi-Fi 7 Latency Benchmarks (Updated)",
        "category": "Internet Speed",
        "summary": "Updated benchmarks comparing 6 GHz MLO against Cat6a Ethernet.",
        "sections": [
            {
                "heading": "Updated Test Results",
                "paragraphs": ["Average unloaded ping dropped from 14 ms to 7 ms on 6 GHz."],
            }
        ],
    },
    timeout=15,
).raise_for_status()

# Delete a custom article
requests.delete(
    "${API_BASE_URL}/blogs/wifi-7-latency-benchmark-guide",
    headers=headers,
    timeout=15,
).raise_for_status()`;

    case 'site-settings':
      if (lang === 'curl') {
        return `curl -sS -X PATCH "${API_BASE_URL}/site-settings" \\
  -H "Authorization: Bearer $TESTLINE_API_WRITE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "siteNotice": "New Wi-Fi 7 benchmark guide published.",
    "featuredBannerTitle": "Read our 2026 Fiber & Latency Report",
    "featuredBannerUrl": "/blog/wifi-7-latency-benchmark-guide",
    "editorialNotes": "Prioritize IPv6 and CGNAT troubleshooting guides this month."
  }'`;
      }
      if (lang === 'javascript') {
        return `const response = await fetch('${API_BASE_URL}/site-settings', {
  method: 'PATCH',
  headers: {
    Authorization: \`Bearer \${process.env.TESTLINE_API_WRITE_KEY}\`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    siteNotice: 'New Wi-Fi 7 benchmark guide published.',
    featuredBannerTitle: 'Read our 2026 Fiber & Latency Report',
    featuredBannerUrl: '/blog/wifi-7-latency-benchmark-guide',
    editorialNotes: 'Prioritize IPv6 and CGNAT troubleshooting guides this month.',
  }),
});

console.log(await response.json());`;
      }
      return `import os, requests

res = requests.patch(
    "${API_BASE_URL}/site-settings",
    headers={"Authorization": f"Bearer {os.environ['TESTLINE_API_WRITE_KEY']}"},
    json={
        "siteNotice": "New Wi-Fi 7 benchmark guide published.",
        "featuredBannerTitle": "Read our 2026 Fiber & Latency Report",
        "featuredBannerUrl": "/blog/wifi-7-latency-benchmark-guide",
        "editorialNotes": "Prioritize IPv6 and CGNAT troubleshooting guides this month.",
    },
    timeout=15,
)
res.raise_for_status()
print(res.json())`;
  }
}

function getMethodColorClass(method: EndpointRow['method']): string {
  switch (method) {
    case 'GET':
      return 'text-sky-700 dark:text-sky-400';
    case 'POST':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'PUT':
    case 'PATCH':
      return 'text-amber-700 dark:text-amber-400';
    case 'DELETE':
      return 'text-rose-700 dark:text-rose-400';
  }
}

export const ApiDocsPage = memo(function ApiDocsPage({ onBackHome }: ApiDocsPageProps) {
  const [selectedOperation, setSelectedOperation] = useState<OperationId>('create-blog');
  const [selectedLang, setSelectedLang] = useState<CodeLang>('curl');
  const [claudeScope, setClaudeScope] = useState<ClaudeScopeMode>('write');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleDownloadPdfGuide = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      const { exportApiGuidePdf } = await import('../utils/apiGuidePdf');
      await exportApiGuidePdf();
    } finally {
      setDownloadingPdf(false);
    }
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const activeOperationMeta = useMemo(
    () => OPERATIONS.find((op) => op.id === selectedOperation) ?? OPERATIONS[0],
    [selectedOperation]
  );

  const activeCodeSnippet = useMemo(
    () => getCodeSnippet(selectedOperation, selectedLang),
    [selectedOperation, selectedLang]
  );

  const claudePromptText = useMemo(() => {
    if (claudeScope === 'read') {
      return `Connect to the TestLine Site Data API at ${API_BASE_URL} in read-only mode.
Authenticate every request with header:
Authorization: Bearer <YOUR_TESTLINE_API_READ_KEY>

Start by fetching GET ${API_BASE_URL}/openapi.json and GET ${API_BASE_URL}/site to inspect the full schema, blog catalog, live news feed, and site settings.`;
    }
    return `Connect to the TestLine Site Data API at ${API_BASE_URL} with read and write permissions.
Authenticate every request with header:
Authorization: Bearer <YOUR_TESTLINE_API_WRITE_KEY>

Start by fetching GET ${API_BASE_URL}/openapi.json to discover all endpoints and schemas. You can read blogs, news, and site settings, publish new custom articles via POST /blogs, edit or remove custom articles via PUT/DELETE /blogs/:slug, and update site metadata via PATCH /site-settings.`;
  }, [claudeScope]);

  return (
    <article className="w-full space-y-7">
      {/* Header */}
      <header className="space-y-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 min-h-[38px] px-2.5 py-1.5 -ml-2.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Speed Test</span>
        </button>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <h1
              style={{ textWrap: 'balance' }}
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
            >
              TestLine Site Data API
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              Authenticated REST endpoints for external clients like Claude to read site data,
              publish custom blog articles, and update site settings using scoped READ and WRITE
              keys.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                void handleDownloadPdfGuide();
              }}
              disabled={downloadingPdf}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{downloadingPdf ? 'Generating PDF…' : 'Download PDF Guide'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                void copyText('base-url', API_BASE_URL);
              }}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-mono font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {copiedId === 'base-url' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              )}
              <span>{copiedId === 'base-url' ? 'Copied Base URL' : API_BASE_URL}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Section 1: Scoped API Keys & Server Secret Storage */}
      <section aria-labelledby="api-keys-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="api-keys-heading"
            className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            1. Scoped API Keys
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            TestLine separates read-only access from write permissions using two independent
            server-side environment variables.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* READ Key Card */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <KeyRound className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                    <span>Read-Only Scope</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">60 req/min</span>
                  </div>
                  <h3 className="font-mono text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                    TESTLINE_API_READ_KEY
                  </h3>
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Grants <span className="font-mono text-xs text-slate-800 dark:text-slate-200">GET</span>{' '}
                access to site metadata, the OpenAPI specification, blog posts, live news, and site
                settings. Any write request returns <span className="font-mono text-xs tabular-nums">403 Forbidden</span>.
              </p>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070B12] px-3.5 py-2.5 flex items-center justify-between gap-3">
                <code className="font-mono text-xs text-slate-700 dark:text-slate-300 truncate">
                  tl_read_•••••••••••••••••••••••••••••••••••••••••••
                </code>
                <button
                  type="button"
                  onClick={() => {
                    void copyText('read-header', 'Authorization: Bearer $TESTLINE_API_READ_KEY');
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  {copiedId === 'read-header' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy Header</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>Rotation env:</span>
              <code className="font-mono text-slate-700 dark:text-slate-300">TESTLINE_API_READ_KEYS</code>
              <span aria-hidden="true">·</span>
              <span>Prefix:</span>
              <code className="font-mono text-slate-700 dark:text-slate-300">tl_read_</code>
            </div>
          </div>

          {/* WRITE Key Card */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Read + Write Scope</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">20 writes/min</span>
                  </div>
                  <h3 className="font-mono text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                    TESTLINE_API_WRITE_KEY
                  </h3>
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Grants full read access plus{' '}
                <span className="font-mono text-xs text-slate-800 dark:text-slate-200">
                  POST / PUT / PATCH / DELETE
                </span>{' '}
                to publish or manage custom blog posts and update editable site settings.
              </p>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070B12] px-3.5 py-2.5 flex items-center justify-between gap-3">
                <code className="font-mono text-xs text-slate-700 dark:text-slate-300 truncate">
                  tl_write_•••••••••••••••••••••••••••••••••••••••••••
                </code>
                <button
                  type="button"
                  onClick={() => {
                    void copyText('write-header', 'Authorization: Bearer $TESTLINE_API_WRITE_KEY');
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  {copiedId === 'write-header' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy Header</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>Rotation env:</span>
              <code className="font-mono text-slate-700 dark:text-slate-300">TESTLINE_API_WRITE_KEYS</code>
              <span aria-hidden="true">·</span>
              <span>Prefix:</span>
              <code className="font-mono text-slate-700 dark:text-slate-300">tl_write_</code>
            </div>
          </div>
        </div>

        {/* Secret Protection & Generation Note */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Why live key values are masked on this page
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
                Because <span className="font-mono text-xs">/api</span> is publicly viewable, live
                secrets are never bundled into browser code. Store your generated keys in server
                Secrets (<span className="font-mono text-xs">TESTLINE_API_READ_KEY</span> and{' '}
                <span className="font-mono text-xs">TESTLINE_API_WRITE_KEY</span>) and run the
                generator command whenever you need fresh keys.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              void copyText('gen-cmd', 'npm run generate-api-keys');
            }}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs font-mono font-medium rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {copiedId === 'gen-cmd' ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copied Command</span>
              </>
            ) : (
              <>
                <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>npm run generate-api-keys</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Section 2: Connecting Claude */}
      <section aria-labelledby="claude-setup-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="claude-setup-heading"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              2. Connect Claude to TestLine
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Choose the permission level you want to grant Claude, then copy the starter
              instructions and replace the placeholder with your server key.
            </p>
          </div>

          <div
            role="group"
            aria-label="Claude access scope"
            className="inline-flex items-center gap-1 p-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] self-start sm:self-auto"
          >
            <button
              type="button"
              onClick={() => setClaudeScope('read')}
              aria-pressed={claudeScope === 'read'}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                claudeScope === 'read'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Read-Only Key
            </button>
            <button
              type="button"
              onClick={() => setClaudeScope('write')}
              aria-pressed={claudeScope === 'write'}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                claudeScope === 'write'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Read + Write Key
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-800 dark:text-slate-200">
                Claude Starter Instructions
              </span>
              <span aria-hidden="true">·</span>
              <span>{claudeScope === 'read' ? 'Read-Only' : 'Read & Write'}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                void copyText('claude-prompt', claudePromptText);
              }}
              className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {copiedId === 'claude-prompt' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Prompt</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-5 text-xs sm:text-[13px] font-mono leading-relaxed text-slate-800 dark:text-slate-200 bg-slate-50/70 dark:bg-[#070B12] overflow-x-auto whitespace-pre-wrap">
            {claudePromptText}
          </pre>
        </div>
      </section>

      {/* Section 3: Interactive Code Examples */}
      <section aria-labelledby="code-examples-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="code-examples-heading"
            className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            3. Code Snippets
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Pass your API key using either <code className="font-mono text-xs">Authorization: Bearer &lt;key&gt;</code> or{' '}
            <code className="font-mono text-xs">X-API-Key: &lt;key&gt;</code>.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
          {/* Operation & Language Controls */}
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="API operations"
              className="flex flex-wrap items-center gap-1"
            >
              {OPERATIONS.map((op) => {
                const active = op.id === selectedOperation;
                return (
                  <button
                    key={op.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedOperation(op.id)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                      active
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    {op.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between lg:justify-end gap-2">
              <div
                role="group"
                aria-label="Code language"
                className="inline-flex items-center gap-1 p-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070B12]"
              >
                {(
                  [
                    { id: 'curl', label: 'cURL' },
                    { id: 'javascript', label: 'JavaScript' },
                    { id: 'python', label: 'Python' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedLang(item.id)}
                    aria-pressed={selectedLang === item.id}
                    className={`min-h-[32px] px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                      selectedLang === item.id
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  void copyText('active-snippet', activeCodeSnippet);
                }}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                {copiedId === 'active-snippet' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Operation Metadata Line */}
          <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-2 font-mono">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {activeOperationMeta.method}
              </span>
              <span>{activeOperationMeta.endpoint}</span>
              <span aria-hidden="true">·</span>
              <span className="font-sans">
                {activeOperationMeta.scope === 'READ' ? 'Requires Read or Write key' : 'Requires Write key'}
              </span>
            </div>
            <span className="text-slate-500 dark:text-slate-400">
              {activeOperationMeta.description}
            </span>
          </div>

          {/* Code Block */}
          <pre className="p-5 text-xs sm:text-[13px] font-mono leading-relaxed text-slate-800 dark:text-slate-200 bg-slate-50/70 dark:bg-[#070B12] overflow-x-auto">
            <code>{activeCodeSnippet}</code>
          </pre>
        </div>
      </section>

      {/* Section 4: Endpoint Reference Table */}
      <section aria-labelledby="endpoint-reference-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="endpoint-reference-heading"
            className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            4. Endpoint Reference
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            All responses return JSON with <code className="font-mono text-xs">Cache-Control: no-store</code>.
            Unconfigured servers fail closed with HTTP <span className="font-mono text-xs tabular-nums">503</span>.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs font-medium">
                  <th scope="col" className="py-3 px-4 whitespace-nowrap">
                    Method
                  </th>
                  <th scope="col" className="py-3 px-4 whitespace-nowrap">
                    Endpoint
                  </th>
                  <th scope="col" className="py-3 px-4 whitespace-nowrap">
                    Required Scope
                  </th>
                  <th scope="col" className="py-3 px-4 whitespace-nowrap text-right">
                    Rate Limit
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Description
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {ENDPOINT_ROWS.map((row) => (
                  <tr
                    key={`${row.method}-${row.path}`}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className={`py-3 px-4 font-mono font-semibold whitespace-nowrap ${getMethodColorClass(row.method)}`}>
                      {row.method}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {row.path}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {row.scope}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap text-right">
                      {row.rateLimit}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                      {row.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </article>
  );
});
