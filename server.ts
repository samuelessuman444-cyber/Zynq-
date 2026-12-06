import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import JSZip from 'jszip';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const OWNER_EMAIL = 'sessuman421@gmail.com';
const REELS_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'reels');
const LOGS_DIR = path.resolve(process.cwd(), 'logs');
const ZIP_AUDIT_LOG_FILE = path.resolve(LOGS_DIR, 'zip-access.jsonl');
fs.mkdirSync(REELS_UPLOAD_DIR, { recursive: true });
fs.mkdirSync(LOGS_DIR, { recursive: true });

const DEFAULT_SUPABASE_URL = 'https://whnsvdacpoogcvdmshup.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_URetDF1ADqQsi665KH6dKQ_NlVhq4BD';

interface VerifiedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  expiresAt: number;
}

const tokenCache = new Map<string, VerifiedUser>();

async function verifySupabaseAccessToken(accessToken: string): Promise<VerifiedUser | null> {
  if (!accessToken || accessToken.length > 8192) return null;
  const cached = tokenCache.get(accessToken);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }

  const resolveServerSupabaseUrl = () => {
    for (const candidate of [process.env.SUPABASE_URL, process.env.VITE_SUPABASE_URL]) {
      const trimmed = candidate?.trim();
      if (!trimmed) continue;
      try {
        const parsed = new URL(trimmed);
        const host = parsed.hostname.toLowerCase();
        if (
          (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
          (host.endsWith('.supabase.co') || host.endsWith('.supabase.in') || host.includes('supabase'))
        ) {
          return parsed.origin;
        }
      } catch {
        // Ignore invalid URL
      }
    }
    return DEFAULT_SUPABASE_URL;
  };

  const supabaseUrl = resolveServerSupabaseUrl();
  const envServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const envAnonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim();
  const supabaseApiKey =
    (envServiceKey && (envServiceKey.startsWith('sb_secret_') || envServiceKey.startsWith('eyJ'))
      ? envServiceKey
      : undefined) ||
    (envAnonKey && (envAnonKey.startsWith('sb_publishable_') || envAnonKey.startsWith('eyJ'))
      ? envAnonKey
      : undefined) ||
    DEFAULT_SUPABASE_ANON_KEY;

  const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      apikey: supabaseApiKey,
    },
  });

  if (!res.ok) return null;
  const user = (await res.json()) as {
    id?: string;
    email?: string;
    email_confirmed_at?: string | null;
    confirmed_at?: string | null;
  };
  if (!user?.id) return null;

  const verified: VerifiedUser = {
    uid: user.id,
    email: user.email || '',
    emailVerified: Boolean(user.email_confirmed_at || user.confirmed_at || user.email),
    expiresAt: Date.now() + 60_000,
  };
  if (tokenCache.size > 500) {
    tokenCache.clear();
  }
  tokenCache.set(accessToken, verified);
  return verified;
}

interface AuthedRequest extends Request {
  authedUser?: VerifiedUser;
}

async function requireSupabaseAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const verified = await verifySupabaseAccessToken(match[1].trim());
    if (!verified) {
      res.status(401).json({ error: 'Invalid or expired session token.' });
      return;
    }
    req.authedUser = verified;
    next();
  } catch {
    res.status(401).json({ error: 'Authentication check failed.' });
  }
}

// Lightweight in-memory rate limiter for spam protection
const rateWindowMap = new Map<string, number[]>();
function checkRateLimit(uid: string, bucket: string, maxHits: number, windowMs: number): boolean {
  const key = `${bucket}:${uid}`;
  const now = Date.now();
  const recent = (rateWindowMap.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= maxHits) {
    rateWindowMap.set(key, recent);
    return false;
  }
  recent.push(now);
  rateWindowMap.set(key, recent);
  return true;
}

// Gemini client initialized server-side with required telemetry header
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getSafeSupabaseBaseUrl(): string | null {
  for (const candidate of [process.env.SUPABASE_URL, process.env.VITE_SUPABASE_URL]) {
    const raw = candidate?.trim();
    if (!raw) continue;
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') continue;
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host.startsWith('169.254.') ||
        host.startsWith('10.') ||
        host.startsWith('192.168.')
      ) {
        continue;
      }
      if (
        host.endsWith('.supabase.co') ||
        host.endsWith('.supabase.in') ||
        host.includes('supabase')
      ) {
        return parsed.origin;
      }
    } catch {
      // Ignore invalid URL
    }
  }
  return DEFAULT_SUPABASE_URL;
}

