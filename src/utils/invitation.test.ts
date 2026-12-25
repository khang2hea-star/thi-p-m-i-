import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_INVITATION_CONFIG,
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsSearchUrl,
  buildInvitationSnapshot,
  buildPersonalizedInviteUrl,
  buildRsvpsCsv,
  computeRsvpStats,
  decodeInvitationFromToken,
  extractInvitationTokenFromLocation,
  filterRsvps,
  formatRelativeVietnameseTime,
  hasLocalUploadedPhotos,
  isDefaultInvitationConfig,
  parseGuestNameFromSearch,
  parseInviteIdFromSearch,
  sanitizePhoneHref,
  upsertRsvpByKey,
  validateRsvpInput,
} from './invitation';
import type { RsvpEntry } from '../types/invitation';

const sampleEntries: RsvpEntry[] = [
  { id: '1', guestName: 'An', message: 'Đi nha', status: 'attending', createdAt: '2026-05-01T10:00:00Z' },
  { id: '2', guestName: 'Bình', message: 'Bận thi', status: 'declined', createdAt: '2026-05-02T11:30:00Z' },
  { id: '3', guestName: 'Chi', message: 'Có mặt!', status: 'attending', createdAt: '2026-05-03T12:00:00Z' },
];

test('validateRsvpInput rejects missing name or status', () => {
  const emptyRes = validateRsvpInput('   ', 'Chúc vui vẻ', '');
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.errors.guestName);
  assert.ok(emptyRes.errors.status);

  const okRes = validateRsvpInput('Ngọc Hân', '', 'attending');
  assert.equal(okRes.valid, true);
  assert.deepEqual(okRes.errors, {});
});

test('validateRsvpInput enforces max lengths', () => {
  const res = validateRsvpInput('A'.repeat(65), 'B'.repeat(305), 'declined');
  assert.equal(res.valid, false);
  assert.ok(res.errors.guestName);
  assert.ok(res.errors.message);
});

test('computeRsvpStats and filterRsvps accurately count and filter', () => {
  const stats = computeRsvpStats(sampleEntries);
  assert.deepEqual(stats, { total: 3, attending: 2, declined: 1 });
  assert.equal(filterRsvps(sampleEntries, 'all').length, 3);
  assert.equal(filterRsvps(sampleEntries, 'attending').length, 2);
  assert.equal(filterRsvps(sampleEntries, 'declined').length, 1);
});

test('personalized invite URL builds and parses Vietnamese names cleanly', () => {
  const url = buildPersonalizedInviteUrl('https://example.com/?old=1#section', 'Ngọc Hân');
  assert.ok(url.startsWith('https://example.com/?to='));
  const parsed = parseGuestNameFromSearch(url.slice(url.indexOf('?')));
  assert.equal(parsed, 'Ngọc Hân');
  assert.equal(buildPersonalizedInviteUrl('https://example.com/', '   '), 'https://example.com/');
});

test('short invite URL stays compact with ?i= and skips hash on default config', () => {
  assert.equal(isDefaultInvitationConfig(DEFAULT_INVITATION_CONFIG), true);
  assert.equal(
    buildPersonalizedInviteUrl('https://thi-p-m-i-virid.vercel.app/', '', DEFAULT_INVITATION_CONFIG),
    'https://thi-p-m-i-virid.vercel.app/'
  );

  const edited = {
    ...DEFAULT_INVITATION_CONFIG,
    hostName: 'Gia Khang',
    polaroidImageUrl: `data:image/webp;base64,${'A'.repeat(12000)}`,
  };
  assert.equal(isDefaultInvitationConfig(edited), false);

  const shortUrl = buildPersonalizedInviteUrl('https://thi-p-m-i-virid.vercel.app/', 'Bảo Châu', edited, 'k7m2p9x4');
  assert.ok(shortUrl.startsWith('https://thi-p-m-i-virid.vercel.app/?i=k7m2p9x4&to='));
  assert.ok(!shortUrl.includes('#d='));
  assert.ok(shortUrl.length < 80);
  assert.equal(parseInviteIdFromSearch(shortUrl.slice(shortUrl.indexOf('?'))), 'k7m2p9x4');
  assert.equal(parseInviteIdFromSearch('?i=bad!id'), '');
});

