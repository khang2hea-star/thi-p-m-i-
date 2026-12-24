import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_INVITATION_CONFIG,
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsSearchUrl,
  buildPersonalizedInviteUrl,
  buildRsvpsCsv,
  computeRsvpStats,
  decodeInvitationFromToken,
  extractInvitationTokenFromLocation,
  filterRsvps,
  hasLocalUploadedPhotos,
  parseGuestNameFromSearch,
  sanitizePhoneHref,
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

test('encode and decode invitation config preserves Vietnamese text and excludes local data images', () => {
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
    polaroidImageUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
    themeAccent: 'rose' as const,
  };

  assert.equal(hasLocalUploadedPhotos(custom), true);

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
  assert.equal(decoded.themeAccent, 'rose');
  assert.equal(decoded.polaroidImageUrl, '');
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
