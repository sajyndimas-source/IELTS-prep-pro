// Supabase Edge Function: Gemini API proxy with Groq fallback + cache.
// Keeps API keys server-side. Deploy with JWT verification ON.
// Secrets required: GEMINI_API_KEY, optional GROQ_API_KEY

const ALLOWED_MODELS = new Set([
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-2.5-flash-preview-tts',
  'gemini-2.5-flash-native-audio-preview-09-2025',
]);

// Gemini model -> Groq fallback model
const GROQ_MODEL_MAP: Record<string, string> = {
  'gemini-3.8-flash': 'llama-3.3-70b-versatile',
  'gemini-3.5-flash-lite': 'llama-3.1-8b-instant',
  'gemini-3.5-flash': 'llama-3.3-70b-versatile',
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

// Naive per-IP rate limit: 60 requests / minute (per isolate).
const hits = new Map<string, number[]>();
function rateOk(ip: string): boolean {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  if (arr.length >= 60) return false;
  arr.push(now);
  hits.set(ip, arr);
  return true;
}

// Simple response cache: identical requests within 10 min are free.
const cache = new Map<string, { at: number; body: string }>();
const CACHE_TTL = 10 * 60 * 1000;
const CACHE_MAX = 300;

function cacheGet(key: string): string | null {
  const e = cache.get(key);
  if (!e) return null;
  if (Date.now() - e.at > CACHE_TTL) { cache.delete(key); return null; }
  return e.body;
}
function cacheSet(key: string, body: string) {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
  cache.set(key, { at: Date.now(), body });
}

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Extract plain text from Gemini contents (array of Content or string)
function contentsToText(contents: any): string {
  if (typeof contents === 'string') return contents;
  const parts: string[] = [];
  for (const c of contents || []) {
    const ps = Array.isArray(c?.parts) ? c.parts : [c];
    for (const p of ps) if (p?.text) parts.push(p.text);
  }
  return parts.join('\n');
}

// Call Groq (OpenAI-compatible) and return a Gemini-shaped response.
async function groqFallback(model: string, contents: any, config: any): Promise<Response | null> {
  const groqKey = Deno.env.get('GROQ_API_KEY');
  const groqModel = GROQ_MODEL_MAP[model];
  if (!groqKey || !groqModel) return null;

  const messages: any[] = [];
  const sys = config?.systemInstruction;
  if (sys) messages.push({ role: 'system', content: typeof sys === 'string' ? sys : contentsToText(sys) });
  messages.push({ role: 'user', content: contentsToText(contents) });

  const wantsJson = config?.responseMimeType === 'application/json';
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${groqKey}` },
    body: JSON.stringify({
      model: groqModel,
      messages,
      temperature: 0.7,
      ...(wantsJson ? { response_format: { type: 'json_object' } } : {}),
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content || '';
  return json({
    candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }],
    usageMetadata: data?.usage || {},
    _fallback: 'groq',
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  if (!rateOk(ip)) return json({ error: { message: 'Rate limit exceeded' } }, 429);

  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) return json({ error: { message: 'Server misconfigured' } }, 500);

  let payload: any;
  try {
    payload = await req.json();
  } catch {
    return json({ error: { message: 'Invalid JSON' } }, 400);
  }

  const { model, contents, config } = payload || {};
  if (!model || !contents || typeof model !== 'string' || !ALLOWED_MODELS.has(model)) {
    return json({ error: { message: 'Model not allowed' } }, 400);
  }

  // Cache lookup (skip TTS/audio models — responses are huge)
  const cacheable = !model.includes('tts') && !model.includes('audio');
  const cacheKey = cacheable ? await sha256(JSON.stringify(payload)) : '';
  if (cacheKey) {
    const hit = cacheGet(cacheKey);
    if (hit) return new Response(hit, { status: 200, headers: { ...CORS, 'Content-Type': 'application/json', 'X-Cache': 'HIT' } });
  }

  const { systemInstruction, ...genConfig } = config || {};
  const generationConfig = Object.fromEntries(Object.entries(genConfig).filter(([, v]) => v !== undefined));

  const body: Record<string, unknown> = { contents };
  if (Object.keys(generationConfig).length) body.generationConfig = generationConfig;
  if (systemInstruction != null) {
    body.systemInstruction = typeof systemInstruction === 'string'
      ? { parts: [{ text: systemInstruction }] }
      : systemInstruction;
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body),
      }
    );
    const text = await res.text();

    // On Gemini failure -> try Groq fallback (text models only)
    if ((!res.ok || res.status >= 400) && cacheable) {
      const fb = await groqFallback(model, contents, config).catch(() => null);
      if (fb) {
        const fbText = await fb.text();
        if (cacheKey) cacheSet(cacheKey, fbText);
        return new Response(fbText, { status: 200, headers: { ...CORS, 'Content-Type': 'application/json', 'X-Fallback': 'groq' } });
      }
    }

    if (cacheKey && res.ok) cacheSet(cacheKey, text);
    return new Response(text, {
      status: res.status,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    if (cacheable) {
      const fb = await groqFallback(model, contents, config).catch(() => null);
      if (fb) return fb;
    }
    return json({ error: { message: String(e) } }, 502);
  }
});