test('encode and decode invitation config preserves Vietnamese text, compact uploaded photos, shareable URLs, and locks plum color', () => {
  const compactWebp = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';
  const compactCustom = {
    ...DEFAULT_INVITATION_CONFIG,
    hostName: 'Gia Khang',
    polaroidImageUrl: compactWebp,
  };
  assert.equal(hasLocalUploadedPhotos(compactCustom), true);
  const compactUrl = buildPersonalizedInviteUrl('https://demo.vercel.app/', 'Bảo Trâm', compactCustom);
  const compactDecoded = decodeInvitationFromToken(
    extractInvitationTokenFromLocation(
      compactUrl.slice(compactUrl.indexOf('?'), compactUrl.indexOf('#')),
      compactUrl.slice(compactUrl.indexOf('#'))
    )
  );
  assert.ok(compactDecoded);
  assert.equal(compactDecoded.polaroidImageUrl, compactWebp);

  const oversized = {
    ...DEFAULT_INVITATION_CONFIG,
    hostName: 'Gia Khang',
    polaroidImageUrl: `data:image/jpeg;base64,${'A'.repeat(25000)}`,
  };
  const oversizedUrl = buildPersonalizedInviteUrl('https://demo.vercel.app/', 'An', oversized);
  const oversizedDecoded = decodeInvitationFromToken(
    extractInvitationTokenFromLocation(
      oversizedUrl.slice(oversizedUrl.indexOf('?'), oversizedUrl.indexOf('#')),
      oversizedUrl.slice(oversizedUrl.indexOf('#'))
    )
  );
  assert.ok(oversizedDecoded);
  assert.equal(oversizedDecoded.polaroidImageUrl, '');

  const custom = {
    ...DEFAULT_INVITATION_CONFIG,
    hostName: 'Gia Khang',
    classNameLabel: 'Lớp 9A3',
    schoolName: 'Trường THCS Nguyễn Du',
    addressText: '123 Lê Lợi, Quận 1, TP.HCM',
    mapQuery: 'Trường THCS Nguyễn Du Quận 1',
    monthLabel: 'Tháng 06',
    dayNumber: '15',
    weekdayLabel: 'Thứ Hai',
    timeLabel: '8 : 30 AM',
    quote: 'Hẹn gặp lại nhau ở buổi chụp kỷ yếu cuối cấp nhé!',
    phoneDisplay: '0987 654 321',
    phoneHref: '0987654321',
    callButtonLabel: 'Gọi Cho Gia Khang',
    polaroidCaption: 'Gia Khang',
    polaroidImageUrl: 'https://example.com/my-photo.jpg',
    themeAccent: 'rose' as const,
  };

  assert.equal(hasLocalUploadedPhotos(custom), false);

  const shareUrl = buildPersonalizedInviteUrl('https://demo.vercel.app/', 'Bảo Trâm', custom);
  const hash = shareUrl.slice(shareUrl.indexOf('#'));
  const search = shareUrl.slice(shareUrl.indexOf('?'), shareUrl.indexOf('#'));
  const token = extractInvitationTokenFromLocation(search, hash);
  const decoded = decodeInvitationFromToken(token);

  assert.ok(decoded);
  assert.equal(decoded.hostName, 'Gia Khang');
  assert.equal(decoded.classNameLabel, 'Lớp 9A3');
  assert.equal(decoded.schoolName, 'Trường THCS Nguyễn Du');
  assert.equal(decoded.dayNumber, '15');
  assert.equal(decoded.themeAccent, 'plum');
  assert.equal(decoded.polaroidImageUrl, 'https://example.com/my-photo.jpg');
  assert.equal(parseGuestNameFromSearch(search), 'Bảo Trâm');
});

test('decodeInvitationFromToken handles corrupted token safely', () => {
  assert.equal(decodeInvitationFromToken('not-valid-base64!!!'), null);
  assert.equal(decodeInvitationFromToken(''), null);
});

test('maps URLs and phone sanitizer encode safely', () => {
  assert.ok(buildGoogleMapsSearchUrl('Trường THCS Chu Văn An').includes(encodeURIComponent('Chu Văn An')));
  assert.ok(buildGoogleMapsEmbedUrl('THCS Nguyễn Du').includes('output=embed'));
  assert.equal(sanitizePhoneHref('+84 912-345 678'), '+84912345678');
});

test('buildRsvpsCsv escapes quotes and includes Vietnamese status', () => {
  const csv = buildRsvpsCsv([
    { id: '1', guestName: 'My "Minh"', message: 'Hẹn gặp lại', status: 'attending', createdAt: '2026-05-01T10:00:00Z' },
  ]);
  assert.ok(csv.includes('"My ""Minh"""'));
  assert.ok(csv.includes('"Tham gia"'));
});

test('formatRelativeVietnameseTime outputs minutes, hours, and days accurately', () => {
  const now = new Date('2026-05-10T12:00:00.000Z').getTime();
  assert.equal(formatRelativeVietnameseTime('2026-05-10T11:59:30.000Z', now), 'Vừa xong');
  assert.equal(formatRelativeVietnameseTime('2026-05-10T11:45:00.000Z', now), '15 phút trước');
  assert.equal(formatRelativeVietnameseTime('2026-05-10T09:00:00.000Z', now), '3 giờ trước');
  assert.equal(formatRelativeVietnameseTime('2026-05-08T12:00:00.000Z', now), '2 ngày trước');
});

test('upsertRsvpByKey replaces previous submission from same IP/key and keeps snapshot', () => {
  const snap = buildInvitationSnapshot({ ...DEFAULT_INVITATION_CONFIG, hostName: 'Ngọc Bích' });
  const existing: RsvpEntry[] = [
    { id: 'old-ip1', guestName: 'Minh', message: 'Đi', status: 'attending', createdAt: '2026-05-01T10:00:00Z', submitterKey: 'ip-1' },
    { id: 'ip2', guestName: 'Lan', message: 'Đi nha', status: 'attending', createdAt: '2026-05-01T09:00:00Z', submitterKey: 'ip-2' },
  ];
  const updated: RsvpEntry = {
    id: 'new-ip1',
    guestName: 'Minh',
    message: 'Đổi ý bận rồi',
    status: 'declined',
    createdAt: '2026-05-01T12:00:00Z',
    updatedAt: '2026-05-01T12:00:00Z',
    submitterKey: 'ip-1',
    invitationSnapshot: snap,
  };

  const result = upsertRsvpByKey(existing, updated, 'ip-1');
  assert.equal(result.replaced, true);
  assert.equal(result.list.length, 2);
  assert.equal(result.list[0].id, 'new-ip1');
  assert.equal(result.list[0].status, 'declined');
  assert.equal(result.list[0].invitationSnapshot?.hostName, 'Ngọc Bích');
  assert.equal(result.list[1].id, 'ip2');
});
