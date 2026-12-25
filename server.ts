import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  DEFAULT_INVITATION_CONFIG,
  INITIAL_SEED_RSVPS,
  sanitizePhoneHref,
  upsertRsvpByKey,
  validateRsvpInput,
} from './src/utils/invitation.ts';
import type { InvitationConfig, InvitationSnapshot, RsvpEntry } from './src/types/invitation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const STORE_PATH = path.join(DATA_DIR, 'yearbook.json');

const ALLOWED_UPLOAD_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const SAFE_FILENAME_RE = /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/;

function parseImageDataUrl(dataUrl: string): { mime: string; ext: string; buffer: Buffer } | null {
  const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl.trim());
  if (!match) return null;
  const mime = match[1].toLowerCase();
  const ext = ALLOWED_UPLOAD_MIME[mime];
  if (!ext) return null;
  const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
  if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) return null;
  return { mime: mime === 'image/jpg' ? 'image/jpeg' : mime, ext, buffer };
}

interface StoreData {
  invitation: InvitationConfig;
  rsvps: RsvpEntry[];
}

function readStore(): StoreData {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      if (parsed.invitation && Array.isArray(parsed.rsvps)) {
        return {
          invitation: {
            ...DEFAULT_INVITATION_CONFIG,
            ...parsed.invitation,
            themeAccent: 'plum',
            filmPhotos:
              Array.isArray(parsed.invitation.filmPhotos) && parsed.invitation.filmPhotos.length === 5
                ? parsed.invitation.filmPhotos
                : DEFAULT_INVITATION_CONFIG.filmPhotos,
          },
          rsvps: parsed.rsvps.filter((item) => item && typeof item.id === 'string' && !item.id.startsWith('seed-')),
        };
      }
    }
  } catch (err) {
    console.warn('Could not read yearbook store, using defaults:', err);
  }
  const seed: StoreData = {
    invitation: DEFAULT_INVITATION_CONFIG,
    rsvps: INITIAL_SEED_RSVPS,
  };
  writeStore(seed);
  return seed;
}

function writeStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

function sanitizeString(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function isSafeImageDataOrUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/') && trimmed.length < 1_500_000) return trimmed;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/')) {
    return trimmed.slice(0, 1000);
  }
  return '';
}

function getHashedClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  const rawIp =
    (typeof fwd === 'string' ? fwd.split(',')[0] : Array.isArray(fwd) ? fwd[0] : '')?.trim() ||
    req.socket.remoteAddress ||
    'local';
  return crypto.createHash('sha256').update(`ky-yeu:${rawIp}`).digest('hex').slice(0, 16);
}

function sanitizeSnapshot(raw: unknown): InvitationSnapshot | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const pick = (key: string, max: number) =>
    typeof obj[key] === 'string' ? String(obj[key]).trim().slice(0, max) : '';
  const hostName = pick('hostName', 50);
  if (!hostName) return undefined;
  const snap: InvitationSnapshot = {
    hostName,
    classNameLabel: pick('classNameLabel', 40),
    schoolName: pick('schoolName', 120),
    addressText: pick('addressText', 200),
    monthLabel: pick('monthLabel', 24),
    dayNumber: pick('dayNumber', 8),
    weekdayLabel: pick('weekdayLabel', 24),
    timeLabel: pick('timeLabel', 24),
    quote: pick('quote', 220),
    phoneDisplay: pick('phoneDisplay', 25),
    polaroidCaption: pick('polaroidCaption', 50) || hostName,
  };
  const img = pick('polaroidImageUrl', 1000);
  if (img.startsWith('https://') || img.startsWith('http://') || (img.startsWith('/') && !img.startsWith('//'))) {
    snap.polaroidImageUrl = img;
  }
  return snap;
}

