import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import express, {
  type NextFunction,
  type Request,
  type Response,
  type Router,
} from 'express';
import {
  BLOG_CATEGORIES,
  BLOG_POSTS,
  type BlogCategory,
  type BlogPost,
  type BlogSection,
} from '../data/blogPosts';

export type ApiKeyScope = 'read' | 'write';

export interface SiteSettings {
  siteNotice: string | null;
  featuredBannerTitle: string | null;
  featuredBannerUrl: string | null;
  defaultMetaDescription: string | null;
  editorialNotes: string | null;
  updatedAt: string | null;
}

export interface SiteDataApiDependencies {
  resolveOrigin: (req: Request) => string;
  loadDailyBlogs: () => Promise<BlogPost[]>;
  fetchNews: (forceRefresh: boolean) => Promise<{
    updatedAt: string;
    items: unknown[];
  }>;
}

const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteNotice: null,
  featuredBannerTitle: null,
  featuredBannerUrl: null,
  defaultMetaDescription: null,
  editorialNotes: null,
  updatedAt: null,
};

const MAX_CUSTOM_BLOGS = 200;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_CATEGORIES = new Set<string>(BLOG_CATEGORIES);
const ALLOWED_SETTINGS_KEYS = new Set<string>([
  'siteNotice',
  'featuredBannerTitle',
  'featuredBannerUrl',
  'defaultMetaDescription',
  'editorialNotes',
]);

// Serialize disk writes within this process to prevent concurrent write races
let storageWriteQueue: Promise<unknown> = Promise.resolve();

function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const next = storageWriteQueue.then(task, task);
  storageWriteQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function getStorageDirectory(): string {
  const configured = process.env.TESTLINE_DATA_DIR?.trim();
  const base = configured && configured.length > 0
    ? configured
    : path.join(os.tmpdir(), 'testline-cms-data');
  return path.resolve(base);
}

function resolveConfinedFilePath(filename: 'custom-blogs.json' | 'site-settings.json'): string {
  const baseDir = getStorageDirectory();
  const resolved = path.resolve(baseDir, filename);
  if (!resolved.startsWith(`${baseDir}${path.sep}`)) {
    throw new Error('Storage path escaped configured data directory');
  }
  return resolved;
}

async function atomicWriteJson(
  filename: 'custom-blogs.json' | 'site-settings.json',
  payload: unknown
): Promise<void> {
  const baseDir = getStorageDirectory();
  await fs.mkdir(baseDir, { recursive: true, mode: 0o700 });
  const targetPath = resolveConfinedFilePath(filename);
  const tempPath = path.resolve(
    baseDir,
    `${filename}.${crypto.randomBytes(6).toString('hex')}.tmp`
  );
  if (!tempPath.startsWith(`${baseDir}${path.sep}`)) {
    throw new Error('Temporary storage path escaped configured data directory');
  }
  try {
    await fs.writeFile(tempPath, JSON.stringify(payload, null, 2), {
      encoding: 'utf-8',
      mode: 0o600,
    });
    await fs.rename(tempPath, targetPath);
  } catch (err) {
    await fs.unlink(tempPath).catch(() => {});
    throw err;
  }
}

export async function loadCustomBlogsFromDisk(): Promise<BlogPost[]> {
  try {
    const filePath = resolveConfinedFilePath('custom-blogs.json');
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BlogPost =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.slug === 'string' &&
        SLUG_PATTERN.test(item.slug) &&
        typeof item.title === 'string' &&
        Array.isArray(item.sections)
    );
  } catch {
    return [];
  }
}

async function saveCustomBlogsToDisk(posts: BlogPost[]): Promise<void> {
  await atomicWriteJson('custom-blogs.json', posts.slice(0, MAX_CUSTOM_BLOGS));
}

export async function loadSiteSettingsFromDisk(): Promise<SiteSettings> {
  try {
    const filePath = resolveConfinedFilePath('site-settings.json');
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...DEFAULT_SITE_SETTINGS };
    }
    return {
      siteNotice: typeof parsed.siteNotice === 'string' ? parsed.siteNotice : null,
      featuredBannerTitle:
        typeof parsed.featuredBannerTitle === 'string' ? parsed.featuredBannerTitle : null,
      featuredBannerUrl:
        typeof parsed.featuredBannerUrl === 'string' ? parsed.featuredBannerUrl : null,
      defaultMetaDescription:
        typeof parsed.defaultMetaDescription === 'string' ? parsed.defaultMetaDescription : null,
      editorialNotes: typeof parsed.editorialNotes === 'string' ? parsed.editorialNotes : null,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return { ...DEFAULT_SITE_SETTINGS };
  }
}

