import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Dev-only server middleware that safely reads GOOGLE_API_KEY from .env on localhost.
 * NEVER bundled into production / GitHub Pages builds.
 */
function localGeminiProxyPlugin(): Plugin {
  return {
    name: 'local-gemini-proxy',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '');
      const apiKey = (env.GOOGLE_API_KEY || '').replace(/^["']|["']$/g, '').trim();

      server.middlewares.use('/api/local-status', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ hasLocalGeminiKey: Boolean(apiKey) }));
      });

      server.middlewares.use('/api/local-gemini', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }
        if (!apiKey) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'GOOGLE_API_KEY not found in .env' }));
          return;
        }

        let body = '';
        req.on('data', (chunk) => {
          body += chunk.toString();
        });
        req.on('end', async () => {
          try {
            const { prompt } = JSON.parse(body || '{}');
            if (!prompt) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Missing prompt' }));
              return;
            }

            const models = [
              'gemini-2.5-flash-lite',
              'gemini-3.5-flash-lite',
              'gemini-2.5-flash',
              'gemini-3.8-flash',
              'gemini-flash-lite-latest',
              'gemini-flash-latest',
            ];
            let lastErr = '';

            for (const model of models) {
              const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
              const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ parts: [{ text: prompt }] }],
                  generationConfig: {
                    responseMimeType: 'application/json',
                    temperature: 0.4,
                  },
                }),
              });

              const data = (await response.json()) as {
                candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
                error?: { message?: string };
              };
              if (response.ok) {
                const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ ok: true, model, text }));
                return;
              }
              lastErr = data?.error?.message || `HTTP ${response.status}`;
            }

            res.statusCode = 502;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: lastErr || 'Gemini API call failed' }));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), localGeminiProxyPlugin()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
