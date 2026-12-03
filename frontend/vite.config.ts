import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const FRONTEND_PORT = 5294;
const BACKEND_PORT = Number(process.env.FORMDEPTH_PORT) || 8294;

if (BACKEND_PORT === FRONTEND_PORT || BACKEND_PORT === FRONTEND_PORT + 1) {
  process.stderr.write(`[formdepth] error: FORMDEPTH_PORT is ${BACKEND_PORT}, a port the window takes (${FRONTEND_PORT} for the window, ${FRONTEND_PORT + 1} for its preview), so the window would send its engine requests to itself. Unset FORMDEPTH_PORT to use 8294, or set it to another free port.\n`);
  process.exit(1);
}

function dataDir(): string {
  const override = process.env.FORMDEPTH_DATA_DIR;
  if (override) return override;
  if (process.platform === 'darwin') return join(homedir(), 'Library', 'Application Support', 'FormDepth');
  if (process.platform === 'win32') return join(process.env.APPDATA || join(homedir(), 'AppData', 'Roaming'), 'FormDepth');
  return join(process.env.XDG_DATA_HOME || join(homedir(), '.local', 'share'), 'FormDepth');
}

function readToken(): string {
  try {
    return readFileSync(join(dataDir(), 'session.token'), 'utf8').trim();
  } catch {
    return '';
  }
}

const tokenMeta = (): Plugin => ({
  name: 'formdepth-token-meta',
  apply: 'serve',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => {
      const token = readToken();
      return token ? html.replace('</head>', `  <meta name="formdepth-token" content="${token}">\n</head>`) : html;
    },
  },
});

type ProxyRequest = { setHeader: (name: string, value: string) => void };

const proxy = {
  '/api': {
    target: `http://127.0.0.1:${BACKEND_PORT}`,
    changeOrigin: true,
    ws: true,
    configure: (node: { on: (event: string, fn: (req: ProxyRequest) => void) => void }) => {
      const stamp = (req: ProxyRequest): void => {
        const token = readToken();
        if (token) req.setHeader('X-FormDepth-Token', token);
      };
      node.on('proxyReq', stamp);
      node.on('proxyReqWs', stamp);
    },
  },
};

export default defineConfig({
  root: '.',
  publicDir: 'public',
  plugins: [tokenMeta()],
  server: {
    port: FRONTEND_PORT,
    host: false,
    strictPort: true,
    proxy,
  },
  preview: {
    port: FRONTEND_PORT + 1,
    host: false,
    strictPort: true,
    proxy,
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    target: 'es2022',
  },
});
