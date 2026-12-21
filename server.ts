import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const ADMIN_EMAIL = 'syed111042@gmail.com';

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8')) as {
  projectId: string;
};

// Initialize Admin SDK strictly with projectId for IAM-free verifyIdToken() only
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

// Upload directory confined inside project root
const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = resolveConfined(DATA_DIR, 'uploads');
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

function resolveConfined(baseDir: string, filename: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, filename);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('Invalid storage path.');
  }
  return resolvedTarget;
}

function ensureUploadsDir(): void {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function detectImageExtension(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  const gifSig = buf.subarray(0, 6).toString('ascii');
  if (gifSig === 'GIF87a' || gifSig === 'GIF89a') {
    return { ext: 'gif', mime: 'image/gif' };
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

interface AuthenticatedRequest extends Request {
  adminUid?: string;
}

const PASSWORD_RATE_WINDOW_MS = 5 * 60 * 1000;
const PASSWORD_MAX_ATTEMPTS = 5;
const passwordAttempts = new Map<string, { count: number; resetAt: number }>();

function scryptHashHex(password: string, saltHex: string): string {
  return crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64).toString('hex');
}

function safeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

function isValidHexLock(value: unknown): value is { algo: 'scrypt-v1'; salt: string; hash: string } {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    obj.algo === 'scrypt-v1' &&
    typeof obj.salt === 'string' &&
    obj.salt.length >= 32 &&
    obj.salt.length <= 64 &&
    /^[a-f0-9]+$/.test(obj.salt) &&
    typeof obj.hash === 'string' &&
    obj.hash.length === 128 &&
    /^[a-f0-9]+$/.test(obj.hash)
  );
}

function checkPasswordRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = passwordAttempts.get(key);
  if (!entry || now > entry.resetAt) return true;
  return entry.count < PASSWORD_MAX_ATTEMPTS;
}

