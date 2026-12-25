import type { AttendanceStatus, InvitationConfig, RsvpEntry, RsvpStats } from '../types/invitation';

export const DEFAULT_INVITATION_CONFIG: InvitationConfig = {
  id: 'default-grade-9',
  eyebrow: 'Thư Mời',
  titleLine1: 'Tham Dự Chụp Hình',
  titleLine2: 'Kỷ Yếu',
  englishSubtitle: 'Yearbook invitation',
  hostName: 'Minh Anh',
  classNameLabel: 'Lớp 9A1',
  schoolName: 'Trường THCS Chu Văn An',
  addressText: 'Trường THCS Chu Văn An, Tây Hồ, Hà Nội',
  mapQuery: 'Trường THCS Chu Văn An Tây Hồ Hà Nội',
  monthLabel: 'Tháng 05',
  dayNumber: '31',
  weekdayLabel: 'Chủ Nhật',
  timeLabel: '9 : 00 AM',
  quote: 'Rất mong thanh xuân của mình có sự hiện diện của bạn',
  phoneDisplay: '0912 345 678',
  phoneHref: '0912345678',
  callButtonLabel: 'Gọi Cho Minh Anh',
  polaroidImageUrl: '',
  polaroidCaption: 'Minh Anh',
  filmPhotos: [
    { id: 'f1', url: '', caption: 'Cú móc bóng huyền thoại', variant: 'uniform' },
    { id: 'f2', url: '', caption: 'Ăn mừng SIUUU đỉnh cao', variant: 'classroom' },
    { id: 'f3', url: '', caption: 'Nâng cúp vô địch vàng', variant: 'campus' },
    { id: 'f4', url: '', caption: 'Cú đá phạt chuẩn CR7', variant: 'friends' },
    { id: 'f5', url: '', caption: 'Áo số 7 & giày vàng', variant: 'sunset' },
  ],
  themeAccent: 'plum',
  updatedAt: '2026-05-01T08:00:00.000Z',
};

export const INITIAL_SEED_RSVPS: RsvpEntry[] = [];

export const THEME_ACCENT_PALETTE: Record<
  InvitationConfig['themeAccent'],
  { primary: string; hover: string; softBg: string; border: string; label: string }
> = {
  plum: {
    primary: '#56284c',
    hover: '#431d3b',
    softBg: '#f6e8f1',
    border: '#d6a9c8',
    label: 'Tím mận',
  },
  rose: {
    primary: '#a33262',
    hover: '#88244f',
    softBg: '#fcebf2',
    border: '#e8aec6',
    label: 'Hồng dâu',
  },
  lavender: {
    primary: '#5c4180',
    hover: '#483167',
    softBg: '#f1ecf9',
    border: '#cbbbe4',
    label: 'Oải hương',
  },
};

export interface RsvpValidationResult {
  valid: boolean;
  errors: {
    guestName?: string;
    message?: string;
    status?: string;
  };
}

export function validateRsvpInput(
  guestName: string,
  message: string,
  status: AttendanceStatus | ''
): RsvpValidationResult {
  const errors: RsvpValidationResult['errors'] = {};
  const cleanName = guestName.trim();
  const cleanMessage = message.trim();

  if (!cleanName) {
    errors.guestName = 'Bạn ơi, hãy nhập tên của bạn nhé!';
  } else if (cleanName.length > 60) {
    errors.guestName = 'Tên hơi dài rồi, tối đa 60 ký tự thôi nha.';
  }

  if (cleanMessage.length > 300) {
    errors.message = 'Lời chúc tối đa 300 ký tự nhé.';
  }

  if (status !== 'attending' && status !== 'declined') {
    errors.status = 'Chọn xem bạn có thể tham gia được không nha!';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function computeRsvpStats(entries: RsvpEntry[]): RsvpStats {
  let attending = 0;
  let declined = 0;
  for (const entry of entries) {
    if (entry.status === 'attending') attending += 1;
    else if (entry.status === 'declined') declined += 1;
  }
  return {
    total: entries.length,
    attending,
    declined,
  };
}

export function filterRsvps(
  entries: RsvpEntry[],
  filter: 'all' | AttendanceStatus
): RsvpEntry[] {
  if (filter === 'all') return entries;
  return entries.filter((entry) => entry.status === filter);
}

export const MAX_INLINE_POLAROID_LEN = 22000;
export const MAX_INLINE_FILM_LEN = 6500;
const MAX_TOKEN_LEN = 72000;
const SAFE_DATA_IMAGE_RE = /^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/;

export function isShareableImageUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  );
}