async function saveSiteSettingsToDisk(settings: SiteSettings): Promise<void> {
  await atomicWriteJson('site-settings.json', settings);
}

function parseConfiguredKeys(singleEnv?: string, listEnv?: string): string[] {
  const keys: string[] = [];
  if (typeof singleEnv === 'string' && singleEnv.trim().length > 0) {
    keys.push(singleEnv.trim());
  }
  if (typeof listEnv === 'string' && listEnv.trim().length > 0) {
    for (const part of listEnv.split(',')) {
      const trimmed = part.trim();
      if (trimmed.length > 0) {
        keys.push(trimmed);
      }
    }
  }
  return Array.from(new Set(keys));
}

function getConfiguredApiKeys(): { readKeys: string[]; writeKeys: string[] } {
  const readKeys = parseConfiguredKeys(
    process.env.TESTLINE_API_READ_KEY,
    process.env.TESTLINE_API_READ_KEYS
  );
  const writeKeys = parseConfiguredKeys(
    process.env.TESTLINE_API_WRITE_KEY,
    process.env.TESTLINE_API_WRITE_KEYS
  );
  return { readKeys, writeKeys };
}

function sha256Digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function constantTimeMatchesAny(presented: string, allowedKeys: string[]): boolean {
  const presentedDigest = sha256Digest(presented);
  let matched = false;
  for (const key of allowedKeys) {
    const keyDigest = sha256Digest(key);
    if (crypto.timingSafeEqual(presentedDigest, keyDigest)) {
      matched = true;
    }
  }
  return matched;
}

function extractPresentedApiKey(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.length <= 512) {
    const match = /^Bearer\s+(\S+)$/i.exec(authHeader.trim());
    if (match?.[1]) {
      return match[1];
    }
  }
  const apiKeyHeader = req.headers['x-api-key'];
  if (typeof apiKeyHeader === 'string') {
    const trimmed = apiKeyHeader.trim();
    if (trimmed.length > 0 && trimmed.length <= 512) {
      return trimmed;
    }
  }
  return null;
}

// Lightweight in-memory sliding-window rate limiter per IP and scope
interface RateBucket {
  timestamps: number[];
}

const RATE_WINDOW_MS = 60_000;
const MAX_RATE_BUCKETS = 2000;
const rateBuckets = new Map<string, RateBucket>();

function checkRateLimit(req: Request, scope: ApiKeyScope): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const limit = scope === 'write' ? 20 : 60;
  const ip = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
  const key = `${scope}:${ip}`;

  if (rateBuckets.size >= MAX_RATE_BUCKETS && !rateBuckets.has(key)) {
    for (const [bucketKey, bucket] of rateBuckets.entries()) {
      const fresh = bucket.timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (fresh.length === 0) {
        rateBuckets.delete(bucketKey);
      } else {
        bucket.timestamps = fresh;
      }
    }
    if (rateBuckets.size >= MAX_RATE_BUCKETS) {
      const oldestKey = rateBuckets.keys().next().value;
      if (oldestKey) rateBuckets.delete(oldestKey);
    }
  }

  const bucket = rateBuckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000));
    rateBuckets.set(key, bucket);
    return { allowed: false, retryAfterSec };
  }

  bucket.timestamps.push(now);
  rateBuckets.set(key, bucket);
  return { allowed: true, retryAfterSec: 0 };
}

