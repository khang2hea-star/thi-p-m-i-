interface VercelRequestLike {
  method?: string;
  body?: unknown;
}

interface VercelResponseLike {
  status: (code: number) => VercelResponseLike;
  json: (data: unknown) => void;
}

const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_BYTES = 4 * 1024 * 1024;

function parseDataUrl(dataUrl: string): { mime: string; ext: string; buffer: Buffer } | null {
  const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl.trim());
  if (!match) return null;
  const mime = match[1].toLowerCase();
  const ext = ALLOWED_MIME[mime];
  if (!ext) return null;
  const base64Clean = match[2].replace(/\s+/g, '');
  const buffer = Buffer.from(base64Clean, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_BYTES) return null;
  return { mime: mime === 'image/jpg' ? 'image/jpeg' : mime, ext, buffer };
}

export default async function handler(req: VercelRequestLike, res: VercelResponseLike) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let body: Record<string, unknown> = {};
  if (typeof req.body === 'string') {
    try {
      body = JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      res.status(400).json({ error: 'Invalid JSON body' });
      return;
    }
  } else if (req.body && typeof req.body === 'object') {
    body = req.body as Record<string, unknown>;
  }

  const rawDataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
  const parsed = parseDataUrl(rawDataUrl);
  if (!parsed) {
    res.status(400).json({ error: 'Ảnh không hợp lệ hoặc vượt quá 4MB (hỗ trợ JPG, PNG, WebP).' });
    return;
  }

  // Option 1: Vercel Blob (built right into Vercel free Hobby plan via Storage -> Blob)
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

      if (!uploadRes.ok) {
        const errText = await uploadRes.text();
        console.error('Vercel Blob upload failed:', uploadRes.status, errText);
        res.status(502).json({ error: 'Không lưu được ảnh lên Vercel Blob.' });
        return;
      }

      const data = (await uploadRes.json()) as { url?: string };
      if (data.url && data.url.startsWith('https://')) {
        res.status(200).json({ url: data.url, provider: 'vercel-blob' });
        return;
      }
      res.status(502).json({ error: 'Phản hồi từ Vercel Blob không hợp lệ.' });
      return;
    } catch (err) {
      console.error('Vercel Blob error:', err);
      res.status(502).json({ error: 'Lỗi kết nối khi lưu ảnh.' });
      return;
    }
  }

  // Option 2: Optional ImgBB API key via env var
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
        res.status(200).json({ url: data.data.url, provider: 'imgbb' });
        return;
      }
      res.status(502).json({ error: 'Không lưu được ảnh lên ImgBB.' });
      return;
    } catch (err) {
      console.error('ImgBB error:', err);
      res.status(502).json({ error: 'Lỗi kết nối khi lưu ảnh.' });
      return;
    }
  }

  // Neither cloud store configured yet
  res.status(503).json({
    error: 'STORAGE_NOT_CONFIGURED',
    needsStorage: true,
    message: 'Chưa kết nối kho lưu ảnh Vercel Blob miễn phí.',
  });
}
