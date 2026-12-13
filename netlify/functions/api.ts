import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export const config = {
  path: '/api/*',
};

const DEFAULT_SUPABASE_URL = 'https://whnsvdacpoogcvdmshup.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_URetDF1ADqQsi665KH6dKQ_NlVhq4BD';

interface VerifiedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

interface ParsedAiRequestBody {
  mode: 'explain' | 'summarize' | 'quiz' | 'idea' | 'chat';
  topic: string;
  prompt: string;
  contextText: string;
  history: Array<{ role: string; text: string }>;
  speed: 'fast' | 'deep';
}

function getEnv(key: string): string | undefined {
  const netlifyGlobal = (
    globalThis as {
      Netlify?: { env?: { get?: (k: string) => string | undefined } };
      process?: { env?: Record<string, string | undefined> };
    }
  );
  return netlifyGlobal.Netlify?.env?.get?.(key) ?? netlifyGlobal.process?.env?.[key];
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function resolveSupabaseBaseUrl(): string {
  for (const candidate of [getEnv('SUPABASE_URL'), getEnv('VITE_SUPABASE_URL')]) {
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
      // ignore invalid URL
    }
  }
  return DEFAULT_SUPABASE_URL;
}

function resolveSupabaseApiKey(): string {
  const envServiceKey = getEnv('SUPABASE_SERVICE_ROLE_KEY')?.trim();
  if (envServiceKey && (envServiceKey.startsWith('sb_secret_') || envServiceKey.startsWith('eyJ'))) {
    return envServiceKey;
  }
  const envAnonKey = getEnv('VITE_SUPABASE_ANON_KEY')?.trim();
  if (envAnonKey && (envAnonKey.startsWith('sb_publishable_') || envAnonKey.startsWith('eyJ'))) {
    return envAnonKey;
  }
  return DEFAULT_SUPABASE_ANON_KEY;
}

async function verifySupabaseAccessToken(accessToken: string): Promise<VerifiedUser | null> {
  if (!accessToken || accessToken.length > 8192) return null;
  const supabaseUrl = resolveSupabaseBaseUrl();
  const supabaseApiKey = resolveSupabaseApiKey();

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

  return {
    uid: user.id,
    email: user.email || '',
    emailVerified: Boolean(user.email_confirmed_at || user.confirmed_at || user.email),
  };
}

async function requireSupabaseAuth(
  request: Request
): Promise<{ user?: VerifiedUser; errorResponse?: Response }> {
  try {
    const authHeader = request.headers.get('authorization') || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return { errorResponse: jsonResponse({ error: 'Authentication required.' }, 401) };
    }
    const verified = await verifySupabaseAccessToken(match[1].trim());
    if (!verified) {
      return { errorResponse: jsonResponse({ error: 'Invalid or expired session token.' }, 401) };
    }
    return { user: verified };
  } catch {
    return { errorResponse: jsonResponse({ error: 'Authentication check failed.' }, 401) };
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = getEnv('GEMINI_API_KEY')?.trim();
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
    if (timer !== null) clearTimeout(timer);
  }
}