function requireApiKey(requiredScope: ApiKeyScope) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const rate = checkRateLimit(req, requiredScope);
    if (!rate.allowed) {
      res.set('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Rate limit exceeded. Please retry shortly.',
        retryAfterSeconds: rate.retryAfterSec,
      });
      return;
    }

    const { readKeys, writeKeys } = getConfiguredApiKeys();
    const hasKeysForScope =
      requiredScope === 'write'
        ? writeKeys.length > 0
        : readKeys.length > 0 || writeKeys.length > 0;

    if (!hasKeysForScope) {
      res.status(503).json({
        error:
          requiredScope === 'write'
            ? 'Write API key is not configured on the server. Set TESTLINE_API_WRITE_KEY in server environment variables.'
            : 'API keys are not configured on the server. Set TESTLINE_API_READ_KEY or TESTLINE_API_WRITE_KEY in server environment variables.',
      });
      return;
    }

    const presentedKey = extractPresentedApiKey(req);
    if (!presentedKey) {
      res.set('WWW-Authenticate', 'Bearer realm="TestLine Site Data API"');
      res.status(401).json({
        error: 'Missing API key. Provide Authorization: Bearer <key> or X-API-Key header.',
      });
      return;
    }

    const matchesWrite = writeKeys.length > 0 && constantTimeMatchesAny(presentedKey, writeKeys);
    const matchesRead = readKeys.length > 0 && constantTimeMatchesAny(presentedKey, readKeys);

    if (!matchesWrite && !matchesRead) {
      res.set('WWW-Authenticate', 'Bearer realm="TestLine Site Data API"');
      res.status(401).json({ error: 'Invalid API key.' });
      return;
    }

    if (requiredScope === 'write' && !matchesWrite) {
      res.status(403).json({
        error: 'Insufficient permissions. This endpoint requires a write-scoped API key.',
      });
      return;
    }

    res.locals.apiKeyScope = matchesWrite ? 'write' : 'read';
    next();
  };
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function validateHttpUrl(raw: unknown, maxLen = 500): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'URL must be a string.' };
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > maxLen) {
    return { ok: false, error: `URL must be between 1 and ${maxLen} characters.` };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, error: 'URL must use http:// or https://.' };
    }
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false, error: 'Invalid URL format.' };
  }
}

function validateBannerUrl(raw: unknown): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === null || raw === '') {
    return { ok: true, value: null };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'featuredBannerUrl must be a string or null.' };
  }
  const trimmed = raw.trim();
  if (trimmed.length > 300) {
    return { ok: false, error: 'featuredBannerUrl must be 300 characters or fewer.' };
  }
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || /[\s<>'"`]/.test(trimmed)) {
      return { ok: false, error: 'Relative featuredBannerUrl must be a clean site path.' };
    }
    return { ok: true, value: trimmed };
  }
  const checked = validateHttpUrl(trimmed, 300);
  if (!checked.ok) {
    return { ok: false, error: `featuredBannerUrl: ${checked.error}` };
  }
  return { ok: true, value: checked.value };
}

function formatUtcDisplayDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    });
  }
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function estimateReadTime(sections: BlogSection[]): string {
  const words = sections
    .flatMap((s) => [s.heading, ...s.paragraphs])
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = Math.max(1, Math.min(45, Math.ceil(words / 220)));
  return `${minutes} min read`;
}

