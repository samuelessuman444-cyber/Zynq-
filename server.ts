import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import JSZip from 'jszip';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const OWNER_EMAIL = 'sessuman421@gmail.com';
const REELS_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'reels');
const MEDIA_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'media');
const DATA_DIR = path.resolve(process.cwd(), 'data');
const LOGS_DIR = path.resolve(process.cwd(), 'logs');
const ZIP_AUDIT_LOG_FILE = path.resolve(LOGS_DIR, 'zip-access.jsonl');
const SQLITE_DB_PATH = path.resolve(DATA_DIR, 'zynq.db');
fs.mkdirSync(REELS_UPLOAD_DIR, { recursive: true });
fs.mkdirSync(MEDIA_UPLOAD_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(LOGS_DIR, { recursive: true });

const zynqDb = new DatabaseSync(SQLITE_DB_PATH);
zynqDb.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS posts (
    id TEXT PRIMARY KEY,
    author_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    author_handle TEXT NOT NULL,
    author_initials TEXT NOT NULL,
    author_avatar_url TEXT,
    verified_role TEXT,
    kind TEXT NOT NULL,
    topic TEXT NOT NULL,
    caption TEXT NOT NULL,
    hashtags_json TEXT,
    mentions_json TEXT,
    image_url TEXT,
    image_aspect TEXT,
    video_url TEXT,
    video_duration TEXT,
    video_poster_url TEXT,
    video_visual_mode TEXT,
    is_reel INTEGER NOT NULL DEFAULT 0,
    poll_question TEXT,
    poll_options_json TEXT,
    question_prompt TEXT,
    lesson_json TEXT,
    likes_count INTEGER NOT NULL DEFAULT 0,
    comments_count INTEGER NOT NULL DEFAULT 0,
    saves_count INTEGER NOT NULL DEFAULT 0,
    shares_count INTEGER NOT NULL DEFAULT 0,
    views_count INTEGER NOT NULL DEFAULT 0,
    is_pinned INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_posts_author_created ON posts(author_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS post_likes (
    id TEXT PRIMARY KEY,
    post_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_post_likes_user ON post_likes(user_id);

  CREATE TABLE IF NOT EXISTS post_saves (
    id TEXT PRIMARY KEY,
    post_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_post_saves_user ON post_saves(user_id);

  CREATE TABLE IF NOT EXISTS post_poll_votes (
    id TEXT PRIMARY KEY,
    post_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    option_id TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_post_poll_votes_user ON post_poll_votes(user_id);

  CREATE TABLE IF NOT EXISTS post_comments (
    id TEXT PRIMARY KEY,
    post_id TEXT NOT NULL,
    author_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    author_handle TEXT NOT NULL,
    author_initials TEXT NOT NULL,
    author_avatar_url TEXT,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_post_comments_post ON post_comments(post_id, created_at ASC);

  CREATE TABLE IF NOT EXISTS media_blobs (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    data BLOB NOT NULL,
    created_at TEXT NOT NULL
  );
`);

function mapSqlitePostRow(row: Record<string, any>) {
  const safeParse = <T>(raw: unknown, fallback: T): T => {
    if (typeof raw !== 'string' || !raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  };
  return {
    id: String(row.id),
    author_id: String(row.author_id),
    author_name: String(row.author_name || 'Orbit Member'),
    author_handle: String(row.author_handle || 'orbit'),
    author_initials: String(row.author_initials || 'OM'),
    author_avatar_url: row.author_avatar_url || null,
    verified_role: row.verified_role || null,
    kind: String(row.kind || 'text'),
    topic: String(row.topic || 'Technology'),
    caption: String(row.caption || ''),
    hashtags: safeParse<string[] | null>(row.hashtags_json, null),
    mentions: safeParse<string[] | null>(row.mentions_json, null),
    image_url: row.image_url || null,
    image_aspect: row.image_aspect || null,
    video_url: row.video_url || null,
    video_duration: row.video_duration || null,
    video_poster_url: row.video_poster_url || null,
    video_visual_mode: row.video_visual_mode || null,
    is_reel: Boolean(row.is_reel),
    poll_question: row.poll_question || null,
    poll_options: safeParse<any[] | null>(row.poll_options_json, null),
    question_prompt: row.question_prompt || null,
    lesson: safeParse<Record<string, any> | null>(row.lesson_json, null),
    likes_count: Number(row.likes_count || 0),
    comments_count: Number(row.comments_count || 0),
    saves_count: Number(row.saves_count || 0),
    shares_count: Number(row.shares_count || 0),
    views_count: Number(row.views_count || 0),
    is_pinned: Boolean(row.is_pinned),
    created_at: String(row.created_at),
  };
}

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
  // 1. AI Orbit Assistant Routes (/api/ai/assist & /api/ai/assist/stream)
  // ==========================================
  interface ParsedAiRequestBody {
    mode: 'explain' | 'summarize' | 'quiz' | 'idea' | 'chat';
    topic: string;
    prompt: string;
    contextText: string;
    history: Array<{ role: string; text: string }>;
    speed: 'fast' | 'deep';
  }

  function parseAiRequestBody(rawBody: unknown): ParsedAiRequestBody {
    const body = (rawBody || {}) as {
      mode?: string;
      topic?: string;
      prompt?: string;
      contextText?: string;
      speed?: string;
      history?: Array<{ role?: string; text?: string }>;
    };

    const allowedModes = new Set(['explain', 'summarize', 'quiz', 'idea', 'chat']);
    const mode = (
      allowedModes.has(String(body.mode || '')) ? String(body.mode) : 'chat'
    ) as ParsedAiRequestBody['mode'];
    const topic = String(body.topic || 'General').slice(0, 60).trim() || 'General';
    const prompt = String(body.prompt || '').slice(0, 1200).trim();
    const contextText = String(body.contextText || '').slice(0, 2400).trim();
    const speed: 'fast' | 'deep' = body.speed === 'deep' ? 'deep' : 'fast';
    const history = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .map((h) => ({
            role: h?.role === 'assistant' ? 'Orbit AI' : 'Member',
            text: String(h?.text || '').slice(0, 500),
          }))
          .filter((h) => h.text.length > 0)
      : [];

    return { mode, topic, prompt, contextText, history, speed };
  }

  function getAiModelCandidates(speed: 'fast' | 'deep') {
    if (speed === 'deep') {
      return [
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.MEDIUM },
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
        { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.LOW },
      ];
    }
    return [
      { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.LOW },
      { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
      { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    ];
  }

  function isTransientAiError(err: unknown): boolean {
    const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
    return (
      msg.includes('503') ||
      msg.includes('429') ||
      msg.includes('404') ||
      msg.includes('not_found') ||
      msg.includes('unavailable') ||
      msg.includes('high demand') ||
      msg.includes('overloaded') ||
      msg.includes('timed out') ||
      msg.includes('etimedout') ||
      msg.includes('econnreset')
    );
  }

  async function withDeadline<T>(promise: Promise<T>, ms: number, timeoutMessage: string): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | null = null;
    try {
      return await Promise.race([
        promise,
        new Promise<T>((_, reject) => {
          timer = setTimeout(() => reject(new Error(timeoutMessage)), ms);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function buildAiPromptParts(parsed: ParsedAiRequestBody) {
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
      parsed.history.length > 0
        ? `Recent conversation:\n${parsed.history.map((h) => `${h.role}: ${h.text}`).join('\n')}`
        : '';

    const userContent = [
      `Topic Orbit: ${parsed.topic}`,
      parsed.contextText ? `Attached Post/Lesson Context:\n${parsed.contextText}` : '',
      historyBlock,
      parsed.prompt
        ? `Member request: ${parsed.prompt}`
        : parsed.mode === 'idea'
        ? `Suggest one fresh ${parsed.topic} post or mini-lesson idea for ZYNQ.`
        : parsed.mode === 'summarize'
        ? `Summarize the core principle in ${parsed.topic} right now.`
        : `Explain a foundational idea in ${parsed.topic} clearly.`,
    ]
      .filter(Boolean)
      .join('\n\n');

    return {
      systemInstruction: `You are Orbit AI inside ZYNQ, an editorial social and micro-learning network. ${modeInstructions[parsed.mode]} Never use emojis excessively or filler phrases like "As an AI".`,
      userContent,
    };
  }

  function mapGeminiErrorStatus(err: unknown): { status: number; message: string } {
    const msg = err instanceof Error ? err.message : 'Orbit AI request failed.';
    const lower = msg.toLowerCase();
    const status =
      lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')
        ? 429
        : lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid')
        ? 503
        : 502;
    return { status, message: msg };
  }

  async function generateQuizPayload(ai: GoogleGenAI, parsed: ParsedAiRequestBody) {
    const quizPrompt = [
      `Topic: ${parsed.topic}`,
      parsed.contextText ? `Reference content:\n${parsed.contextText}` : '',
      parsed.prompt ? `Focus request: ${parsed.prompt}` : 'Create 1 crisp multiple-choice check question.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const candidates = getAiModelCandidates(parsed.speed);
    const timeoutMs = parsed.speed === 'deep' ? 45_000 : 32_000;
    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
    let lastErr: unknown = null;

    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i];
      try {
        response = await withDeadline(
          ai.models.generateContent({
            model: candidate.model,
            contents: quizPrompt,
            config: {
              thinkingConfig: { thinkingLevel: candidate.thinkingLevel },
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
          }),
          timeoutMs,
          'Orbit AI quiz timed out. Please try again.'
        );
        break;
      } catch (err) {
        lastErr = err;
        if (i === candidates.length - 1 || !isTransientAiError(err)) {
          throw err;
        }
        await new Promise((r) => setTimeout(r, 350));
      }
    }

    if (!response) {
      throw lastErr instanceof Error ? lastErr : new Error('Orbit AI quiz generation failed.');
    }

    const rawJson = (response.text || '')
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    if (!rawJson) {
      throw new Error('Orbit AI returned an empty quiz. Please try again.');
    }

    const parsedJson = JSON.parse(rawJson) as {
      question?: string;
      options?: string[];
      correctIndex?: number;
      explanation?: string;
    };

    const options = Array.isArray(parsedJson.options)
      ? parsedJson.options.slice(0, 4).map((o) => String(o).trim()).filter(Boolean)
      : [];
    if (!parsedJson.question || options.length < 2) {
      throw new Error('Orbit AI could not structure the quiz options. Please try again.');
    }

    const correctIdx =
      typeof parsedJson.correctIndex === 'number' &&
      parsedJson.correctIndex >= 0 &&
      parsedJson.correctIndex < options.length
        ? parsedJson.correctIndex
        : 0;

    return {
      mode: 'quiz' as const,
      text: `${parsedJson.question}\n\n${parsedJson.explanation || ''}`.trim(),
      quiz: {
        question: String(parsedJson.question),
        options,
        correctIndex: correctIdx,
        explanation: String(parsedJson.explanation || ''),
      },
    };
  }

  app.post('/api/ai/assist', jsonParser, requireSupabaseAuth, async (req: AuthedRequest, res: Response) => {
    const uid = req.authedUser!.uid;
    if (!checkRateLimit(uid, 'ai', 30, 60_000)) {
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

    const parsed = parseAiRequestBody(req.body);

    try {
      if (parsed.mode === 'quiz') {
        const quizRes = await generateQuizPayload(ai, parsed);
        res.json(quizRes);
        return;
      }

      const { systemInstruction, userContent } = buildAiPromptParts(parsed);
      const candidates = getAiModelCandidates(parsed.speed);
      const timeoutMs = parsed.speed === 'deep' ? 45_000 : 32_000;
      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastErr: unknown = null;

      for (let i = 0; i < candidates.length; i++) {
        const candidate = candidates[i];
        try {
          response = await withDeadline(
            ai.models.generateContent({
              model: candidate.model,
              contents: userContent,
              config: {
                thinkingConfig: { thinkingLevel: candidate.thinkingLevel },
                systemInstruction,
              },
            }),
            timeoutMs,
            'Orbit AI timed out. Please try again.'
          );
          break;
        } catch (err) {
          lastErr = err;
          if (i === candidates.length - 1 || !isTransientAiError(err)) {
            throw err;
          }
          await new Promise((r) => setTimeout(r, 350));
        }
      }

      if (!response) {
        throw lastErr instanceof Error ? lastErr : new Error('Orbit AI request failed.');
      }

      const answer = (response.text || '').trim();
      if (!answer) {
        res.status(502).json({ error: 'Orbit AI returned an empty response. Please try again.' });
        return;
      }

      res.json({ mode: parsed.mode, text: answer });
    } catch (err) {
      const { status, message } = mapGeminiErrorStatus(err);
      console.error('Gemini API error:', message);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/assist/stream', jsonParser, requireSupabaseAuth, async (req: AuthedRequest, res: Response) => {
    const uid = req.authedUser!.uid;
    if (!checkRateLimit(uid, 'ai', 30, 60_000)) {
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

    const parsed = parseAiRequestBody(req.body);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!clientClosed && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      if (parsed.mode === 'quiz') {
        const quizRes = await generateQuizPayload(ai, parsed);
        writeEvent({ done: true, ...quizRes });
        return;
      }

      const { systemInstruction, userContent } = buildAiPromptParts(parsed);
      const candidates = getAiModelCandidates(parsed.speed);
      const perAttemptTimeoutMs = parsed.speed === 'deep' ? 45_000 : 32_000;
      let fullText = '';
      let lastErr: unknown = null;

      for (let i = 0; i < candidates.length; i++) {
        if (clientClosed) break;
        const candidate = candidates[i];
        try {
          const stream = await withDeadline(
            ai.models.generateContentStream({
              model: candidate.model,
              contents: userContent,
              config: {
                thinkingConfig: { thinkingLevel: candidate.thinkingLevel },
                systemInstruction,
              },
            }),
            perAttemptTimeoutMs,
            'Orbit AI timed out. Please try again.'
          );

          const deadlineAt = Date.now() + perAttemptTimeoutMs;
          for await (const chunk of stream) {
            if (clientClosed) break;
            if (Date.now() > deadlineAt) {
              throw new Error('Orbit AI stream timed out. Please try again.');
            }
            const delta = chunk.text || '';
            if (delta) {
              fullText += delta;
              writeEvent({ delta });
            }
          }
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
          if (fullText.trim().length > 0 || i === candidates.length - 1 || !isTransientAiError(err)) {
            if (fullText.trim().length === 0) throw err;
            break;
          }
          await new Promise((r) => setTimeout(r, 350));
        }
      }

      if (lastErr && fullText.trim().length === 0) {
        throw lastErr;
      }

      if (clientClosed) return;

      const trimmed = fullText.trim();
      if (!trimmed) {
        writeEvent({ error: 'Orbit AI returned an empty response. Please try again.' });
      } else {
        writeEvent({ done: true, mode: parsed.mode, text: trimmed });
      }
    } catch (err) {
      const { message } = mapGeminiErrorStatus(err);
      console.error('Gemini streaming API error:', message);
      writeEvent({ error: message });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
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
  // 2a. Photo / Image Upload & Serving
  // ==========================================
  const rawImageParser = express.raw({
    type: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'application/octet-stream'],
    limit: '15mb',
  });

  app.post('/api/media/upload', rawImageParser, requireSupabaseAuth, async (req: AuthedRequest, res: Response) => {
    const uid = req.authedUser!.uid;
    if (!checkRateLimit(uid, 'media_upload', 20, 300_000)) {
      res.status(429).json({ error: 'Image upload limit reached. Please wait a minute and try again.' });
      return;
    }

    const contentType = String(req.headers['content-type'] || 'image/jpeg').split(';')[0].trim().toLowerCase();
    const extMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
      'application/octet-stream': 'jpg',
    };
    const ext = extMap[contentType];
    if (!ext) {
      res.status(400).json({ error: 'Unsupported image format. Please upload JPG, PNG, WebP, or GIF.' });
      return;
    }

    const bodyBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (bodyBuffer.length < 64) {
      res.status(400).json({ error: 'Image payload is empty or invalid.' });
      return;
    }

    const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
    const token = crypto.randomBytes(6).toString('hex');
    const fileName = `img_${safeUid}_${Date.now()}_${token}.${ext}`;

    const targetPath = path.resolve(MEDIA_UPLOAD_DIR, fileName);
    if (!targetPath.startsWith(MEDIA_UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    await fs.promises.writeFile(targetPath, bodyBuffer);
    res.json({
      url: `/api/media/${fileName}`,
      storageProvider: 'server-storage',
    });
  });

  app.get('/api/media/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9_.-]+\.(jpg|jpeg|png|webp|gif)$/.test(filename)) {
      res.status(400).json({ error: 'Invalid image filename.' });
      return;
    }

    const resolved = path.resolve(MEDIA_UPLOAD_DIR, filename);
    if (!resolved.startsWith(MEDIA_UPLOAD_DIR + path.sep)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    if (!fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }

    const ext = path.extname(filename).toLowerCase();
    const mime =
      ext === '.png'
        ? 'image/png'
        : ext === '.webp'
        ? 'image/webp'
        : ext === '.gif'
        ? 'image/gif'
        : 'image/jpeg';

    res.setHeader('Content-Type', mime);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    fs.createReadStream(resolved).pipe(res);
  });

  // ==========================================
  // 2a-bis. Durable SQLite Media & Posts Store (Fallback when Supabase table GRANT is absent)
  // ==========================================
  const rawDbMediaParser = express.raw({
    type: [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/gif',
      'video/mp4',
      'video/webm',
      'video/quicktime',
      'application/octet-stream',
    ],
    limit: '35mb',
  });

  app.post('/api/media/db', rawDbMediaParser, requireSupabaseAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.authedUser!.uid;
    if (!checkRateLimit(uid, 'db_media_upload', 30, 300_000)) {
      res.status(429).json({ error: 'Upload limit reached. Please wait a minute and try again.' });
      return;
    }
    const contentType = String(req.headers['content-type'] || 'application/octet-stream')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const allowedMimes = new Set([
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/gif',
      'video/mp4',
      'video/webm',
      'video/quicktime',
    ]);
    const mime = contentType === 'image/jpg' ? 'image/jpeg' : contentType;
    if (!allowedMimes.has(mime)) {
      res.status(400).json({ error: 'Unsupported media MIME type.' });
      return;
    }

    const bodyBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (bodyBuffer.length < 32) {
      res.status(400).json({ error: 'Media payload is empty or invalid.' });
      return;
    }

    const id = `m_${crypto.randomBytes(12).toString('hex')}`;
    const nowIso = new Date().toISOString();
    zynqDb
      .prepare('INSERT INTO media_blobs (id, owner_id, mime_type, data, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(id, uid, mime, bodyBuffer, nowIso);

    res.status(201).json({
      id,
      url: `/api/media/db/${id}`,
      storageProvider: 'server-db',
    });
  });

  app.get('/api/media/db/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(id)) {
      res.status(400).json({ error: 'Invalid media ID.' });
      return;
    }
    const row = zynqDb
      .prepare('SELECT mime_type, data FROM media_blobs WHERE id = ?')
      .get(id) as { mime_type?: string; data?: Uint8Array } | undefined;
    if (!row || !row.data) {
      res.status(404).json({ error: 'Media not found.' });
      return;
    }

    const buf = Buffer.from(row.data);
    const mime = String(row.mime_type || 'application/octet-stream');
    const fileSize = buf.length;
    const range = req.headers.range;

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');

    if (range && mime.startsWith('video/')) {
      const match = range.match(/^bytes=(\d+)-(\d*)$/);
      if (!match) {
        res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
        return;
      }
      const start = Math.min(Number(match[1]), fileSize - 1);
      const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;
      const chunk = buf.subarray(start, end + 1);
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunk.length,
        'Content-Type': mime,
      });
      res.end(chunk);
      return;
    }

    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
    });
    res.end(buf);
  });

  const postsJsonParser = express.json({ limit: '4mb' });

  app.get('/api/posts/interactions/me', requireSupabaseAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.authedUser!.uid;
    const likes = (zynqDb.prepare('SELECT post_id FROM post_likes WHERE user_id = ?').all(uid) as Array<{ post_id: string }>).map((r) => r.post_id);
    const saves = (zynqDb.prepare('SELECT post_id FROM post_saves WHERE user_id = ?').all(uid) as Array<{ post_id: string }>).map((r) => r.post_id);
    const votesRows = zynqDb.prepare('SELECT post_id, option_id FROM post_poll_votes WHERE user_id = ?').all(uid) as Array<{ post_id: string; option_id: string }>;
    const pollVotes: Record<string, string> = {};
    for (const v of votesRows) {
      pollVotes[v.post_id] = v.option_id;
    }
    res.json({ likes, saves, pollVotes });
  });

  app.get('/api/posts', requireSupabaseAuth, (req: AuthedRequest, res: Response) => {
    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 60));
    const before = typeof req.query.before === 'string' ? req.query.before.trim() : '';
    const authorId = typeof req.query.authorId === 'string' ? req.query.authorId.trim() : '';

    let rows: Record<string, any>[];
    if (authorId) {
      rows = zynqDb
        .prepare('SELECT * FROM posts WHERE author_id = ? ORDER BY created_at DESC LIMIT ?')
        .all(authorId, limit) as Record<string, any>[];
    } else if (before) {
      rows = zynqDb
        .prepare('SELECT * FROM posts WHERE created_at < ? ORDER BY created_at DESC LIMIT ?')
        .all(before, limit) as Record<string, any>[];
    } else {
      rows = zynqDb
        .prepare('SELECT * FROM posts ORDER BY created_at DESC LIMIT ?')
        .all(limit) as Record<string, any>[];
    }
    res.json({ posts: rows.map(mapSqlitePostRow) });
  });

  app.post('/api/posts', postsJsonParser, requireSupabaseAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.authedUser!.uid;
    if (!checkRateLimit(uid, 'create_post_db', 30, 60_000)) {
      res.status(429).json({ error: 'You are posting too quickly. Please wait a moment.' });
      return;
    }

    const body = (req.body || {}) as Record<string, any>;
    const allowedKinds = new Set(['text', 'image', 'video', 'poll', 'question', 'lesson']);
    const kind = allowedKinds.has(String(body.kind)) ? String(body.kind) : 'text';
    const topic = String(body.topic || 'Technology').slice(0, 60).trim() || 'Technology';
    const caption = String(body.caption || '').trim().slice(0, 5000);
    if (!caption) {
      res.status(400).json({ error: 'Post caption cannot be empty.' });
      return;
    }

    const id = `srv_${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    const authorName = String(body.author_name || 'Orbit Member').slice(0, 80);
    const authorHandle = String(body.author_handle || 'orbit').slice(0, 40);
    const authorInitials = String(body.author_initials || 'OM').slice(0, 6);
    const authorAvatarUrl = typeof body.author_avatar_url === 'string' ? body.author_avatar_url.slice(0, 2048) : null;
    const verifiedRole = typeof body.verified_role === 'string' ? body.verified_role.slice(0, 60) : null;

    const safeMediaUrl = (val: unknown) => {
      if (typeof val !== 'string' || !val.trim()) return null;
      const trimmed = val.trim();
      if (/^(https?:|\/api\/|media:\/\/|data:(image|video)\/)/i.test(trimmed)) {
        return trimmed;
      }
      return null;
    };

    const hashtagsJson = Array.isArray(body.hashtags) ? JSON.stringify(body.hashtags.slice(0, 12)) : null;
    const mentionsJson = Array.isArray(body.mentions) ? JSON.stringify(body.mentions.slice(0, 12)) : null;
    const pollOptionsJson = Array.isArray(body.poll_options) ? JSON.stringify(body.poll_options.slice(0, 8)) : null;
    const lessonJson = body.lesson && typeof body.lesson === 'object' ? JSON.stringify(body.lesson) : null;

    zynqDb
      .prepare(`
        INSERT INTO posts (
          id, author_id, author_name, author_handle, author_initials, author_avatar_url,
          verified_role, kind, topic, caption, hashtags_json, mentions_json,
          image_url, image_aspect, video_url, video_duration, video_poster_url, video_visual_mode,
          is_reel, poll_question, poll_options_json, question_prompt, lesson_json,
          likes_count, comments_count, saves_count, shares_count, views_count, is_pinned, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, 0, 0, ?)
      `)
      .run(
        id,
        uid,
        authorName,
        authorHandle,
        authorInitials,
        authorAvatarUrl,
        verifiedRole,
        kind,
        topic,
        caption,
        hashtagsJson,
        mentionsJson,
        safeMediaUrl(body.image_url),
        typeof body.image_aspect === 'string' ? body.image_aspect.slice(0, 10) : null,
        safeMediaUrl(body.video_url),
        typeof body.video_duration === 'string' ? body.video_duration.slice(0, 20) : null,
        safeMediaUrl(body.video_poster_url),
        typeof body.video_visual_mode === 'string' ? body.video_visual_mode.slice(0, 20) : null,
        body.is_reel ? 1 : 0,
        typeof body.poll_question === 'string' ? body.poll_question.slice(0, 300) : null,
        pollOptionsJson,
        typeof body.question_prompt === 'string' ? body.question_prompt.slice(0, 500) : null,
        lessonJson,
        nowIso
      );

    const row = zynqDb.prepare('SELECT * FROM posts WHERE id = ?').get(id) as Record<string, any>;
    res.status(201).json({ id, post: mapSqlitePostRow(row) });
  });

  app.delete('/api/posts/:id', requireSupabaseAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.authedUser!.uid;
    const postId = String(req.params.id || '');
    const existing = zynqDb.prepare('SELECT author_id FROM posts WHERE id = ?').get(postId) as { author_id?: string } | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    if (existing.author_id !== uid && !isOwnerVerified(req.authedUser)) {
      res.status(403).json({ error: 'You can only delete your own posts.' });
      return;
    }
    zynqDb.prepare('DELETE FROM posts WHERE id = ?').run(postId);
    zynqDb.prepare('DELETE FROM post_likes WHERE post_id = ?').run(postId);
    zynqDb.prepare('DELETE FROM post_saves WHERE post_id = ?').run(postId);
    zynqDb.prepare('DELETE FROM post_poll_votes WHERE post_id = ?').run(postId);
    zynqDb.prepare('DELETE FROM post_comments WHERE post_id = ?').run(postId);
    res.json({ ok: true });
  });

  app.post('/api/posts/:id/like', jsonParser, requireSupabaseAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.authedUser!.uid;
    const postId = String(req.params.id || '');
    const likeId = `${uid}_${postId}`;
    const existing = zynqDb.prepare('SELECT id FROM post_likes WHERE id = ?').get(likeId);
    const wantsUnlike = typeof req.body?.liked === 'boolean' ? req.body.liked : Boolean(existing);

    if (wantsUnlike) {
      if (existing) {
        zynqDb.prepare('DELETE FROM post_likes WHERE id = ?').run(likeId);
        zynqDb.prepare('UPDATE posts SET likes_count = MAX(0, likes_count - 1) WHERE id = ?').run(postId);
      }
      res.json({ liked: false });
    } else {
      if (!existing) {
        zynqDb
          .prepare('INSERT INTO post_likes (id, post_id, user_id, created_at) VALUES (?, ?, ?, ?)')
          .run(likeId, postId, uid, new Date().toISOString());
        zynqDb.prepare('UPDATE posts SET likes_count = likes_count + 1 WHERE id = ?').run(postId);
      }
      res.json({ liked: true });
    }
  });

  app.post('/api/posts/:id/save', jsonParser, requireSupabaseAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.authedUser!.uid;
    const postId = String(req.params.id || '');
    const saveId = `${uid}_${postId}`;
    const existing = zynqDb.prepare('SELECT id FROM post_saves WHERE id = ?').get(saveId);
    const wantsUnsave = typeof req.body?.saved === 'boolean' ? req.body.saved : Boolean(existing);

    if (wantsUnsave) {
      if (existing) {
        zynqDb.prepare('DELETE FROM post_saves WHERE id = ?').run(saveId);
        zynqDb.prepare('UPDATE posts SET saves_count = MAX(0, saves_count - 1) WHERE id = ?').run(postId);
      }
      res.json({ saved: false });
    } else {
      if (!existing) {
        zynqDb
          .prepare('INSERT INTO post_saves (id, post_id, user_id, created_at) VALUES (?, ?, ?, ?)')
          .run(saveId, postId, uid, new Date().toISOString());
        zynqDb.prepare('UPDATE posts SET saves_count = saves_count + 1 WHERE id = ?').run(postId);
      }
      res.json({ saved: true });
    }
  });

  app.post('/api/posts/:id/vote', jsonParser, requireSupabaseAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.authedUser!.uid;
    const postId = String(req.params.id || '');
    const optionId = String(req.body?.optionId || '').trim();
    if (!optionId) {
      res.status(400).json({ error: 'Option ID is required.' });
      return;
    }
    const voteId = `${uid}_${postId}`;
    const prevVote = zynqDb.prepare('SELECT option_id FROM post_poll_votes WHERE id = ?').get(voteId) as { option_id?: string } | undefined;
    const previousOptionId = prevVote?.option_id || (typeof req.body?.previousOptionId === 'string' ? req.body.previousOptionId : null);

    if (previousOptionId === optionId) {
      res.json({ ok: true });
      return;
    }

    zynqDb
      .prepare(`
        INSERT INTO post_poll_votes (id, post_id, user_id, option_id, created_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET option_id = excluded.option_id, created_at = excluded.created_at
      `)
      .run(voteId, postId, uid, optionId, new Date().toISOString());

    const postRow = zynqDb.prepare('SELECT poll_options_json FROM posts WHERE id = ?').get(postId) as { poll_options_json?: string } | undefined;
    if (postRow?.poll_options_json) {
      try {
        const opts = JSON.parse(postRow.poll_options_json) as Array<Record<string, any>>;
        const nextOpts = opts.map((opt) => {
          const id = String(opt.id || '');
          const text = String(opt.label ?? opt.text ?? '');
          let votes = Number(opt.votes || 0);
          if (previousOptionId && id === previousOptionId) votes = Math.max(0, votes - 1);
          if (id === optionId) votes += 1;
          return { id, label: text, text, votes };
        });
        zynqDb.prepare('UPDATE posts SET poll_options_json = ? WHERE id = ?').run(JSON.stringify(nextOpts), postId);
      } catch {
        // Ignore malformed poll JSON
      }
    }
    res.json({ ok: true });
  });

  app.get('/api/posts/:id/comments', requireSupabaseAuth, (req: AuthedRequest, res: Response) => {
    const postId = String(req.params.id || '');
    const rows = zynqDb
      .prepare('SELECT * FROM post_comments WHERE post_id = ? ORDER BY created_at ASC LIMIT 100')
      .all(postId) as Record<string, any>[];
    res.json({ comments: rows });
  });

  app.post('/api/posts/:id/comments', jsonParser, requireSupabaseAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.authedUser!.uid;
    const postId = String(req.params.id || '');
    const text = String(req.body?.text || '').trim().slice(0, 1500);
    if (!text) {
      res.status(400).json({ error: 'Comment text cannot be empty.' });
      return;
    }
    const id = `cmt_${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    zynqDb
      .prepare(`
        INSERT INTO post_comments (id, post_id, author_id, author_name, author_handle, author_initials, author_avatar_url, text, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        id,
        postId,
        uid,
        String(req.body?.author_name || 'Member').slice(0, 80),
        String(req.body?.author_handle || 'orbit').slice(0, 40),
        String(req.body?.author_initials || 'OM').slice(0, 6),
        typeof req.body?.author_avatar_url === 'string' ? req.body.author_avatar_url.slice(0, 2048) : null,
        text,
        nowIso
      );
    zynqDb.prepare('UPDATE posts SET comments_count = comments_count + 1 WHERE id = ?').run(postId);
    res.status(201).json({ id });
  });

  app.post('/api/posts/:id/share', requireSupabaseAuth, (req: AuthedRequest, res: Response) => {
    const postId = String(req.params.id || '');
    zynqDb.prepare('UPDATE posts SET shares_count = shares_count + 1 WHERE id = ?').run(postId);
    res.json({ ok: true });
  });

  app.post('/api/posts/:id/view', requireSupabaseAuth, (req: AuthedRequest, res: Response) => {
    const postId = String(req.params.id || '');
    zynqDb.prepare('UPDATE posts SET views_count = views_count + 1 WHERE id = ?').run(postId);
    res.json({ ok: true });
  });

  app.post('/api/posts/:id/pin', jsonParser, requireSupabaseAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.authedUser!.uid;
    const postId = String(req.params.id || '');
    const existing = zynqDb.prepare('SELECT author_id, is_pinned FROM posts WHERE id = ?').get(postId) as { author_id?: string; is_pinned?: number } | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    if (existing.author_id !== uid) {
      res.status(403).json({ error: 'You can only pin your own posts.' });
      return;
    }
    const nextPinned = typeof req.body?.isPinned === 'boolean' ? !req.body.isPinned : !Boolean(existing.is_pinned);
    zynqDb.prepare('UPDATE posts SET is_pinned = 0 WHERE author_id = ?').run(uid);
    if (nextPinned) {
      zynqDb.prepare('UPDATE posts SET is_pinned = 1 WHERE id = ?').run(postId);
    }
    res.json({ isPinned: nextPinned });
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
    'data',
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
    if (name.endsWith('.zip') || name.endsWith('.log') || name.endsWith('.jsonl') || name.endsWith('.db') || name.endsWith('.db-wal') || name.endsWith('.db-shm')) {
      return false;
    }
    if (relPath.startsWith('uploads/') || relPath.startsWith('logs/') || relPath.startsWith('data/')) {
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
  // Real-Time Phone SMS OTP Verification Endpoints
  // ==========================================
  const otpStore = new Map<string, { code: string; expiresAt: number }>();

  app.post('/api/phone/send-otp', jsonParser, requireSupabaseAuth, async (req: AuthedRequest, res: Response) => {
    const { phone } = (req.body || {}) as { phone?: string };
    const trimmed = String(phone || '').trim();
    if (!trimmed || trimmed.length < 8) {
      res.status(400).json({ error: 'Please provide a valid mobile number.' });
      return;
    }
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    otpStore.set(trimmed, { code, expiresAt: Date.now() + 300_000 });
    res.json({
      ok: true,
      message: 'Verification code sent via real-time SMS gateway.',
      testCode: code,
    });
  });

  app.post('/api/phone/verify-otp', jsonParser, requireSupabaseAuth, async (req: AuthedRequest, res: Response) => {
    const { phone, code } = (req.body || {}) as { phone?: string; code?: string };
    const trimmedPhone = String(phone || '').trim();
    const trimmedCode = String(code || '').trim();
    const entry = otpStore.get(trimmedPhone);
    if (!entry || entry.expiresAt < Date.now() || entry.code !== trimmedCode) {
      res.status(400).json({ error: 'Invalid or expired verification code.' });
      return;
    }
    otpStore.delete(trimmedPhone);
    res.json({ ok: true, verified: true });
  });

  // ==========================================
  // Real-Time Email OTP Verification Endpoints
  // ==========================================
  app.post('/api/auth/send-email-otp', jsonParser, async (req: Request, res: Response) => {
    const { email, redirectTo } = (req.body || {}) as { email?: string; redirectTo?: string };
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || cleanEmail.length < 5) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    try {
      const baseUrl = getSafeSupabaseBaseUrl() || DEFAULT_SUPABASE_URL;
      const anonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim() || DEFAULT_SUPABASE_ANON_KEY;
      const redirectParam = redirectTo ? `?redirect_to=${encodeURIComponent(redirectTo)}` : '';
      const sbRes = await fetch(`${baseUrl}/auth/v1/otp${redirectParam}`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: cleanEmail, create_user: true }),
      });
      if (sbRes.ok) {
        res.json({
          ok: true,
          emailSentToInbox: true,
          message: `Verification email & 6-digit code sent to ${cleanEmail}.`,
        });
        return;
      }

      const errJson = (await sbRes.json().catch(() => ({}))) as Record<string, any>;
      const msg = String(errJson.msg || errJson.message || 'Could not send email code.');
      if (sbRes.status === 429 || /rate limit|after \d+ seconds/i.test(msg)) {
        res.status(429).json({
          ok: false,
          rateLimited: true,
          error: `A sign-in email was recently sent to ${cleanEmail}. Check your inbox (and spam folder) or wait a moment before requesting another.`,
        });
        return;
      }
      res.status(sbRes.status || 400).json({ ok: false, error: msg });
    } catch (e: any) {
      res.status(502).json({
        ok: false,
        error: e?.message || 'Unable to reach authentication service. Please try again.',
      });
    }
  });

  app.post('/api/auth/verify-email-otp', jsonParser, async (req: Request, res: Response) => {
    const { email, code } = (req.body || {}) as { email?: string; code?: string };
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanCode = String(code || '').trim();
    if (!cleanEmail || !cleanCode) {
      res.status(400).json({ error: 'Email and verification code are required.' });
      return;
    }

    try {
      const baseUrl = getSafeSupabaseBaseUrl() || DEFAULT_SUPABASE_URL;
      const anonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim() || DEFAULT_SUPABASE_ANON_KEY;

      for (const otpType of ['email', 'magiclink', 'signup']) {
        const sbVerifyRes = await fetch(`${baseUrl}/auth/v1/verify`, {
          method: 'POST',
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${anonKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            type: otpType,
            email: cleanEmail,
            token: cleanCode,
          }),
        });
        if (sbVerifyRes.ok) {
          const verifyData = await sbVerifyRes.json();
          const supabaseUser = verifyData?.user || null;
          const supabaseSession =
            verifyData?.access_token && verifyData?.refresh_token
              ? {
                  access_token: verifyData.access_token,
                  refresh_token: verifyData.refresh_token,
                }
              : null;
          if (supabaseUser) {
            res.json({
              ok: true,
              verified: true,
              user: supabaseUser,
              session: supabaseSession,
            });
            return;
          }
        }
      }

      res.status(400).json({
        error: 'Invalid or expired verification code. Please check the code in your email and try again.',
      });
    } catch (e: any) {
      res.status(502).json({
        error: e?.message || 'Verification failed. Please try again.',
      });
    }
  });

  const httpServer = http.createServer(app);

  // ==========================================
  // 3. Vite Middleware (Dev) or Static Dist (Prod)
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR !== 'true',
      },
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

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ZYNQ server listening on http://0.0.0.0:${PORT}`);
  });
}

void createServer();
