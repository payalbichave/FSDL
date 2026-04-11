const http = require('http');

const OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'gemma3:4b';

/**
 * Send a chat completion request to Ollama (local LLM).
 * @param {Array} messages - [{ role: 'user'|'assistant'|'system', content: '...' }]
 * @param {Object} opts    - { model, temperature, stream }
 * @returns {Promise<string>} The assistant's response text
 */
async function chat(messages, opts = {}) {
  const model = opts.model || OLLAMA_MODEL;
  const body = JSON.stringify({
    model,
    messages,
    stream: false,
    options: {
      temperature: opts.temperature ?? 0.7,
      ...(opts.num_predict && { num_predict: opts.num_predict }),
      ...(opts.seed && { seed: opts.seed }),
    },
  });

  const url = new URL('/api/chat', OLLAMA_HOST);

  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            resolve(parsed.message?.content || '');
          } catch {
            reject(new Error('Failed to parse Ollama response'));
          }
        });
      }
    );
    req.on('error', (err) => reject(new Error(`Ollama not reachable: ${err.message}`)));
    req.setTimeout(120000, () => {
      req.destroy();
      reject(new Error('Ollama request timed out (120s)'));
    });
    req.write(body);
    req.end();
  });
}

/**
 * Stream a chat response from Ollama via SSE.
 * @param {Array} messages
 * @param {Object} opts
 * @param {import('http').ServerResponse} sseRes - Express response to pipe SSE into
 */
function chatStream(messages, opts = {}, sseRes) {
  const model = opts.model || OLLAMA_MODEL;
  const body = JSON.stringify({
    model,
    messages,
    stream: true,
    options: { temperature: opts.temperature ?? 0.7 },
  });

  const url = new URL('/api/chat', OLLAMA_HOST);

  const req = http.request(
    {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    (res) => {
      let fullContent = '';
      res.on('data', (chunk) => {
        try {
          const lines = chunk.toString().split('\n').filter(Boolean);
          for (const line of lines) {
            const parsed = JSON.parse(line);
            if (parsed.message?.content) {
              fullContent += parsed.message.content;
              sseRes.write(`data: ${JSON.stringify({ token: parsed.message.content })}\n\n`);
            }
            if (parsed.done) {
              sseRes.write(`data: ${JSON.stringify({ done: true, fullContent })}\n\n`);
              sseRes.end();
            }
          }
        } catch {
          // partial JSON, skip
        }
      });
      res.on('error', () => {
        sseRes.write(`data: ${JSON.stringify({ error: 'Stream interrupted' })}\n\n`);
        sseRes.end();
      });
    }
  );

  req.on('error', () => {
    sseRes.write(`data: ${JSON.stringify({ error: 'Ollama not reachable' })}\n\n`);
    sseRes.end();
  });
  req.setTimeout(120000);
  req.write(body);
  req.end();
}

/**
 * Check if Ollama is running and the model is available.
 */
async function healthCheck() {
  return new Promise((resolve) => {
    const url = new URL('/api/tags', OLLAMA_HOST);
    const req = http.request(
      { hostname: url.hostname, port: url.port, path: url.pathname, method: 'GET' },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            const models = (parsed.models || []).map((m) => m.name);
            resolve({ ok: true, models, configured: OLLAMA_MODEL });
          } catch {
            resolve({ ok: false, error: 'Invalid response from Ollama' });
          }
        });
      }
    );
    req.on('error', () => resolve({ ok: false, error: 'Ollama not running. Start it with: ollama serve' }));
    req.setTimeout(5000, () => {
      req.destroy();
      resolve({ ok: false, error: 'Ollama health check timed out' });
    });
    req.end();
  });
}

module.exports = { chat, chatStream, healthCheck };