function validateBlogPostPayload(
  body: unknown,
  forcedSlug?: string
): { ok: true; post: BlogPost } | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const input = body as Record<string, unknown>;
  const rawSlug = forcedSlug ?? (typeof input.slug === 'string' ? input.slug.trim().toLowerCase() : '');
  if (!rawSlug || rawSlug.length < 3 || rawSlug.length > 120 || !SLUG_PATTERN.test(rawSlug)) {
    return {
      ok: false,
      error:
        'slug must be 3–120 lowercase alphanumeric characters separated by single hyphens (e.g. "fiber-vs-cable-latency-2026").',
    };
  }

  const title = cleanText(input.title, 180);
  if (title.length < 5) {
    return { ok: false, error: 'title is required and must be 5–180 characters.' };
  }

  const category = typeof input.category === 'string' ? input.category.trim() : '';
  if (!ALLOWED_CATEGORIES.has(category)) {
    return {
      ok: false,
      error: `category must be one of: ${BLOG_CATEGORIES.join(', ')}.`,
    };
  }

  const summary = cleanText(input.summary, 600);
  if (summary.length < 10) {
    return { ok: false, error: 'summary is required and must be 10–600 characters.' };
  }

  if (!Array.isArray(input.sections) || input.sections.length < 1 || input.sections.length > 25) {
    return { ok: false, error: 'sections must be an array with 1–25 items.' };
  }

  const sections: BlogSection[] = [];
  for (let i = 0; i < input.sections.length; i++) {
    const rawSec = input.sections[i];
    if (!rawSec || typeof rawSec !== 'object' || Array.isArray(rawSec)) {
      return { ok: false, error: `sections[${i}] must be an object with heading and paragraphs.` };
    }
    const secObj = rawSec as Record<string, unknown>;
    const heading = cleanText(secObj.heading, 160);
    if (heading.length < 2) {
      return { ok: false, error: `sections[${i}].heading must be 2–160 characters.` };
    }
    if (
      !Array.isArray(secObj.paragraphs) ||
      secObj.paragraphs.length < 1 ||
      secObj.paragraphs.length > 15
    ) {
      return {
        ok: false,
        error: `sections[${i}].paragraphs must be an array of 1–15 non-empty strings.`,
      };
    }
    const paragraphs: string[] = [];
    for (let j = 0; j < secObj.paragraphs.length; j++) {
      const p = cleanText(secObj.paragraphs[j], 2500);
      if (p.length < 1) {
        return { ok: false, error: `sections[${i}].paragraphs[${j}] cannot be empty.` };
      }
      paragraphs.push(p);
    }
    sections.push({ heading, paragraphs });
  }

  let keyTakeaways: string[] = [];
  if (input.keyTakeaways !== undefined) {
    if (!Array.isArray(input.keyTakeaways) || input.keyTakeaways.length > 10) {
      return { ok: false, error: 'keyTakeaways must be an array of up to 10 strings.' };
    }
    keyTakeaways = input.keyTakeaways
      .map((item) => cleanText(item, 300))
      .filter((item) => item.length > 0);
  }

  let publishedDateIso = new Date().toISOString().slice(0, 10);
  if (input.publishedDateIso !== undefined) {
    if (typeof input.publishedDateIso !== 'string' || !ISO_DATE_PATTERN.test(input.publishedDateIso.trim())) {
      return { ok: false, error: 'publishedDateIso must match YYYY-MM-DD.' };
    }
    publishedDateIso = input.publishedDateIso.trim();
  }

  const publishedDate =
    input.publishedDate !== undefined
      ? cleanText(input.publishedDate, 40) || formatUtcDisplayDate(publishedDateIso)
      : formatUtcDisplayDate(publishedDateIso);

  const author =
    input.author !== undefined
      ? cleanText(input.author, 80) || 'TestLine Editorial'
      : 'TestLine Editorial';

  const readTime =
    input.readTime !== undefined
      ? cleanText(input.readTime, 30) || estimateReadTime(sections)
      : estimateReadTime(sections);

  let sourceName: string | undefined;
  if (input.sourceName !== undefined && input.sourceName !== null && input.sourceName !== '') {
    const cleaned = cleanText(input.sourceName, 80);
    if (cleaned) sourceName = cleaned;
  }

  let sourceUrl: string | undefined;
  if (input.sourceUrl !== undefined && input.sourceUrl !== null && input.sourceUrl !== '') {
    const urlCheck = validateHttpUrl(input.sourceUrl, 500);
    if (!urlCheck.ok) {
      return { ok: false, error: `sourceUrl: ${urlCheck.error}` };
    }
    sourceUrl = urlCheck.value;
  }

  let topicTag: string | undefined;
  if (input.topicTag !== undefined && input.topicTag !== null && input.topicTag !== '') {
    const cleaned = cleanText(input.topicTag, 50);
    if (cleaned) topicTag = cleaned;
  }

  const post: BlogPost = {
    id: `custom-${rawSlug}`,
    slug: rawSlug,
    title,
    category: category as BlogCategory,
    publishedDate,
    publishedDateIso,
    readTime,
    author,
    summary,
    keyTakeaways,
    sections,
    ...(sourceName ? { sourceName } : {}),
    ...(sourceUrl ? { sourceUrl } : {}),
    ...(topicTag ? { topicTag } : {}),
  };

  return { ok: true, post };
}

