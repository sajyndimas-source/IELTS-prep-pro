// Supabase Edge Function: WebSocket tunnel to Gemini Live API.
// Keeps GEMINI_API_KEY server-side. The browser sends the same JSON messages
// it would send to Google directly; this function only adds the API key.
//
// Deploy with JWT verification OFF (browser WebSocket cannot send headers),
// but require ?apikey=<SUPABASE_ANON_KEY> as a basic abuse check.
// Secret required: GEMINI_API_KEY

const UPSTREAM =
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';

Deno.serve((req) => {
  if (req.headers.get('Upgrade') !== 'websocket') {
    return new Response('Expected WebSocket upgrade', { status: 426 });
  }

  const url = new URL(req.url);
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  const provided = url.searchParams.get('apikey');
  if (!anon || provided !== anon) {
    return new Response('Forbidden', { status: 403 });
  }

  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) return new Response('Server misconfigured', { status: 500 });

  const { socket, response } = Deno.upgradeWebSocket(req);
  const upstream = new WebSocket(`${UPSTREAM}?key=${apiKey}`);

  socket.onmessage = (e) => {
    try {
      if (upstream.readyState === WebSocket.OPEN) upstream.send(e.data);
    } catch { /* ignore */ }
  };
  socket.onclose = () => { try { upstream.close(); } catch { /* ignore */ } };
  socket.onerror = () => { try { upstream.close(); } catch { /* ignore */ } };

  upstream.onmessage = (e) => {
    try {
      if (socket.readyState === WebSocket.OPEN) socket.send(e.data);
    } catch { /* ignore */ }
  };
  upstream.onclose = () => { try { socket.close(); } catch { /* ignore */ } };
  upstream.onerror = () => { try { socket.close(); } catch { /* ignore */ } };

  return response;
});
