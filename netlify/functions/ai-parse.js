const { ANTHROPIC_API_URL, MODELS, anthropicHeaders } = require("../lib/config");
const { checkAuth } = require("../lib/auth-check");
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method not allowed' };
  }
  // ── Auth check — reject unauthenticated requests ──────────────────────────
  const auth = await checkAuth(event);
  if (auth.error) {
    // Log rejected requests too
    const ip = event.headers["x-forwarded-for"] || "unknown";
    console.warn(`[REJECTED ${new Date().toISOString()}] from ${ip}`);
    return auth.error;
  }
  // Log every invocation — visible in Netlify function logs
  const ip = event.headers["x-forwarded-for"] || event.headers["client-ip"] || "unknown";
  const ua = event.headers["user-agent"] || "unknown";
  console.log(`[${new Date().toISOString()}] ${event.httpMethod} from ${ip} | ${ua.slice(0,80)}`);


  try {
    const { prompt } = JSON.parse(event.body || '{}');
    if (!prompt) return { statusCode: 400, body: JSON.stringify({ error: 'Missing prompt' }) };

    const apiKey = process.env.ANTHROPIC_KEY;
    if (!apiKey) return { statusCode: 500, body: JSON.stringify({ error: 'ANTHROPIC_KEY not set' }) };

    const resp = await fetch(ANTHROPIC_API_URL, {
      method: 'POST',
      headers: anthropicHeaders(apiKey),
      // Haiku 5.5 thinks by default and thinking counts toward max_tokens,
      // so leave room for it; low effort keeps short extractions quick.
      body: JSON.stringify({
        model: MODELS.VOICE,
        max_tokens: 2048,
        output_config: { effort: 'low' },
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    const data = await resp.json();

    if (!resp.ok) {
      return { statusCode: 500, body: JSON.stringify({ error: data.error?.message || 'API error', status: resp.status }) };
    }

    // Declined or cut off: report an error so the app falls back to its own guess.
    if (data.stop_reason === 'refusal' || data.stop_reason === 'max_tokens') {
      return { statusCode: 502, body: JSON.stringify({ error: `No answer (${data.stop_reason})` }) };
    }
    // The response can start with thinking blocks — take the text block.
    const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: e.message }) };
  }
};