function validateSiteSettingsPatch(
  body: unknown,
  current: SiteSettings
): { ok: true; next: SiteSettings } | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const input = body as Record<string, unknown>;
  const keys = Object.keys(input);
  if (keys.length === 0) {
    return { ok: false, error: 'Provide at least one updatable setting field.' };
  }

  for (const key of keys) {
    if (!ALLOWED_SETTINGS_KEYS.has(key)) {
      return {
        ok: false,
        error: `Unknown setting field "${key}". Allowed fields: ${Array.from(ALLOWED_SETTINGS_KEYS).join(', ')}.`,
      };
    }
  }

  const next: SiteSettings = { ...current };

  if ('siteNotice' in input) {
    if (input.siteNotice === null || input.siteNotice === '') {
      next.siteNotice = null;
    } else if (typeof input.siteNotice === 'string') {
      next.siteNotice = cleanText(input.siteNotice, 300) || null;
    } else {
      return { ok: false, error: 'siteNotice must be a string or null.' };
    }
  }

  if ('featuredBannerTitle' in input) {
    if (input.featuredBannerTitle === null || input.featuredBannerTitle === '') {
      next.featuredBannerTitle = null;
    } else if (typeof input.featuredBannerTitle === 'string') {
      next.featuredBannerTitle = cleanText(input.featuredBannerTitle, 140) || null;
    } else {
      return { ok: false, error: 'featuredBannerTitle must be a string or null.' };
    }
  }

  if ('featuredBannerUrl' in input) {
    const check = validateBannerUrl(input.featuredBannerUrl);
    if (!check.ok) return check;
    next.featuredBannerUrl = check.value;
  }

  if ('defaultMetaDescription' in input) {
    if (input.defaultMetaDescription === null || input.defaultMetaDescription === '') {
      next.defaultMetaDescription = null;
    } else if (typeof input.defaultMetaDescription === 'string') {
      next.defaultMetaDescription = cleanText(input.defaultMetaDescription, 320) || null;
    } else {
      return { ok: false, error: 'defaultMetaDescription must be a string or null.' };
    }
  }

  if ('editorialNotes' in input) {
    if (input.editorialNotes === null || input.editorialNotes === '') {
      next.editorialNotes = null;
    } else if (typeof input.editorialNotes === 'string') {
      next.editorialNotes = cleanText(input.editorialNotes, 2000) || null;
    } else {
      return { ok: false, error: 'editorialNotes must be a string or null.' };
    }
  }

  next.updatedAt = new Date().toISOString();
  return { ok: true, next };
}