async function uploadToSupabaseStorage(
  buffer: Buffer,
  contentType: string,
  objectName: string
): Promise<string | null> {
  const baseUrl = getSafeSupabaseBaseUrl();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!baseUrl || !serviceKey) return null;

  const bucket = 'reels';
  // Ensure public bucket exists (ignore 409 already exists)
  await fetch(`${baseUrl}/storage/v1/bucket`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ id: bucket, name: bucket, public: true }),
  }).catch(() => {});

  const uploadRes = await fetch(
    `${baseUrl}/storage/v1/object/${bucket}/${encodeURIComponent(objectName)}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        'Content-Type': contentType,
        'x-upsert': 'true',
      },
      body: new Uint8Array(buffer),
    }
  );

  if (!uploadRes.ok) {
    const text = await uploadRes.text().catch(() => '');
    throw new Error(`Supabase storage upload failed (${uploadRes.status}): ${text.slice(0, 140)}`);
  }

  return `${baseUrl}/storage/v1/object/public/${bucket}/${encodeURIComponent(objectName)}`;
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');

  const jsonParser = express.json({ limit: '128kb' });

  // Health probe
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(getGeminiClient()),
      supabaseConfigured: Boolean(getSafeSupabaseBaseUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY),
    });
  });

  // Same-origin Supabase proxy fallback (prevents Safari/iOS "Load failed" cross-origin blocks)
  app.use(
    '/api/supabase-proxy',
    express.raw({ type: '*/*', limit: '25mb' }),
    async (req: Request, res: Response) => {
      const targetOrigin = getSafeSupabaseBaseUrl() || DEFAULT_SUPABASE_URL;
      const relUrl = req.url || '/';
      if (!relUrl.startsWith('/') || relUrl.startsWith('//') || relUrl.includes('..')) {
        res.status(400).json({ error: 'Invalid Supabase proxy path.' });
        return;
      }

      const targetUrl = `${targetOrigin}${relUrl}`;
      const forwardHeaders: Record<string, string> = {};
      const allowedHeaderNames = [
        'apikey',
        'authorization',
        'content-type',
        'accept',
        'prefer',
        'range',
        'x-client-info',
        'x-supabase-api-version',
        'x-upsert',
      ];
      for (const name of allowedHeaderNames) {
        const val = req.headers[name];
        if (typeof val === 'string' && val.length > 0) {
          forwardHeaders[name] = val;
        }
      }

      try {
        const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
        const bodyBuf =
          hasBody && Buffer.isBuffer(req.body) && req.body.length > 0
            ? new Uint8Array(req.body)
            : undefined;

        const upstream = await fetch(targetUrl, {
          method: req.method,
          headers: forwardHeaders,
          body: bodyBuf,
        });

        const resContentType = upstream.headers.get('content-type');
        if (resContentType) {
          res.setHeader('Content-Type', resContentType);
        }
        const contentRange = upstream.headers.get('content-range');
        if (contentRange) {
          res.setHeader('Content-Range', contentRange);
        }
        const arrayBuf = await upstream.arrayBuffer();
        res.status(upstream.status).send(Buffer.from(arrayBuf));
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        const cause =
          err instanceof Error && 'cause' in err && err.cause
            ? String(err.cause)
            : undefined;
        res.status(502).json({
          error: 'Supabase upstream proxy error',
          message,
          cause,
          targetOrigin,
        });
      }
    }
  );

  // ==========================================
  // 1. AI Orbit Assistant Route (/api/ai/assist)
  // ==========================================
  app.post('/api/ai/assist', jsonParser, requireSupabaseAuth, async (req: AuthedRequest, res: Response) => {
    const uid = req.authedUser!.uid;
    if (!checkRateLimit(uid, 'ai', 25, 60_000)) {
      res.status(429).json({ error: 'Too many Orbit AI requests. Wait a few seconds and try again.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Orbit AI requires a configured GEMINI_API_KEY in server Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as {
      mode?: string;
      topic?: string;
      prompt?: string;
      contextText?: string;
      history?: Array<{ role?: string; text?: string }>;
    };

    const allowedModes = new Set(['explain', 'summarize', 'quiz', 'idea', 'chat']);
    const mode = allowedModes.has(String(body.mode || ''))
      ? String(body.mode)
      : 'chat';
    const topic = String(body.topic || 'General').slice(0, 60).trim() || 'General';
    const prompt = String(body.prompt || '').slice(0, 1000).trim();
    const contextText = String(body.contextText || '').slice(0, 2200).trim();
    const history = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .map((h) => ({
            role: h?.role === 'assistant' ? 'Orbit AI' : 'Member',
            text: String(h?.text || '').slice(0, 500),
          }))
          .filter((h) => h.text.length > 0)
      : [];

    try {
      if (mode === 'quiz') {
        const quizPrompt = [
          `Topic: ${topic}`,
          contextText ? `Reference content:\n${contextText}` : '',
          prompt ? `Focus request: ${prompt}` : 'Create 1 crisp multiple-choice check question.',
        ]
          .filter(Boolean)
          .join('\n\n');

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: quizPrompt,
          config: {
            systemInstruction:
              'You are Orbit AI inside ZYNQ, a warm editorial social learning app. Return 1 sharp, accurate 4-option multiple-choice question with a concise 1-2 sentence explanation. Avoid fluff.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: ['question', 'options', 'correctIndex', 'explanation'],
            },
          },
        });

        const rawJson = (response.text || '')
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();

        if (!rawJson) {
          res.status(502).json({ error: 'Orbit AI returned an empty quiz. Please try again.' });
          return;
        }

        const parsed = JSON.parse(rawJson) as {
          question?: string;
          options?: string[];
          correctIndex?: number;
          explanation?: string;
        };

        const options = Array.isArray(parsed.options)
          ? parsed.options.slice(0, 4).map((o) => String(o).trim()).filter(Boolean)
          : [];
        if (!parsed.question || options.length < 2) {
          res.status(502).json({ error: 'Orbit AI could not structure the quiz options. Please try again.' });
          return;
        }

        const correctIdx =
          typeof parsed.correctIndex === 'number' &&
          parsed.correctIndex >= 0 &&
          parsed.correctIndex < options.length
            ? parsed.correctIndex
            : 0;

        res.json({
          mode: 'quiz',
          text: `${parsed.question}\n\n${parsed.explanation || ''}`.trim(),
          quiz: {
            question: String(parsed.question),
            options,
            correctIndex: correctIdx,
            explanation: String(parsed.explanation || ''),
          },
        });
        return;
      }

      const modeInstructions: Record<string, string> = {
        explain:
          'Explain the concept or post clearly in 3-4 short sentences or up to 3 clean bullet points. Be concrete and human, never robotic.',
        summarize:
          'Summarize the key insights into 2-4 crisp bullet points (max ~90 words total).',
        idea:
          'Generate 1 ready-to-publish post, poll, or mini-lesson draft tailored to the topic. Keep it natural, specific, and human (under 90 words). Return only the post draft text.',
        chat:
          'Answer the member directly in a warm, editorial, concise style (under 130 words). Use short paragraphs or 2-3 clean bullets when helpful.',
      };

      const historyBlock =
        history.length > 0
          ? `Recent conversation:\n${history.map((h) => `${h.role}: ${h.text}`).join('\n')}`
          : '';

      const userContent = [
        `Topic Orbit: ${topic}`,
        contextText ? `Attached Post/Lesson Context:\n${contextText}` : '',
        historyBlock,
        prompt
          ? `Member request: ${prompt}`
          : mode === 'idea'
          ? `Suggest one fresh ${topic} post or mini-lesson idea for ZYNQ.`
          : mode === 'summarize'
          ? `Summarize the core principle in ${topic} right now.`
          : `Explain a foundational idea in ${topic} clearly.`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userContent,
        config: {
          systemInstruction: `You are Orbit AI inside ZYNQ, an editorial social and micro-learning network. ${modeInstructions[mode]} Never use emojis excessively or filler phrases like "As an AI".`,
        },
      });

      const answer = (response.text || '').trim();
      if (!answer) {
        res.status(502).json({ error: 'Orbit AI returned an empty response. Please try again.' });
        return;
      }

      res.json({ mode, text: answer });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Orbit AI request failed.';
      console.error('Gemini API error:', msg);
      const lower = msg.toLowerCase();
      const status =
        lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')
          ? 429
          : lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid')
          ? 503
          : 502;
      res.status(status).json({ error: msg });
    }
  });

  // ==========================================
  // 2. Reel Video Upload & Range Streaming
  // ==========================================
  const rawVideoParser = express.raw({
    type: ['video/mp4', 'video/webm', 'video/quicktime', 'application/octet-stream'],
    limit: '35mb',
  });

  app.post('/api/reels/upload', rawVideoParser, requireSupabaseAuth, async (req: AuthedRequest, res: Response) => {
    const uid = req.authedUser!.uid;
    if (!checkRateLimit(uid, 'reel_upload', 8, 300_000)) {
      res.status(429).json({ error: 'Upload limit reached. Please wait a minute before uploading another reel.' });
      return;
    }

    const contentType = String(req.headers['content-type'] || 'video/mp4').split(';')[0].trim().toLowerCase();
    const extMap: Record<string, string> = {
      'video/mp4': 'mp4',
      'video/webm': 'webm',
      'video/quicktime': 'mov',
      'application/octet-stream': 'mp4',
    };
    const ext = extMap[contentType];
    if (!ext) {
      res.status(400).json({ error: 'Unsupported video format. Please upload MP4, WebM, or MOV.' });
      return;
    }

    const bodyBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (bodyBuffer.length < 1024) {
      res.status(400).json({ error: 'Video payload is empty or invalid.' });
      return;
    }

    const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
    const token = crypto.randomBytes(6).toString('hex');
    const fileName = `reel_${safeUid}_${Date.now()}_${token}.${ext}`;

    try {
      const supabaseUrl = await uploadToSupabaseStorage(
        bodyBuffer,
        contentType === 'application/octet-stream' ? 'video/mp4' : contentType,
        fileName
      );
      if (supabaseUrl) {
        res.json({ url: supabaseUrl, storageProvider: 'supabase' });
        return;
      }
    } catch (supErr) {
      console.warn('Supabase upload skipped/failed, falling back to server media storage:', supErr);
    }

    const targetPath = path.resolve(REELS_UPLOAD_DIR, fileName);
    if (!targetPath.startsWith(REELS_UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    await fs.promises.writeFile(targetPath, bodyBuffer);
    res.json({
      url: `/api/reels/media/${fileName}`,
      storageProvider: 'server-storage',
    });
  });

  app.get('/api/reels/media/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9_.-]+\.(mp4|webm|mov)$/.test(filename)) {
      res.status(400).json({ error: 'Invalid media filename.' });
      return;
    }

    const resolved = path.resolve(REELS_UPLOAD_DIR, filename);
    if (!resolved.startsWith(REELS_UPLOAD_DIR + path.sep)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    if (!fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Reel media not found.' });
      return;
    }

    const stat = fs.statSync(resolved);
    const fileSize = stat.size;
    const ext = path.extname(filename).toLowerCase();
    const mime =
      ext === '.webm' ? 'video/webm' : ext === '.mov' ? 'video/quicktime' : 'video/mp4';

    const range = req.headers.range;
    if (range) {
      const match = range.match(/^bytes=(\d+)-(\d*)$/);
      if (!match) {
        res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
        return;
      }
      const start = Math.min(Number(match[1]), fileSize - 1);
      const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;
      const chunkSize = end - start + 1;

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': mime,
        'Cache-Control': 'public, max-age=86400',
      });
      fs.createReadStream(resolved, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=86400',
    });
    fs.createReadStream(resolved).pipe(res);
  });

  // ==========================================
  // 2b. Owner-Only Protected Source Code ZIP & Audit Logs
  // ==========================================
  interface ZipAuditEntry {
    timestamp: string;
    email: string;
    uid: string;
    status: 'allowed' | 'denied' | 'rate_limited';
    reason: string;
  }

  function recordZipAuditLog(entry: ZipAuditEntry): void {
    try {
      fs.appendFileSync(ZIP_AUDIT_LOG_FILE, `${JSON.stringify(entry)}\n`, 'utf8');
    } catch (err) {
      console.warn('Could not append ZIP audit log:', err);
    }
  }

  function isOwnerVerified(user?: VerifiedUser): boolean {
    if (!user) return false;
    return user.email.toLowerCase() === OWNER_EMAIL && user.emailVerified === true;
  }

  const EXCLUDED_DIRS = new Set([
    'node_modules',
    '.git',
    'dist',
    'uploads',
    'logs',
    '.next',
    '.cache',
    '.aistudio',
  ]);

  function shouldIncludeProjectFile(relPath: string, name: string): boolean {
    if (name === '.DS_Store') return false;
    if (name === '.env' || (name.startsWith('.env.') && name !== '.env.example')) {
      return false;
    }
    if (name === 'firebase-applet-config.json' || name === 'DRAFT_firestore.rules') {
      return false;
    }
    if (name.endsWith('.zip') || name.endsWith('.log') || name.endsWith('.jsonl')) {
      return false;
    }
    if (relPath.startsWith('uploads/') || relPath.startsWith('logs/')) {
      return false;
    }
    return true;
  }

  function addDirectoryToZip(zip: JSZip, dirPath: string, rootDir: string): void {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (EXCLUDED_DIRS.has(entry.name)) continue;
        addDirectoryToZip(zip, path.join(dirPath, entry.name), rootDir);
      } else if (entry.isFile()) {
        const fullPath = path.join(dirPath, entry.name);
        const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
        if (!shouldIncludeProjectFile(relPath, entry.name)) continue;
        const data = fs.readFileSync(fullPath);
        zip.file(relPath, data);
      }
    }
  }

  app.get('/api/owner/zip-logs', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const verified = await verifySupabaseAccessToken(match[1].trim());
    if (!verified) {
      res.status(401).json({ error: 'Invalid or expired session token.' });
      return;
    }
    if (!isOwnerVerified(verified)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    try {
      if (!fs.existsSync(ZIP_AUDIT_LOG_FILE)) {
        res.json({ logs: [] });
        return;
      }
      const lines = fs
        .readFileSync(ZIP_AUDIT_LOG_FILE, 'utf8')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(-50)
        .reverse();
      const logs = lines.map((l) => JSON.parse(l) as ZipAuditEntry);
      res.json({ logs });
    } catch {
      res.json({ logs: [] });
    }
  });

  app.get('/api/owner/source-zip', async (req: Request, res: Response) => {
    const nowIso = new Date().toISOString();
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      recordZipAuditLog({
        timestamp: nowIso,
        email: 'unauthenticated',
        uid: 'none',
        status: 'denied',
        reason: 'Missing authorization token',
      });
      res.status(401).json({ error: 'Access denied. Authentication required.' });
      return;
    }

    const verified = await verifySupabaseAccessToken(match[1].trim());
    if (!verified) {
      recordZipAuditLog({
        timestamp: nowIso,
        email: 'invalid-token',
        uid: 'unknown',
        status: 'denied',
        reason: 'Invalid or expired token',
      });
      res.status(401).json({ error: 'Access denied. Invalid or expired session.' });
      return;
    }

    if (!isOwnerVerified(verified)) {
      recordZipAuditLog({
        timestamp: nowIso,
        email: verified.email || 'unknown',
        uid: verified.uid,
        status: 'denied',
        reason: verified.emailVerified
          ? 'Non-owner account attempted ZIP download'
          : 'Unverified email attempted ZIP download',
      });
      res.status(403).json({
        error: 'Access denied. Only the verified ZYNQ owner account may download source archives.',
      });
      return;
    }

    if (!checkRateLimit(verified.uid, 'owner_zip', 5, 300_000)) {
      recordZipAuditLog({
        timestamp: nowIso,
        email: verified.email,
        uid: verified.uid,
        status: 'rate_limited',
        reason: 'Owner ZIP download rate limit exceeded',
      });
      res.status(429).json({
        error: 'Rate limit reached for source archive exports. Please wait a few minutes.',
      });
      return;
    }

    try {
      const rootDir = process.cwd();
      const zip = new JSZip();
      addDirectoryToZip(zip, rootDir, rootDir);
      const buffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      recordZipAuditLog({
        timestamp: nowIso,
        email: verified.email,
        uid: verified.uid,
        status: 'allowed',
        reason: `Source archive exported (${buffer.length} bytes)`,
      });

      const stamp = nowIso.slice(0, 10);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="zynq-source-${stamp}.zip"`
      );
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(buffer);
    } catch (err) {
      console.error('Failed to generate owner ZIP:', err);
      res.status(500).json({ error: 'Could not generate source archive.' });
    }
  });

  // ==========================================
  // 3. Vite Middleware (Dev) or Static Dist (Prod)
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ZYNQ server listening on http://0.0.0.0:${PORT}`);
  });
}

void createServer();
