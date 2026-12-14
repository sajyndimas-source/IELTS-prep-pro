// Supabase Edge Function: Gemini API proxy.
// Keeps GEMINI_API_KEY server-side. Deploy with JWT verification ON.
// Secret required: GEMINI_API_KEY (Supabase Dashboard -> Edge Functions -> Secrets)

const ALLOWED_MODELS = new Set([
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-2.5-flash-preview-tts',
  'gemini-2.5-flash-native-audio-preview-09-2025',
]);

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
    return new Response(text, {
      status: res.status,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return json({ error: { message: String(e) } }, 502);
  }
});
