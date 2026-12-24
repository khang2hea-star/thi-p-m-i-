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
    { id: 'f1', url: '', caption: 'Áo trắng sân trường', variant: 'uniform' },
    { id: 'f2', url: '', caption: 'Góc bàn lớp 9A1', variant: 'classroom' },
    { id: 'f3', url: '', caption: 'Hàng phượng đỏ rực', variant: 'campus' },
    { id: 'f4', url: '', caption: 'Nhóm bạn thân nhất', variant: 'friends' },
    { id: 'f5', url: '', caption: 'Hoàng hôn cuối cấp', variant: 'sunset' },
  ],
  themeAccent: 'plum',
  updatedAt: '2026-05-01T08:00:00.000Z',
};

export const INITIAL_SEED_RSVPS: RsvpEntry[] = [
  {
    id: 'seed-1',
    guestName: 'Gia Bảo (9A1)',
    message: 'Nhất định có mặt sớm giữ chỗ chụp hình cùng cả lớp nha!',
    status: 'attending',
    createdAt: '2026-05-02T09:15:00.000Z',
  },
  {
    id: 'seed-2',
    guestName: 'Khánh Linh',
    message: 'Chúc tụi mình có bộ ảnh kỷ yếu cuối cấp 2 thật rực rỡ và đáng nhớ.',
    status: 'attending',
    createdAt: '2026-05-03T14:22:00.000Z',
  },
  {
    id: 'seed-3',
    guestName: 'Đức Huy',
    message: 'Hôm đó mình vướng lịch thi rồi, tiếc quá! Hẹn tụi mình chụp bù buổi sau nhé.',
    status: 'declined',
    createdAt: '2026-05-04T19:05:00.000Z',
  },
];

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

export function parseGuestNameFromSearch(search: string): string {
  const params = new URLSearchParams(search);
  const raw = params.get('to') || params.get('guest') || '';
  return raw.trim().slice(0, 60);
}

export function buildPersonalizedInviteUrl(baseUrl: string, guestName: string): string {
  const trimmedBase = baseUrl.split('#')[0].split('?')[0];
  const cleanGuest = guestName.trim();
  if (!cleanGuest) return trimmedBase;
  const params = new URLSearchParams();
  params.set('to', cleanGuest.slice(0, 60));
  return `${trimmedBase}?${params.toString()}`;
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

export function buildRsvpsCsv(entries: RsvpEntry[]): string {
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = ['Tên khách mời', 'Trạng thái', 'Lời chúc', 'Thời gian'].map(escape).join(',');
  const rows = entries.map((entry) =>
    [
      entry.guestName,
      entry.status === 'attending' ? 'Tham gia' : 'Bận rồi',
      entry.message,
      formatShortVietnameseDate(entry.createdAt),
    ]
      .map(escape)
      .join(',')
  );
  return [header, ...rows].join('\n');
}