function buildAiPromptParts(parsed: ParsedAiRequestBody) {
  const modeInstructions: Record<string, string> = {
    explain:
      'Explain the concept or post clearly in 3-4 short sentences or up to 3 clean bullet points. Be concrete and human, never robotic.',
    summarize: 'Summarize the key insights into 2-4 crisp bullet points (max ~90 words total).',
    idea: 'Generate 1 ready-to-publish post, poll, or mini-lesson draft tailored to the topic. Keep it natural, specific, and human (under 90 words). Return only the post draft text.',
    chat: 'Answer the member directly in a warm, editorial, concise style (under 130 words). Use short paragraphs or 2-3 clean bullets when helpful.',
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

async function handleSupabaseProxy(request: Request, url: URL): Promise<Response> {
  const targetOrigin = resolveSupabaseBaseUrl();
  const relPath = url.pathname.replace(/^\/api\/supabase-proxy/, '') || '/';
  if (!relPath.startsWith('/') || relPath.startsWith('//') || relPath.includes('..')) {
    return jsonResponse({ error: 'Invalid Supabase proxy path.' }, 400);
  }

  const targetUrl = `${targetOrigin}${relPath}${url.search}`;
  const forwardHeaders = new Headers();
  for (const name of [
    'apikey',
    'authorization',
    'content-type',
    'accept',
    'prefer',
    'range',
    'x-client-info',
    'x-supabase-api-version',
    'x-upsert',
  ]) {
    const val = request.headers.get(name);
    if (val) forwardHeaders.set(name, val);
  }

  try {
    const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers: forwardHeaders,
      body: hasBody ? await request.arrayBuffer() : undefined,
    });
    const outHeaders = new Headers();
    const ct = upstream.headers.get('content-type');
    if (ct) outHeaders.set('Content-Type', ct);
    const cr = upstream.headers.get('content-range');
    if (cr) outHeaders.set('Content-Range', cr);
    return new Response(upstream.body, {
      status: upstream.status,
      headers: outHeaders,
    });
  } catch (err) {
    return jsonResponse(
      {
        error: 'Supabase upstream proxy error',
        message: err instanceof Error ? err.message : String(err),
      },
      502
    );
  }
}

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (pathname === '/api/health' && request.method === 'GET') {
    return jsonResponse({
      ok: true,
      runtime: 'netlify-functions',
      aiConfigured: Boolean(getGeminiClient()),
      supabaseConfigured: Boolean(resolveSupabaseBaseUrl()),
    });
  }

  if (pathname.startsWith('/api/supabase-proxy')) {
    return handleSupabaseProxy(request, url);
  }

  if (pathname === '/api/ai/assist' && request.method === 'POST') {
    const auth = await requireSupabaseAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const ai = getGeminiClient();
    if (!ai) {
      return jsonResponse(
        { error: 'Orbit AI requires a configured GEMINI_API_KEY environment variable in Netlify.' },
        503
      );
    }

    const rawBody = await request.json().catch(() => ({}));
    const parsed = parseAiRequestBody(rawBody);

    try {
      if (parsed.mode === 'quiz') {
        const quizRes = await generateQuizPayload(ai, parsed);
        return jsonResponse(quizRes);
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
        return jsonResponse({ error: 'Orbit AI returned an empty response. Please try again.' }, 502);
      }

      return jsonResponse({ mode: parsed.mode, text: answer });
    } catch (err) {
      const { status, message } = mapGeminiErrorStatus(err);
      return jsonResponse({ error: message }, status);
    }
  }

  if (pathname === '/api/ai/assist/stream' && request.method === 'POST') {
    const auth = await requireSupabaseAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const ai = getGeminiClient();
    if (!ai) {
      return jsonResponse(
        { error: 'Orbit AI requires a configured GEMINI_API_KEY environment variable in Netlify.' },
        503
      );
    }

    const rawBody = await request.json().catch(() => ({}));
    const parsed = parseAiRequestBody(rawBody);
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const sendEvent = (payload: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        };

        try {
          if (parsed.mode === 'quiz') {
            const quizRes = await generateQuizPayload(ai, parsed);
            sendEvent({ done: true, ...quizRes });
            return;
          }

          const { systemInstruction, userContent } = buildAiPromptParts(parsed);
          const candidates = getAiModelCandidates(parsed.speed);
          const perAttemptTimeoutMs = parsed.speed === 'deep' ? 45_000 : 32_000;
          let fullText = '';
          let lastErr: unknown = null;

          for (let i = 0; i < candidates.length; i++) {
            const candidate = candidates[i];
            try {
              const aiStream = await withDeadline(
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
              for await (const chunk of aiStream) {
                if (Date.now() > deadlineAt) {
                  throw new Error('Orbit AI stream timed out. Please try again.');
                }
                const delta = chunk.text || '';
                if (delta) {
                  fullText += delta;
                  sendEvent({ delta });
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

          const trimmed = fullText.trim();
          if (!trimmed) {
            sendEvent({ error: 'Orbit AI returned an empty response. Please try again.' });
          } else {
            sendEvent({ done: true, mode: parsed.mode, text: trimmed });
          }
        } catch (err) {
          const { message } = mapGeminiErrorStatus(err);
          sendEvent({ error: message });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  }

  return jsonResponse({ error: `API route ${pathname} is not available on this host.` }, 404);
}
