import crypto from 'crypto';

interface VercelRequestLike {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
  query?: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
}

interface VercelResponseLike {
  setHeader?: (name: string, value: string) => void;
  status: (code: number) => VercelResponseLike;
  json: (data: unknown) => void;
}

interface StoredRsvp {
  id: string;
  guestName: string;
  message: string;
  status: 'attending' | 'declined';
  createdAt: string;
  updatedAt?: string;
  submitterKey?: string;
  invitationSnapshot?: Record<string, string>;
}

const BLOB_LIST_PATH = 'rsvp-list.json';

function hashClientIp(req: VercelRequestLike): string {
  const fwd = req.headers?.['x-forwarded-for'];
  const rawIp =
    (typeof fwd === 'string' ? fwd.split(',')[0] : Array.isArray(fwd) ? fwd[0] : '')?.trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  return crypto.createHash('sha256').update(`ky-yeu:${rawIp}`).digest('hex').slice(0, 16);
}

function stripPrivateKeys(entries: StoredRsvp[]) {
  return entries.map(({ submitterKey: _ignore, ...rest }) => rest);
}

function sanitizeSnapshot(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const pick = (key: string, max: number) =>
    typeof obj[key] === 'string' ? String(obj[key]).trim().slice(0, max) : '';
  const snap: Record<string, string> = {
    hostName: pick('hostName', 50),
    classNameLabel: pick('classNameLabel', 40),
    schoolName: pick('schoolName', 120),
    addressText: pick('addressText', 200),
    monthLabel: pick('monthLabel', 24),
    dayNumber: pick('dayNumber', 8),
    weekdayLabel: pick('weekdayLabel', 24),
    timeLabel: pick('timeLabel', 24),
    quote: pick('quote', 220),
    phoneDisplay: pick('phoneDisplay', 25),
    polaroidCaption: pick('polaroidCaption', 50),
  };
  const img = pick('polaroidImageUrl', 1000);
  if (img.startsWith('https://') || img.startsWith('http://') || (img.startsWith('/') && !img.startsWith('//'))) {
    snap.polaroidImageUrl = img;
  }
  return snap.hostName ? snap : undefined;
}

async function readBlobRsvps(token: string): Promise<StoredRsvp[]> {
  try {
    const listRes = await fetch(
      `https://blob.vercel-storage.com?prefix=${encodeURIComponent(BLOB_LIST_PATH)}&limit=5`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-api-version': '7',
        },
        cache: 'no-store',
      }
    );
    if (!listRes.ok) return [];
    const listData = (await listRes.json()) as { blobs?: Array<{ pathname: string; url: string }> };
    const found = listData.blobs?.find((b) => b.pathname === BLOB_LIST_PATH);
    if (!found?.url) return [];
    const fileRes = await fetch(`${found.url}?t=${Date.now()}`, { cache: 'no-store' });
    if (!fileRes.ok) return [];
    const parsed = await fileRes.json();
    return Array.isArray(parsed) ? (parsed as StoredRsvp[]) : [];
  } catch {
    return [];
  }
}

async function writeBlobRsvps(token: string, entries: StoredRsvp[]): Promise<boolean> {
  try {
    const putRes = await fetch(`https://blob.vercel-storage.com/${BLOB_LIST_PATH}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'x-api-version': '7',
        'x-content-type': 'application/json',
        'x-add-random-suffix': '0',
        'x-cache-control-max-age': '0',
      },
      body: JSON.stringify(entries.slice(0, 300)),
    });
    return putRes.ok;
  } catch {
    return false;
  }
}

export default async function handler(req: VercelRequestLike, res: VercelResponseLike) {
  res.setHeader?.('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');

  if (req.method === 'GET' && req.query?.mode === 'key') {
    res.status(200).json({ submitterKey: `ip_${hashClientIp(req)}` });
    return;
  }

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    res.status(503).json({
      error: 'STORAGE_NOT_CONFIGURED',
      needsStorage: true,
      message: 'Cần bật Vercel Blob (miễn phí) để lưu danh sách chung giữa mọi thiết bị.',
    });
    return;
  }

  if (req.method === 'GET') {
    const entries = await readBlobRsvps(token);
    res.status(200).json({ rsvps: stripPrivateKeys(entries), synced: true });
    return;
  }

  if (req.method === 'POST') {
    let body: Record<string, unknown> = {};
    if (typeof req.body === 'string') {
      try {
        body = JSON.parse(req.body) as Record<string, unknown>;
      } catch {
        res.status(400).json({ error: 'Invalid JSON' });
        return;
      }
    } else if (req.body && typeof req.body === 'object') {
      body = req.body as Record<string, unknown>;
    }

    const guestName = typeof body.guestName === 'string' ? body.guestName.trim().slice(0, 60) : '';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 300) : '';
    const status = body.status === 'attending' || body.status === 'declined' ? body.status : '';
    if (!guestName || !status) {
      res.status(400).json({ error: 'Dữ liệu chưa hợp lệ.' });
      return;
    }

    const submitterKey = hashClientIp(req);
    const nowIso = new Date().toISOString();
    const existing = await readBlobRsvps(token);
    const remaining = existing.filter((item) => item.submitterKey !== submitterKey);
    const replaced = remaining.length < existing.length;

    const entry: StoredRsvp = {
      id: `rsvp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      guestName,
      message:
        message ||
        (status === 'attending' ? 'Hẹn gặp lại bạn ở buổi chụp nhé!' : 'Tiếc quá, hẹn bạn dịp khác nha!'),
      status,
      createdAt: nowIso,
      updatedAt: nowIso,
      submitterKey,
      invitationSnapshot: sanitizeSnapshot(body.invitationSnapshot),
    };

    const nextList = [entry, ...remaining].slice(0, 300);
    await writeBlobRsvps(token, nextList);
    const { submitterKey: _ignore, ...publicEntry } = entry;
    res.status(201).json({
      entry: publicEntry,
      rsvps: stripPrivateKeys(nextList),
      replaced,
    });
    return;
  }

  if (req.method === 'DELETE') {
    const idParam = req.query?.id;
    const targetId = typeof idParam === 'string' ? idParam : Array.isArray(idParam) ? idParam[0] : '';
    if (!targetId) {
      res.status(400).json({ error: 'Missing id' });
      return;
    }
    const existing = await readBlobRsvps(token);
    const nextList = existing.filter((item) => item.id !== targetId);
    await writeBlobRsvps(token, nextList);
    res.status(200).json({ deletedId: targetId, rsvps: stripPrivateKeys(nextList) });
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
}
