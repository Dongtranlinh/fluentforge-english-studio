import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function localWorkspaceSyncPlugin(): Plugin {
  const dataDir = path.resolve(__dirname, '.local-data');
  const workspaceFile = path.join(dataDir, 'workspace.json');

  const sendJson = (res: ServerResponse, statusCode: number, payload: unknown) => {
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(payload));
  };

  const readWorkspaceFile = (): Record<string, unknown> | null => {
    try {
      if (!fs.existsSync(workspaceFile)) return null;
      const raw = fs.readFileSync(workspaceFile, 'utf-8');
      if (!raw.trim()) return null;
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  };

  const writeWorkspaceFile = (data: Record<string, unknown>) => {
    fs.mkdirSync(dataDir, { recursive: true });
    const tmpFile = `${workspaceFile}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data), 'utf-8');
    fs.renameSync(tmpFile, workspaceFile);
  };

  const handleMiddleware = (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void
  ) => {
    const reqPath = (req.url ?? '').split('?')[0];
    if (!reqPath.endsWith('/api/workspace')) {
      next();
      return;
    }

    if (req.method === 'GET') {
      const existing = readWorkspaceFile();
      if (!existing) {
        sendJson(res, 200, { empty: true });
        return;
      }
      sendJson(res, 200, { empty: false, data: existing });
      return;
    }

    if (req.method === 'POST') {
      const chunks: Buffer[] = [];
      let totalBytes = 0;
      const maxBytes = 25 * 1024 * 1024;

      req.on('data', (chunk: Buffer) => {
        totalBytes += chunk.length;
        if (totalBytes <= maxBytes) {
          chunks.push(chunk);
        }
      });

      req.on('end', () => {
        if (totalBytes > maxBytes) {
          sendJson(res, 413, { ok: false, error: 'Payload too large' });
          return;
        }
        try {
          const bodyRaw = Buffer.concat(chunks).toString('utf-8');
          const parsedBody = JSON.parse(bodyRaw) as {
            state?: Record<string, unknown>;
            force?: boolean;
          };
          const incoming = parsedBody.state ?? (parsedBody as Record<string, unknown>);
          if (!incoming || !Array.isArray(incoming.topics) || !Array.isArray(incoming.cards)) {
            sendJson(res, 400, { ok: false, error: 'Invalid workspace payload' });
            return;
          }

          const existing = readWorkspaceFile();
          const existingTime =
            existing && typeof existing.updatedAt === 'string'
              ? new Date(existing.updatedAt).getTime()
              : 0;
          const incomingTime =
            typeof incoming.updatedAt === 'string'
              ? new Date(incoming.updatedAt).getTime()
              : Date.now();

          if (!parsedBody.force && existing && existingTime > incomingTime) {
            sendJson(res, 200, {
              ok: true,
              skipped: true,
              data: existing,
            });
            return;
          }

          writeWorkspaceFile(incoming);
          sendJson(res, 200, {
            ok: true,
            updatedAt: incoming.updatedAt ?? new Date().toISOString(),
          });
        } catch (err) {
          sendJson(res, 400, {
            ok: false,
            error: err instanceof Error ? err.message : 'Invalid JSON',
          });
        }
      });
      return;
    }

    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  };

  return {
    name: 'eng-stu-local-workspace-sync',
    configureServer(server) {
      server.middlewares.use(handleMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleMiddleware);
    },
  };
}

// Use VITE_BASE_PATH in GitHub Actions (e.g. "/my-repo/") or "./" for portable relative assets
export default defineConfig({
  plugins: [react(), localWorkspaceSyncPlugin()],
  base: process.env.VITE_BASE_PATH || './',
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: true,
    port: 4173,
    allowedHosts: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/@supabase/')) {
            return 'vendor-supabase';
          }
          if (id.includes('node_modules/lucide-react/')) {
            return 'vendor-icons';
          }
        },
      },
    },
  },
});