function recordFailedPasswordAttempt(key: string): void {
  const now = Date.now();
  const entry = passwordAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    passwordAttempts.set(key, { count: 1, resetAt: now + PASSWORD_RATE_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearPasswordAttempts(key: string): void {
  passwordAttempts.delete(key);
}

async function requireFirebaseAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const idToken = header.slice(7).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    // IAM-free ID token verification (no checkRevoked second argument)
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded.email_verified || decoded.email?.toLowerCase() !== ADMIN_EMAIL) {
      res.status(403).json({ error: 'Admin access denied.' });
      return;
    }
    req.adminUid = decoded.uid;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  const smallJsonParser = express.json({ limit: '1mb' });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/api/admin/upload') {
      next();
      return;
    }
    smallJsonParser(req, res, next);
  });

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const PUBLIC_UPLOADS_DIR = resolveConfined(path.resolve(__dirname, 'public'), 'uploads');
  const uploadStaticOptions = {
    dotfiles: 'ignore' as const,
    index: false,
    maxAge: '7d',
    setHeaders: (res: Response) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', 'inline');
    },
  };

  // Safely serve uploaded raster images (runtime uploads first, then committed public/uploads)
  ensureUploadsDir();
  app.use('/uploads', express.static(UPLOADS_DIR, { ...uploadStaticOptions, fallthrough: true }));
  app.use('/uploads', express.static(PUBLIC_UPLOADS_DIR, { ...uploadStaticOptions, fallthrough: false }));

  // Admin Password Lock Endpoints (verified owner ID token required)
  app.get('/api/admin/password/status', requireFirebaseAdmin, (_req: Request, res: Response) => {
    const envPassword = process.env.ADMIN_PASSWORD ?? '';
    res.json({ envPasswordConfigured: envPassword.length > 0 });
  });

  app.post('/api/admin/password/hash', requireFirebaseAdmin, (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }
    if (password.length > 200) {
      res.status(400).json({ error: 'Password is too long.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = scryptHashHex(password, salt);
    res.json({ algo: 'scrypt-v1', salt, hash });
  });

  app.post('/api/admin/password/verify', requireFirebaseAdmin, (req: AuthenticatedRequest, res: Response) => {
    const key = req.adminUid || req.ip || 'admin';
    if (!checkPasswordRateLimit(key)) {
      res.status(429).json({ error: 'Too many failed attempts. Please wait 5 minutes and try again.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Please enter your password.' });
      return;
    }

    let ok = false;
    if (isValidHexLock(body.lock)) {
      const candidateHash = scryptHashHex(password, body.lock.salt);
      ok = safeHexEqual(candidateHash, body.lock.hash);
    } else {
      const envPassword = process.env.ADMIN_PASSWORD ?? '';
      if (envPassword.length === 0) {
        res.status(400).json({ error: 'No admin password is configured yet.' });
        return;
      }
      const tempSalt = crypto.randomBytes(16).toString('hex');
      ok = safeHexEqual(scryptHashHex(password, tempSalt), scryptHashHex(envPassword, tempSalt));
    }

    if (!ok) {
      recordFailedPasswordAttempt(key);
      res.status(401).json({ error: 'Incorrect password.' });
      return;
    }

    clearPasswordAttempts(key);
    res.json({ ok: true });
  });

  // Protected Admin Image Upload (PNG, JPEG, WebP, GIF up to 8 MB; no SVG)
  app.post(
    '/api/admin/upload',
    requireFirebaseAdmin,
    express.json({ limit: '12mb' }),
    (req: Request, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      const rawData = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';
      if (!rawData) {
        res.status(400).json({ error: 'No image data received.' });
        return;
      }

      const base64Payload = rawData.includes(',') ? rawData.slice(rawData.indexOf(',') + 1) : rawData;
      let buffer: Buffer;
      try {
        buffer = Buffer.from(base64Payload, 'base64');
      } catch {
        res.status(400).json({ error: 'Invalid image encoding.' });
        return;
      }

      if (buffer.length === 0) {
        res.status(400).json({ error: 'Uploaded file is empty.' });
        return;
      }
      if (buffer.length > MAX_UPLOAD_BYTES) {
        res.status(413).json({ error: 'Image must be 8 MB or smaller.' });
        return;
      }

      const detected = detectImageExtension(buffer);
      if (!detected) {
        res.status(400).json({ error: 'Only PNG, JPEG, WebP, or GIF images are allowed.' });
        return;
      }

      ensureUploadsDir();
      const safeName = `${crypto.randomUUID()}.${detected.ext}`;
      const targetPath = resolveConfined(UPLOADS_DIR, safeName);
      fs.writeFileSync(targetPath, buffer);

      res.status(201).json({
        url: `/uploads/${safeName}`,
        mimeType: detected.mime,
        size: buffer.length,
      });
    }
  );

  const SPOTIFY_TYPES = new Set(['track', 'album', 'playlist', 'episode']);
  const SPOTIFY_ID_RE = /^[a-zA-Z0-9]{10,40}$/;

  app.get('/api/spotify-preview', async (req: Request, res: Response) => {
    const type = typeof req.query.type === 'string' ? req.query.type.toLowerCase() : '';
    const id = typeof req.query.id === 'string' ? req.query.id : '';
    if (!SPOTIFY_TYPES.has(type) || !SPOTIFY_ID_RE.test(id)) {
      res.status(400).json({ error: 'Invalid Spotify item.' });
      return;
    }

    try {
      const embedRes = await fetch(`https://open.spotify.com/embed/${type}/${id}`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; PortfolioPreview/1.0)',
          Accept: 'text/html',
        },
      });
      if (!embedRes.ok) {
        res.status(502).json({ error: 'Could not load Spotify metadata.' });
        return;
      }

      const html = await embedRes.text();
      const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([^<]+)<\/script>/);
      if (!match) {
        res.status(502).json({ error: 'Spotify metadata unavailable.' });
        return;
      }

      const parsed = JSON.parse(match[1]) as {
        props?: {
          pageProps?: {
            state?: {
              data?: {
                entity?: {
                  title?: string;
                  name?: string;
                  subtitle?: string;
                  artists?: Array<{ name?: string }>;
                  audioPreview?: { url?: string };
                  trackList?: Array<{
                    title?: string;
                    subtitle?: string;
                    audioPreview?: { url?: string };
                  }>;
                  visualIdentity?: {
                    image?: Array<{ url?: string }>;
                  };
                };
              };
            };
          };
        };
      };

      const entity = parsed?.props?.pageProps?.state?.data?.entity;
      if (!entity) {
        res.status(404).json({ error: 'Track not found.' });
        return;
      }

      const firstPlayableTrack = entity.trackList?.find((t) => Boolean(t?.audioPreview?.url));
      const title = entity.title || entity.name || firstPlayableTrack?.title || 'Spotify Audio';
      const artistList = (entity.artists || [])
        .map((a) => (typeof a?.name === 'string' ? a.name.trim() : ''))
        .filter(Boolean);
      const artist =
        artistList.join(', ') || entity.subtitle || firstPlayableTrack?.subtitle || 'Spotify';
      const coverUrl = entity.visualIdentity?.image?.[0]?.url || '';
      const previewUrl = entity.audioPreview?.url || firstPlayableTrack?.audioPreview?.url || '';

      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.json({
        title,
        artist,
        coverUrl,
        previewUrl,
        spotifyUrl: `https://open.spotify.com/${type}/${id}`,
      });
    } catch {
      res.status(502).json({ error: 'Failed to fetch Spotify preview.' });
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use('/api', (err: { type?: string; status?: number }, _req: Request, res: Response, next: NextFunction) => {
    if (err?.type === 'entity.too.large' || err?.status === 413) {
      res.status(413).json({ error: 'Uploaded payload is too large. Please use an image 8 MB or smaller.' });
      return;
    }
    next(err);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use(async (req: Request, res: Response, next: NextFunction) => {
      try {
        const url = req.originalUrl;
        const templatePath = path.resolve(__dirname, 'index.html');
        let template = fs.readFileSync(templatePath, 'utf8');
        template = await vite.transformIndexHtml(url, template);
        if (req.path.startsWith('/admin')) {
          res.setHeader('X-Robots-Tag', 'noindex, nofollow');
          template = template.replace(
            '</head>',
            '    <meta name="robots" content="noindex, nofollow" />\n  </head>'
          );
        }
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));

    app.use((req: Request, res: Response) => {
      const indexPath = path.resolve(distDir, 'index.html');
      let html = fs.readFileSync(indexPath, 'utf8');
      if (req.path.startsWith('/admin')) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        html = html.replace(
          '</head>',
          '    <meta name="robots" content="noindex, nofollow" />\n  </head>'
        );
      }
      res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
