import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  DEFAULT_INVITATION_CONFIG,
  INITIAL_SEED_RSVPS,
  sanitizePhoneHref,
  validateRsvpInput,
} from './src/utils/invitation.ts';
import type { InvitationConfig, RsvpEntry } from './src/types/invitation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'yearbook.json');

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
            filmPhotos:
              Array.isArray(parsed.invitation.filmPhotos) && parsed.invitation.filmPhotos.length === 5
                ? parsed.invitation.filmPhotos
                : DEFAULT_INVITATION_CONFIG.filmPhotos,
          },
          rsvps: parsed.rsvps,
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

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '8mb' }));

  // Load current yearbook invitation & guestbook
  app.get('/api/state', (_req, res) => {
    const store = readStore();
    res.json(store);
  });

  // Update invitation configuration
  app.put('/api/invitation', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const store = readStore();
    const prev = store.invitation;

    const allowedAccents = ['plum', 'rose', 'lavender'] as const;
    const accent =
      typeof body.themeAccent === 'string' &&
      (allowedAccents as readonly string[]).includes(body.themeAccent)
        ? (body.themeAccent as InvitationConfig['themeAccent'])
        : prev.themeAccent;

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
      themeAccent: accent,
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

  // Create a new RSVP entry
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
    const entry: RsvpEntry = {
      id: `rsvp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      guestName: guestName.trim().slice(0, 60),
      message:
        message.trim().slice(0, 300) ||
        (status === 'attending' ? 'Hẹn gặp lại bạn ở buổi chụp nhé!' : 'Tiếc quá, hẹn bạn dịp khác nha!'),
      status: status as 'attending' | 'declined',
      createdAt: new Date().toISOString(),
    };

    const nextRsvps = [entry, ...store.rsvps].slice(0, 300);
    writeStore({ ...store, rsvps: nextRsvps });
    res.status(201).json({ entry });
  });

  // Delete an RSVP entry
  app.delete('/api/rsvps/:id', (req, res) => {
    const targetId = req.params.id;
    const store = readStore();
    const nextRsvps = store.rsvps.filter((item) => item.id !== targetId);
    writeStore({ ...store, rsvps: nextRsvps });
    res.json({ deletedId: targetId });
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