function buildOpenApiSpec(origin: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'TestLine Site Data API',
      version: '1.0.0',
      description:
        'Authenticated read/write API for managing TestLine (testline.net) blog articles, site settings, and inspecting live news feeds. Pass your API key via Authorization: Bearer <key> or X-API-Key: <key>.',
    },
    servers: [{ url: `${origin}/api/v1` }],
    security: [{ BearerAuth: [] }, { ApiKeyHeader: [] }],
    components: {
      securitySchemes: {
        BearerAuth: { type: 'http', scheme: 'bearer' },
        ApiKeyHeader: { type: 'apiKey', in: 'header', name: 'X-API-Key' },
      },
      schemas: {
        BlogSection: {
          type: 'object',
          required: ['heading', 'paragraphs'],
          properties: {
            heading: { type: 'string', minLength: 2, maxLength: 160 },
            paragraphs: {
              type: 'array',
              minItems: 1,
              maxItems: 15,
              items: { type: 'string', minLength: 1, maxLength: 2500 },
            },
          },
        },
        BlogPostInput: {
          type: 'object',
          required: ['slug', 'title', 'category', 'summary', 'sections'],
          properties: {
            slug: { type: 'string', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' },
            title: { type: 'string', minLength: 5, maxLength: 180 },
            category: { type: 'string', enum: BLOG_CATEGORIES },
            summary: { type: 'string', minLength: 10, maxLength: 600 },
            author: { type: 'string', maxLength: 80 },
            readTime: { type: 'string', maxLength: 30 },
            publishedDate: { type: 'string', maxLength: 40 },
            publishedDateIso: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
            keyTakeaways: { type: 'array', maxItems: 10, items: { type: 'string', maxLength: 300 } },
            sections: {
              type: 'array',
              minItems: 1,
              maxItems: 25,
              items: { $ref: '#/components/schemas/BlogSection' },
            },
            sourceName: { type: 'string', maxLength: 80 },
            sourceUrl: { type: 'string', format: 'uri', maxLength: 500 },
            topicTag: { type: 'string', maxLength: 50 },
          },
        },
        SiteSettingsPatch: {
          type: 'object',
          properties: {
            siteNotice: { type: ['string', 'null'], maxLength: 300 },
            featuredBannerTitle: { type: ['string', 'null'], maxLength: 140 },
            featuredBannerUrl: { type: ['string', 'null'], maxLength: 300 },
            defaultMetaDescription: { type: ['string', 'null'], maxLength: 320 },
            editorialNotes: { type: ['string', 'null'], maxLength: 2000 },
          },
        },
      },
    },
    paths: {
      '/site': {
        get: { summary: 'Read site metadata, content counts, and settings (read scope)' },
      },
      '/blogs': {
        get: {
          summary: 'List all blog articles (read scope)',
          parameters: [
            { name: 'source', in: 'query', schema: { type: 'string', enum: ['all', 'custom', 'daily', 'builtin'] } },
            { name: 'category', in: 'query', schema: { type: 'string', enum: BLOG_CATEGORIES } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
            { name: 'offset', in: 'query', schema: { type: 'integer', minimum: 0 } },
          ],
        },
        post: {
          summary: 'Create and publish a new custom blog article (write scope)',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BlogPostInput' } } },
          },
        },
      },
      '/blogs/{slug}': {
        get: { summary: 'Read a single blog article by slug (read scope)' },
        put: {
          summary: 'Update an existing custom blog article by slug (write scope)',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BlogPostInput' } } },
          },
        },
        delete: { summary: 'Delete a custom blog article by slug (write scope)' },
      },
      '/site-settings': {
        get: { summary: 'Read editable site settings (read scope)' },
        patch: {
          summary: 'Update editable site settings (write scope)',
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/SiteSettingsPatch' } } },
          },
        },
      },
      '/news': {
        get: { summary: 'Read live aggregated cybersecurity & tech news feed (read scope)' },
      },
      '/openapi.json': {
        get: { summary: 'Read this OpenAPI 3.1 schema (read scope)' },
      },
    },
  };
}