export function isSafeInlineDataImage(url: string, maxLen: number): boolean {
  const trimmed = url.trim();
  return trimmed.length <= maxLen && SAFE_DATA_IMAGE_RE.test(trimmed);
}

function isEmbeddableImage(url: string, maxInlineLen: number): boolean {
  return isShareableImageUrl(url) || isSafeInlineDataImage(url, maxInlineLen);
}

interface CompactInvitationPayload {
  v: 1;
  e?: string;
  t1?: string;
  t2?: string;
  es?: string;
  hn: string;
  cn: string;
  sn: string;
  ad: string;
  mq: string;
  ml: string;
  dn: string;
  wl: string;
  tl: string;
  q: string;
  pd: string;
  cl: string;
  pc: string;
  pi?: string;
  fp: Array<{ c: string; u?: string }>;
  ta: InvitationConfig['themeAccent'];
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(token: string): Uint8Array {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes all text, date, school, address, phone, captions, shareable URLs,
 * and compact compressed uploaded photos directly into a Base64URL hash token
 * so friends see the real uploaded photo with zero manual https link setup.
 */
export function encodeInvitationToToken(config: InvitationConfig): string {
  const payload: CompactInvitationPayload = {
    v: 1,
    hn: config.hostName,
    cn: config.classNameLabel,
    sn: config.schoolName,
    ad: config.addressText,
    mq: config.mapQuery,
    ml: config.monthLabel,
    dn: config.dayNumber,
    wl: config.weekdayLabel,
    tl: config.timeLabel,
    q: config.quote,
    pd: config.phoneDisplay,
    cl: config.callButtonLabel,
    pc: config.polaroidCaption,
    fp: config.filmPhotos.map((p) => {
      const item: { c: string; u?: string } = { c: p.caption };
      if (isEmbeddableImage(p.url, MAX_INLINE_FILM_LEN)) item.u = p.url.trim();
      return item;
    }),
    ta: 'plum',
  };

  if (config.eyebrow !== DEFAULT_INVITATION_CONFIG.eyebrow) payload.e = config.eyebrow;
  if (config.titleLine1 !== DEFAULT_INVITATION_CONFIG.titleLine1) payload.t1 = config.titleLine1;
  if (config.titleLine2 !== DEFAULT_INVITATION_CONFIG.titleLine2) payload.t2 = config.titleLine2;
  if (config.englishSubtitle !== DEFAULT_INVITATION_CONFIG.englishSubtitle) payload.es = config.englishSubtitle;
  if (isEmbeddableImage(config.polaroidImageUrl, MAX_INLINE_POLAROID_LEN)) {
    payload.pi = config.polaroidImageUrl.trim();
  }

  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

/**
 * Safely decodes a shared invitation token from URL hash (`#d=...`) or query (`?d=...`).
 * Preserves shareable URLs and compact embedded photos while keeping default color (`plum`) locked.
 * Returns null if missing or invalid/corrupted.
 */
export function decodeInvitationFromToken(
  token: string,
  base: InvitationConfig = DEFAULT_INVITATION_CONFIG
): InvitationConfig | null {
  try {
    const clean = token.trim();
    if (!clean || clean.length > MAX_TOKEN_LEN) return null;
    const bytes = base64UrlToBytes(clean);
    const json = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    const parsed = JSON.parse(json) as Partial<CompactInvitationPayload>;
    if (!parsed || typeof parsed !== 'object' || parsed.v !== 1) return null;

    const str = (v: unknown, fallback: string, max: number) =>
      typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : fallback;

    const hostName = str(parsed.hn, base.hostName, 50);
    const phoneDisplay = str(parsed.pd, base.phoneDisplay, 25);

    const filmPhotos = base.filmPhotos.map((defaultPhoto, idx) => {
      const incoming = Array.isArray(parsed.fp) ? parsed.fp[idx] : undefined;
      if (!incoming || typeof incoming !== 'object') return defaultPhoto;
      const caption = str(incoming.c, defaultPhoto.caption, 80);
      const url =
        typeof incoming.u === 'string' && isEmbeddableImage(incoming.u, MAX_INLINE_FILM_LEN)
          ? incoming.u.trim()
          : '';
      return {
        ...defaultPhoto,
        caption,
        url,
      };
    });

    return {
      ...base,
      eyebrow: str(parsed.e, base.eyebrow, 40),
      titleLine1: str(parsed.t1, base.titleLine1, 60),
      titleLine2: str(parsed.t2, base.titleLine2, 60),
      englishSubtitle: str(parsed.es, base.englishSubtitle, 60),
      hostName,
      classNameLabel: str(parsed.cn, base.classNameLabel, 40),
      schoolName: str(parsed.sn, base.schoolName, 120),
      addressText: str(parsed.ad, base.addressText, 200),
      mapQuery: str(parsed.mq, base.mapQuery, 200),
      monthLabel: str(parsed.ml, base.monthLabel, 24),
      dayNumber: str(parsed.dn, base.dayNumber, 8),
      weekdayLabel: str(parsed.wl, base.weekdayLabel, 24),
      timeLabel: str(parsed.tl, base.timeLabel, 24),
      quote: str(parsed.q, base.quote, 220),
      phoneDisplay,
      phoneHref: sanitizePhoneHref(phoneDisplay),
      callButtonLabel: str(parsed.cl, `Gọi Cho ${hostName}`, 60),
      polaroidCaption: str(parsed.pc, hostName, 50),
      polaroidImageUrl:
        typeof parsed.pi === 'string' && isEmbeddableImage(parsed.pi, MAX_INLINE_POLAROID_LEN)
          ? parsed.pi.trim()
          : '',
      filmPhotos,
      themeAccent: 'plum',
    };
  } catch {
    return null;
  }
}

export function extractInvitationTokenFromLocation(search: string, hash: string): string {
  const hashClean = hash.startsWith('#') ? hash.slice(1) : hash;
  if (hashClean) {
    const hashParams = new URLSearchParams(hashClean);
    const fromHash = hashParams.get('d');
    if (fromHash) return fromHash;
  }
  const searchParams = new URLSearchParams(search);
  return searchParams.get('d') || '';
}

export function parseGuestNameFromSearch(search: string): string {
  const params = new URLSearchParams(search);
  const raw = params.get('to') || params.get('guest') || '';
  return raw.trim().slice(0, 60);
}

export function parseInviteIdFromSearch(search: string): string {
  const params = new URLSearchParams(search);
  const raw = (params.get('i') || '').trim();
  return /^[a-zA-Z0-9_-]{3,32}$/.test(raw) ? raw : '';
}

export function isDefaultInvitationConfig(
  config: InvitationConfig,
  base: InvitationConfig = DEFAULT_INVITATION_CONFIG
): boolean {
  const textMatch =
    config.eyebrow === base.eyebrow &&
    config.titleLine1 === base.titleLine1 &&
    config.titleLine2 === base.titleLine2 &&
    config.englishSubtitle === base.englishSubtitle &&
    config.hostName === base.hostName &&
    config.classNameLabel === base.classNameLabel &&
    config.schoolName === base.schoolName &&
    config.addressText === base.addressText &&
    config.mapQuery === base.mapQuery &&
    config.monthLabel === base.monthLabel &&
    config.dayNumber === base.dayNumber &&
    config.weekdayLabel === base.weekdayLabel &&
    config.timeLabel === base.timeLabel &&
    config.quote === base.quote &&
    config.phoneDisplay === base.phoneDisplay &&
    config.callButtonLabel === base.callButtonLabel &&
    config.polaroidCaption === base.polaroidCaption &&
    (config.polaroidImageUrl || '') === (base.polaroidImageUrl || '');

  if (!textMatch) return false;
  if (!Array.isArray(config.filmPhotos) || config.filmPhotos.length !== base.filmPhotos.length) {
    return false;
  }
  return config.filmPhotos.every((photo, index) => {
    const def = base.filmPhotos[index];
    return (photo.url || '') === (def.url || '') && photo.caption === def.caption;
  });
}

export function buildPersonalizedInviteUrl(
  baseUrl: string,
  guestName: string,
  config?: InvitationConfig,
  shortInviteId?: string | null
): string {
  const trimmedBase = baseUrl.split('#')[0].split('?')[0];
  const cleanGuest = guestName.trim();
  const cleanShortId =
    typeof shortInviteId === 'string' && /^[a-zA-Z0-9_-]{3,32}$/.test(shortInviteId.trim())
      ? shortInviteId.trim()
      : '';

  const params = new URLSearchParams();
  if (cleanShortId) {
    params.set('i', cleanShortId);
  }
  if (cleanGuest) {
    params.set('to', cleanGuest.slice(0, 60));
  }
  const query = params.toString();

  if (cleanShortId || !config || isDefaultInvitationConfig(config)) {
    return `${trimmedBase}${query ? `?${query}` : ''}`;
  }

  const hash = `#d=${encodeInvitationToToken(config)}`;
  return `${trimmedBase}${query ? `?${query}` : ''}${hash}`;
}

export function hasLocalUploadedPhotos(config: InvitationConfig): boolean {
  if (config.polaroidImageUrl.startsWith('data:image/')) return true;
  return config.filmPhotos.some((p) => p.url.startsWith('data:image/'));
}

export function hasUnsharedLargeLocalPhotos(config: InvitationConfig): boolean {
  if (
    config.polaroidImageUrl.startsWith('data:image/') &&
    !isSafeInlineDataImage(config.polaroidImageUrl, MAX_INLINE_POLAROID_LEN)
  ) {
    return true;
  }
  return config.filmPhotos.some(
    (p) => p.url.startsWith('data:image/') && !isSafeInlineDataImage(p.url, MAX_INLINE_FILM_LEN)
  );
}

export function buildGoogleMapsSearchUrl(query: string): string {
  const clean = query.trim() || 'Hà Nội';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clean)}`;
}

export function buildGoogleMapsEmbedUrl(query: string): string {
  const clean = query.trim() || 'Hà Nội';
  return `https://maps.google.com/maps?q=${encodeURIComponent(clean)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
}

export function sanitizePhoneHref(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export function formatShortVietnameseDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month} · ${hour}:${min}`;
}

export function formatRelativeVietnameseTime(isoDate: string, nowMs: number = Date.now()): string {
  const date = new Date(isoDate);
  const ts = date.getTime();
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} ngày trước`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths} tháng trước`;
  const diffYears = Math.floor(diffMonths / 12);
  return `${diffYears} năm trước`;
}

export function buildInvitationSnapshot(config: InvitationConfig): NonNullable<RsvpEntry['invitationSnapshot']> {
  const hostName = (config.hostName || '').trim().slice(0, 50) || DEFAULT_INVITATION_CONFIG.hostName;
  const img = (config.polaroidImageUrl || '').trim();
  const safePhoto =
    isShareableImageUrl(img) || isSafeInlineDataImage(img, MAX_INLINE_POLAROID_LEN) ? img : '';

  return {
    hostName,
    classNameLabel: (config.classNameLabel || '').trim().slice(0, 40),
    schoolName: (config.schoolName || '').trim().slice(0, 120),
    addressText: (config.addressText || '').trim().slice(0, 200),
    monthLabel: (config.monthLabel || '').trim().slice(0, 24),
    dayNumber: (config.dayNumber || '').trim().slice(0, 8),
    weekdayLabel: (config.weekdayLabel || '').trim().slice(0, 24),
    timeLabel: (config.timeLabel || '').trim().slice(0, 24),
    quote: (config.quote || '').trim().slice(0, 220),
    phoneDisplay: (config.phoneDisplay || '').trim().slice(0, 25),
    polaroidCaption: (config.polaroidCaption || '').trim().slice(0, 50) || hostName,
    ...(safePhoto ? { polaroidImageUrl: safePhoto } : {}),
  };
}

/**
 * Keeps only the single newest RSVP entry for a given hashed IP / device key.
 * Removes any previous submission matching `key` and prepends the latest entry.
 */
export function upsertRsvpByKey(
  entries: RsvpEntry[],
  nextEntry: RsvpEntry,
  key?: string
): { list: RsvpEntry[]; replaced: boolean } {
  const cleanKey = (key || nextEntry.submitterKey || '').trim();
  if (!cleanKey) {
    return { list: [nextEntry, ...entries], replaced: false };
  }
  const filtered = entries.filter((item) => item.submitterKey !== cleanKey);
  const replaced = filtered.length < entries.length;
  return {
    list: [{ ...nextEntry, submitterKey: cleanKey }, ...filtered],
    replaced,
  };
}

export function buildRsvpsCsv(entries: RsvpEntry[]): string {
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = ['Tên khách mời', 'Trạng thái', 'Lời chúc', 'Thời gian'].map(escape).join(',');
  const rows = entries.map((entry) =>
    [
      entry.guestName,
      entry.status === 'attending' ? 'Tham gia' : 'Bận rồi',
      entry.message,
      formatShortVietnameseDate(entry.updatedAt || entry.createdAt),
    ]
      .map(escape)
      .join(',')
  );
  return [header, ...rows].join('\n');
}