function stripPrivateRsvpKeys(entries: RsvpEntry[]): RsvpEntry[] {
  return entries.map(({ submitterKey: _ignore, ...rest }) => rest);
}

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '8mb' }));

  // Upload photo and return a short shareable URL (uses Vercel Blob / ImgBB if configured, else local disk)
  app.post('/api/upload', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const rawDataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
    const parsed = parseImageDataUrl(rawDataUrl);
    if (!parsed) {
      res.status(400).json({ error: 'Ảnh không hợp lệ hoặc vượt quá 4MB (hỗ trợ JPG, PNG, WebP).' });
      return;
    }

    const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
    if (blobToken) {
      try {
        const filename = `yearbook-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${parsed.ext}`;
        const uploadRes = await fetch(`https://blob.vercel-storage.com/${filename}`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${blobToken}`,
            'x-api-version': '7',
            'x-content-type': parsed.mime,
            'x-add-random-suffix': '1',
          },
          body: new Uint8Array(parsed.buffer),
        });
        const data = (await uploadRes.json()) as { url?: string };
        if (uploadRes.ok && data.url?.startsWith('https://')) {
          res.json({ url: data.url, provider: 'vercel-blob' });
          return;
        }
      } catch (err) {
        console.error('Vercel Blob upload failed:', err);
      }
    }

    const imgbbKey = process.env.IMGBB_API_KEY;
    if (imgbbKey) {
      try {
        const form = new URLSearchParams();
        form.append('image', parsed.buffer.toString('base64'));
        const uploadRes = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(imgbbKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form.toString(),
        });
        const data = (await uploadRes.json()) as { success?: boolean; data?: { url?: string } };
        if (uploadRes.ok && data.success && data.data?.url) {
          res.json({ url: data.data.url, provider: 'imgbb' });
          return;
        }
      } catch (err) {
        console.error('ImgBB upload failed:', err);
      }
    }

    // Local disk storage for AI Studio dev/running server
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    const filename = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${parsed.ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), parsed.buffer);
    res.json({ url: `/api/uploads/${filename}`, provider: 'local' });
  });

  // Serve uploaded photos safely (prevent path traversal)
  app.get('/api/uploads/:filename', (req, res) => {
    const filename = path.basename(req.params.filename || '');
    if (!SAFE_FILENAME_RE.test(filename)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    const filePath = path.join(UPLOADS_DIR, filename);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(filePath);
  });

  // Connected SSE clients for instant real-time attendee updates
  const rsvpStreamClients = new Set<express.Response>();
  const broadcastRsvps = (entries: RsvpEntry[]) => {
    const payload = `data: ${JSON.stringify({ rsvps: stripPrivateRsvpKeys(entries) })}\n\n`;
    for (const client of rsvpStreamClients) {
      try {
        client.write(payload);
      } catch {
        rsvpStreamClients.delete(client);
      }
    }
  };

  // Real-time Server-Sent Events stream for public attendee list
  app.get('/api/rsvps/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const store = readStore();
    res.write(`data: ${JSON.stringify({ rsvps: stripPrivateRsvpKeys(store.rsvps) })}\n\n`);
    rsvpStreamClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
        rsvpStreamClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      rsvpStreamClients.delete(res);
    });
  });

  // Load current yearbook invitation & guestbook
  app.get('/api/state', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const store = readStore();
    res.json({
      invitation: store.invitation,
      rsvps: stripPrivateRsvpKeys(store.rsvps),
    });
  });

  // Load attendee RSVP list (or resolve hashed IP key for Firestore per-IP dedupe)
  app.get('/api/rsvps', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (req.query.mode === 'key') {
      res.json({ submitterKey: `ip_${getHashedClientIp(req)}` });
      return;
    }
    const store = readStore();
    res.json({ rsvps: stripPrivateRsvpKeys(store.rsvps), synced: true });
  });

  // Update invitation configuration
  app.put('/api/invitation', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const store = readStore();
    const prev = store.invitation;

    const incomingPhotos = Array.isArray(body.filmPhotos) ? body.filmPhotos : prev.filmPhotos;
    const sanitizedPhotos = prev.filmPhotos.map((defaultItem, idx) => {
      const candidate = incomingPhotos[idx] as Record<string, unknown> | undefined;
      if (!candidate || typeof candidate !== 'object') return defaultItem;
      return {
        ...defaultItem,
        caption: sanitizeString(candidate.caption, defaultItem.caption, 80),
        url: isSafeImageDataOrUrl(candidate.url),
      };
    });

    const hostName = sanitizeString(body.hostName, prev.hostName, 50);
    const phoneDisplay = sanitizeString(body.phoneDisplay, prev.phoneDisplay, 25);

    const updated: InvitationConfig = {
      ...prev,
      hostName,
      classNameLabel: sanitizeString(body.classNameLabel, prev.classNameLabel, 40),
      schoolName: sanitizeString(body.schoolName, prev.schoolName, 120),
      addressText: sanitizeString(body.addressText, prev.addressText, 200),
      mapQuery: sanitizeString(body.mapQuery, prev.mapQuery, 200),
      monthLabel: sanitizeString(body.monthLabel, prev.monthLabel, 24),
      dayNumber: sanitizeString(body.dayNumber, prev.dayNumber, 8),
      weekdayLabel: sanitizeString(body.weekdayLabel, prev.weekdayLabel, 24),
      timeLabel: sanitizeString(body.timeLabel, prev.timeLabel, 24),
      quote: sanitizeString(body.quote, prev.quote, 220),
      phoneDisplay,
      phoneHref: sanitizePhoneHref(phoneDisplay),
      callButtonLabel: sanitizeString(body.callButtonLabel, `Gọi Cho ${hostName}`, 60),
      polaroidCaption: sanitizeString(body.polaroidCaption, hostName, 50),
      polaroidImageUrl: isSafeImageDataOrUrl(body.polaroidImageUrl),
      filmPhotos: sanitizedPhotos,
      themeAccent: 'plum',
      updatedAt: new Date().toISOString(),
    };

    const nextStore: StoreData = { ...store, invitation: updated };
    writeStore(nextStore);
    res.json({ invitation: updated });
  });

  // Reset invitation configuration back to defaults
  app.post('/api/invitation/reset', (_req, res) => {
    const store = readStore();
    const updated: InvitationConfig = {
      ...DEFAULT_INVITATION_CONFIG,
      updatedAt: new Date().toISOString(),
    };
    writeStore({ ...store, invitation: updated });
    res.json({ invitation: updated });
  });

  // Create or replace latest RSVP entry per client IP
  app.post('/api/rsvps', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const guestName = typeof body.guestName === 'string' ? body.guestName : '';
    const message = typeof body.message === 'string' ? body.message : '';
    const status = body.status === 'attending' || body.status === 'declined' ? body.status : '';

    const validation = validateRsvpInput(guestName, message, status);
    if (!validation.valid) {
      res.status(400).json({ error: 'Dữ liệu chưa hợp lệ', details: validation.errors });
      return;
    }

    const store = readStore();
    const submitterKey = getHashedClientIp(req);
    const nowIso = new Date().toISOString();
    const entry: RsvpEntry = {
      id: `rsvp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      guestName: guestName.trim().slice(0, 60),
      message:
        message.trim().slice(0, 300) ||
        (status === 'attending' ? 'Hẹn gặp lại bạn ở buổi chụp nhé!' : 'Tiếc quá, hẹn bạn dịp khác nha!'),
      status: status as 'attending' | 'declined',
      createdAt: nowIso,
      updatedAt: nowIso,
      submitterKey,
      invitationSnapshot: sanitizeSnapshot(body.invitationSnapshot),
    };

    const { list, replaced } = upsertRsvpByKey(store.rsvps, entry, submitterKey);
    const nextRsvps = list.slice(0, 300);
    writeStore({ ...store, rsvps: nextRsvps });
    broadcastRsvps(nextRsvps);
    const { submitterKey: _ignore, ...publicEntry } = entry;
    res.status(201).json({
      entry: publicEntry,
      rsvps: stripPrivateRsvpKeys(nextRsvps),
      replaced,
      synced: true,
    });
  });

  // Delete an RSVP entry (supports both query ?id= and path param /:id)
  app.delete('/api/rsvps', (req, res) => {
    const targetId = typeof req.query.id === 'string' ? req.query.id : '';
    if (!targetId) {
      res.status(400).json({ error: 'Missing id' });
      return;
    }
    const store = readStore();
    const nextRsvps = store.rsvps.filter((item) => item.id !== targetId);
    writeStore({ ...store, rsvps: nextRsvps });
    broadcastRsvps(nextRsvps);
    res.json({ deletedId: targetId, rsvps: stripPrivateRsvpKeys(nextRsvps) });
  });

  app.delete('/api/rsvps/:id', (req, res) => {
    const targetId = req.params.id;
    const store = readStore();
    const nextRsvps = store.rsvps.filter((item) => item.id !== targetId);
    writeStore({ ...store, rsvps: nextRsvps });
    broadcastRsvps(nextRsvps);
    res.json({ deletedId: targetId, rsvps: stripPrivateRsvpKeys(nextRsvps) });
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Yearbook invitation server running on http://localhost:${port}`);
  });
}

void startServer();