export function createSiteDataApiRouter(deps: SiteDataApiDependencies): Router {
  const router = express.Router();

  // Security & non-caching headers on all authenticated /api/v1 endpoints
  router.use((_req: Request, res: Response, next: NextFunction) => {
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      Pragma: 'no-cache',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Authorization, X-API-Key',
    });
    next();
  });

  // Scoped JSON parser ONLY for /api/v1 so raw binary /api/speed/upload is unaffected
  router.use(express.json({ limit: '256kb', strict: true }));

  // Clean JSON syntax error response
  router.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Malformed JSON in request body.' });
      return;
    }
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.too.large') {
      res.status(413).json({ error: 'Request payload exceeds 256 KB limit.' });
      return;
    }
    next(err);
  });

  router.get('/openapi.json', requireApiKey('read'), (req: Request, res: Response) => {
    const origin = deps.resolveOrigin(req);
    res.status(200).json(buildOpenApiSpec(origin));
  });

  router.get('/site', requireApiKey('read'), async (req: Request, res: Response) => {
    const origin = deps.resolveOrigin(req);
    const [customBlogs, dailyBlogs, siteSettings] = await Promise.all([
      loadCustomBlogsFromDisk(),
      deps.loadDailyBlogs(),
      loadSiteSettingsFromDisk(),
    ]);

    res.status(200).json({
      site: {
        name: 'TestLine',
        operator: 'ECORZO LLC',
        canonicalUrl: origin,
      },
      accessScope: res.locals.apiKeyScope,
      counts: {
        customBlogs: customBlogs.length,
        dailyBlogs: dailyBlogs.length,
        builtInBlogs: BLOG_POSTS.length,
        totalBlogs: customBlogs.length + dailyBlogs.length + BLOG_POSTS.length,
      },
      categories: BLOG_CATEGORIES,
      siteSettings,
      endpoints: {
        openapi: `${origin}/api/v1/openapi.json`,
        blogs: `${origin}/api/v1/blogs`,
        siteSettings: `${origin}/api/v1/site-settings`,
        news: `${origin}/api/v1/news`,
      },
    });
  });

  router.get('/blogs', requireApiKey('read'), async (req: Request, res: Response) => {
    const [customBlogs, dailyBlogs] = await Promise.all([
      loadCustomBlogsFromDisk(),
      deps.loadDailyBlogs(),
    ]);

    const sourceParam = typeof req.query.source === 'string' ? req.query.source.trim().toLowerCase() : 'all';
    const categoryParam = typeof req.query.category === 'string' ? req.query.category.trim() : '';

    const rawLimit = Number(req.query.limit);
    const rawOffset = Number(req.query.offset);
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 50;
    const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;

    type AnnotatedPost = BlogPost & { _source: 'custom' | 'daily' | 'builtin'; _writable: boolean };
    let merged: AnnotatedPost[] = [];

    if (sourceParam === 'all' || sourceParam === 'custom') {
      merged = merged.concat(customBlogs.map((p) => ({ ...p, _source: 'custom', _writable: true })));
    }
    if (sourceParam === 'all' || sourceParam === 'daily') {
      merged = merged.concat(dailyBlogs.map((p) => ({ ...p, _source: 'daily', _writable: false })));
    }
    if (sourceParam === 'all' || sourceParam === 'builtin') {
      merged = merged.concat(BLOG_POSTS.map((p) => ({ ...p, _source: 'builtin', _writable: false })));
    }

    if (categoryParam) {
      merged = merged.filter((p) => p.category.toLowerCase() === categoryParam.toLowerCase());
    }

    const total = merged.length;
    const items = merged.slice(offset, offset + limit);

    res.status(200).json({
      total,
      offset,
      limit,
      items,
    });
  });

  router.get('/blogs/:slug', requireApiKey('read'), async (req: Request, res: Response) => {
    const slug = (req.params.slug || '').trim().toLowerCase();
    if (!SLUG_PATTERN.test(slug)) {
      res.status(400).json({ error: 'Invalid blog slug format.' });
      return;
    }

    const [customBlogs, dailyBlogs] = await Promise.all([
      loadCustomBlogsFromDisk(),
      deps.loadDailyBlogs(),
    ]);

    const customMatch = customBlogs.find((p) => p.slug === slug);
    if (customMatch) {
      res.status(200).json({ ...customMatch, _source: 'custom', _writable: true });
      return;
    }
    const dailyMatch = dailyBlogs.find((p) => p.slug === slug);
    if (dailyMatch) {
      res.status(200).json({ ...dailyMatch, _source: 'daily', _writable: false });
      return;
    }
    const builtInMatch = BLOG_POSTS.find((p) => p.slug === slug);
    if (builtInMatch) {
      res.status(200).json({ ...builtInMatch, _source: 'builtin', _writable: false });
      return;
    }

    res.status(404).json({ error: 'Blog post not found.' });
  });

  router.post('/blogs', requireApiKey('write'), async (req: Request, res: Response) => {
    const validated = validateBlogPostPayload(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    try {
      const result = await enqueueWrite(async () => {
        const [customBlogs, dailyBlogs] = await Promise.all([
          loadCustomBlogsFromDisk(),
          deps.loadDailyBlogs(),
        ]);

        if (customBlogs.length >= MAX_CUSTOM_BLOGS) {
          return {
            status: 409 as const,
            body: { error: `Maximum custom blog limit (${MAX_CUSTOM_BLOGS}) reached.` },
          };
        }

        const slug = validated.post.slug;
        const exists =
          customBlogs.some((p) => p.slug === slug) ||
          dailyBlogs.some((p) => p.slug === slug) ||
          BLOG_POSTS.some((p) => p.slug === slug);

        if (exists) {
          return {
            status: 409 as const,
            body: { error: `A blog post with slug "${slug}" already exists.` },
          };
        }

        const nextPosts = [validated.post, ...customBlogs];
        await saveCustomBlogsToDisk(nextPosts);
        return {
          status: 201 as const,
          body: {
            created: true,
            url: `${deps.resolveOrigin(req)}/blog/${encodeURIComponent(slug)}`,
            post: { ...validated.post, _source: 'custom', _writable: true },
          },
        };
      });

      res.status(result.status).json(result.body);
    } catch {
      res.status(500).json({ error: 'Failed to persist blog post.' });
    }
  });

  router.put('/blogs/:slug', requireApiKey('write'), async (req: Request, res: Response) => {
    const slug = (req.params.slug || '').trim().toLowerCase();
    if (!SLUG_PATTERN.test(slug)) {
      res.status(400).json({ error: 'Invalid blog slug format.' });
      return;
    }

    const validated = validateBlogPostPayload(req.body, slug);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    try {
      const result = await enqueueWrite(async () => {
        const [customBlogs, dailyBlogs] = await Promise.all([
          loadCustomBlogsFromDisk(),
          deps.loadDailyBlogs(),
        ]);

        const idx = customBlogs.findIndex((p) => p.slug === slug);
        if (idx === -1) {
          const isImmutable =
            BLOG_POSTS.some((p) => p.slug === slug) || dailyBlogs.some((p) => p.slug === slug);
          if (isImmutable) {
            return {
              status: 403 as const,
              body: { error: 'Built-in and automated daily blog posts are read-only.' },
            };
          }
          return { status: 404 as const, body: { error: 'Custom blog post not found.' } };
        }

        const nextPosts = [...customBlogs];
        nextPosts[idx] = validated.post;
        await saveCustomBlogsToDisk(nextPosts);

        return {
          status: 200 as const,
          body: {
            updated: true,
            url: `${deps.resolveOrigin(req)}/blog/${encodeURIComponent(slug)}`,
            post: { ...validated.post, _source: 'custom', _writable: true },
          },
        };
      });

      res.status(result.status).json(result.body);
    } catch {
      res.status(500).json({ error: 'Failed to update blog post.' });
    }
  });

  router.delete('/blogs/:slug', requireApiKey('write'), async (req: Request, res: Response) => {
    const slug = (req.params.slug || '').trim().toLowerCase();
    if (!SLUG_PATTERN.test(slug)) {
      res.status(400).json({ error: 'Invalid blog slug format.' });
      return;
    }

    try {
      const result = await enqueueWrite(async () => {
        const [customBlogs, dailyBlogs] = await Promise.all([
          loadCustomBlogsFromDisk(),
          deps.loadDailyBlogs(),
        ]);

        const idx = customBlogs.findIndex((p) => p.slug === slug);
        if (idx === -1) {
          const isImmutable =
            BLOG_POSTS.some((p) => p.slug === slug) || dailyBlogs.some((p) => p.slug === slug);
          if (isImmutable) {
            return {
              status: 403 as const,
              body: { error: 'Built-in and automated daily blog posts cannot be deleted.' },
            };
          }
          return { status: 404 as const, body: { error: 'Custom blog post not found.' } };
        }

        const nextPosts = customBlogs.filter((p) => p.slug !== slug);
        await saveCustomBlogsToDisk(nextPosts);
        return {
          status: 200 as const,
          body: { deleted: true, slug },
        };
      });

      res.status(result.status).json(result.body);
    } catch {
      res.status(500).json({ error: 'Failed to delete blog post.' });
    }
  });

  router.get('/site-settings', requireApiKey('read'), async (_req: Request, res: Response) => {
    const settings = await loadSiteSettingsFromDisk();
    res.status(200).json({ settings });
  });

  router.patch('/site-settings', requireApiKey('write'), async (req: Request, res: Response) => {
    try {
      const result = await enqueueWrite(async () => {
        const current = await loadSiteSettingsFromDisk();
        const validated = validateSiteSettingsPatch(req.body, current);
        if (!validated.ok) {
          return { status: 400 as const, body: { error: validated.error } };
        }
        await saveSiteSettingsToDisk(validated.next);
        return { status: 200 as const, body: { updated: true, settings: validated.next } };
      });
      res.status(result.status).json(result.body);
    } catch {
      res.status(500).json({ error: 'Failed to save site settings.' });
    }
  });

  router.get('/news', requireApiKey('read'), async (req: Request, res: Response) => {
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(50, Math.floor(rawLimit)) : 25;
    try {
      const payload = await deps.fetchNews(false);
      res.status(200).json({
        updatedAt: payload.updatedAt,
        total: payload.items.length,
        items: payload.items.slice(0, limit),
      });
    } catch {
      res.status(502).json({ error: 'Failed to load aggregated news feed.' });
    }
  });

  return router;
}
