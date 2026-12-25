import React, { useState, useEffect } from 'react';
import { Check, Download, Trash2, Heart, Users } from 'lucide-react';
import type { AttendanceStatus, RsvpEntry } from '../types/invitation';
import {
  buildRsvpsCsv,
  computeRsvpStats,
  filterRsvps,
  formatRelativeVietnameseTime,
  validateRsvpInput,
} from '../utils/invitation';

interface RsvpGuestbookProps {
  initialGuestName: string;
  entries: RsvpEntry[];
  accentPrimary: string;
  accentHover: string;
  accentBorder: string;
  onSubmitRsvp: (payload: {
    guestName: string;
    message: string;
    status: AttendanceStatus;
  }) => Promise<boolean>;
  onDeleteRsvp: (id: string) => Promise<void>;
  onOpenAttendees?: () => void;
  isAdminMode: boolean;
  isSubmitting: boolean;
  syncNotice?: string | null;
}

const CONFETTI_PIECES = [
  { id: 0, cx: '-95px', cy: '-110px', crot: '-120deg', color: '#f07da8', delay: '0ms' },
  { id: 1, cx: '-55px', cy: '-135px', crot: '95deg', color: '#ffacc9', delay: '40ms' },
  { id: 2, cx: '-15px', cy: '-125px', crot: '-65deg', color: '#7f4071', delay: '80ms' },
  { id: 3, cx: '25px', cy: '-140px', crot: '140deg', color: '#f59ab9', delay: '20ms' },
  { id: 4, cx: '65px', cy: '-115px', crot: '-150deg', color: '#f7c2d7', delay: '60ms' },
  { id: 5, cx: '100px', cy: '-95px', crot: '110deg', color: '#f07da8', delay: '90ms' },
  { id: 6, cx: '-75px', cy: '-85px', crot: '60deg', color: '#9c568e', delay: '110ms' },
  { id: 7, cx: '80px', cy: '-75px', crot: '-90deg', color: '#ffbed4', delay: '70ms' },
];

export function RsvpGuestbook({
  initialGuestName,
  entries,
  accentPrimary,
  accentHover,
  accentBorder,
  onSubmitRsvp,
  onDeleteRsvp,
  onOpenAttendees,
  isAdminMode,
  isSubmitting,
  syncNotice,
}: RsvpGuestbookProps) {
  const [guestName, setGuestName] = useState(initialGuestName);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<AttendanceStatus | ''>('');
  const [errors, setErrors] = useState<{ guestName?: string; message?: string; status?: string }>({});
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [filter, setFilter] = useState<'all' | AttendanceStatus>('all');
  const [hoveredSubmit, setHoveredSubmit] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (initialGuestName && !guestName) {
      setGuestName(initialGuestName);
    }
  }, [initialGuestName, guestName]);

  const stats = computeRsvpStats(entries);
  const filteredEntries = filterRsvps(entries, filter);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const validation = validateRsvpInput(guestName, message, status);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    const ok = await onSubmitRsvp({
      guestName: guestName.trim(),
      message: message.trim() || (status === 'attending' ? 'Hẹn gặp lại bạn ở buổi chụp nhé!' : 'Tiếc quá, hẹn bạn dịp khác nha!'),
      status: status as AttendanceStatus,
    });

    if (ok) {
      setJustSubmitted(true);
      setMessage('');
      setStatus('');
      window.setTimeout(() => setJustSubmitted(false), 3800);
    }
  }

  function handleExportCsv() {
    const csv = '\uFEFF' + buildRsvpsCsv(entries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'danh-sach-ky-yeu.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <section id="rsvp" className="relative px-5 sm:px-8 pt-6 pb-8">
      {/* Torn paper banner matching video */}
      <div className="mb-7 flex justify-start">
        <div
          className="torn-paper-banner inline-flex items-center px-6 sm:px-8 py-2.5 sm:py-3"
          style={{ backgroundColor: accentPrimary }}
        >
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-[0.04em] text-white">
            XÁC NHẬN THAM DỰ
          </h2>
        </div>
      </div>

      {/* RSVP Form */}
      <form onSubmit={handleSubmit} className="relative mx-auto max-w-[420px] space-y-4" noValidate>
        {/* Name input */}
        <div>
          <label htmlFor="rsvp-name" className="sr-only">
            Tên Của Bạn
          </label>
          <input
            id="rsvp-name"
            type="text"
            value={guestName}
            maxLength={60}
            onChange={(e) => {
              setGuestName(e.target.value);
              if (errors.guestName) setErrors((prev) => ({ ...prev, guestName: undefined }));
            }}
            placeholder="Tên Của Bạn"
            className="w-full min-h-[48px] rounded-[6px] bg-white/95 px-4 py-3 text-[15px] text-[#3a1935] placeholder:text-[#845779] border-[1.5px] shadow-[0_3px_10px_rgba(79,35,71,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a85c91]/50 transition-shadow"
            style={{ borderColor: errors.guestName ? '#c83e63' : accentBorder }}
          />
          {errors.guestName && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-[#b52a53] px-1">
              {errors.guestName}
            </p>
          )}
        </div>

        {/* Message input */}
        <div>
          <label htmlFor="rsvp-message" className="sr-only">
            Lời Chúc Của Bạn
          </label>
          <textarea
            id="rsvp-message"
            rows={2}
            value={message}
            maxLength={300}
            onChange={(e) => {
              setMessage(e.target.value);
              if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
            }}
            placeholder="Lời Chúc Của Bạn"
            className="w-full min-h-[54px] resize-none rounded-[6px] bg-white/95 px-4 py-3 text-[15px] text-[#3a1935] placeholder:text-[#845779] border-[1.5px] shadow-[0_3px_10px_rgba(79,35,71,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a85c91]/50 transition-shadow"
            style={{ borderColor: errors.message ? '#c83e63' : accentBorder }}
          />
          {errors.message && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-[#b52a53] px-1">
              {errors.message}
            </p>
          )}
        </div>

        {/* Radio choice box matching video */}
        <fieldset
          className="rounded-[6px] bg-white/95 px-4 py-3.5 border-[1.5px] shadow-[0_3px_10px_rgba(79,35,71,0.06)] space-y-2.5"
          style={{ borderColor: errors.status ? '#c83e63' : accentBorder }}
        >
          <legend className="sr-only">Trạng thái tham dự</legend>

          <label className="flex items-center gap-3 min-h-[40px] cursor-pointer text-[15px] font-medium text-[#4a2243] hover:text-[#2f122a]">
            <input
              type="radio"
              name="attendance"
              value="attending"
              checked={status === 'attending'}
              onChange={() => {
                setStatus('attending');
                if (errors.status) setErrors((prev) => ({ ...prev, status: undefined }));
              }}
              className="h-4.5 w-4.5 accent-[#56284c] cursor-pointer shrink-0"
            />
            <span>Mình Nhất Định Sẽ Tham Gia</span>
          </label>

          <label className="flex items-center gap-3 min-h-[40px] cursor-pointer text-[15px] font-medium text-[#4a2243] hover:text-[#2f122a]">
            <input
              type="radio"
              name="attendance"
              value="declined"
              checked={status === 'declined'}
              onChange={() => {
                setStatus('declined');
                if (errors.status) setErrors((prev) => ({ ...prev, status: undefined }));
              }}
              className="h-4.5 w-4.5 accent-[#56284c] cursor-pointer shrink-0"
            />
            <span>Sorry Mình Bận Mất Rùi</span>
          </label>
        </fieldset>
        {errors.status && (
          <p role="alert" className="-mt-2 text-xs font-medium text-[#b52a53] px-1">
            {errors.status}
          </p>
        )}

        {/* Submit button with confetti burst */}
        <div className="relative pt-1">
          {justSubmitted && (
            <div className="pointer-events-none absolute left-1/2 top-2 z-20" aria-hidden="true">
              {CONFETTI_PIECES.map((piece) => (
                <Heart
                  key={piece.id}
                  className="animate-confetti-pop absolute h-4 w-4 fill-current"
                  style={
                    {
                      color: piece.color,
                      '--cx': piece.cx,
                      '--cy': piece.cy,
                      '--crot': piece.crot,
                      animationDelay: piece.delay,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            onMouseEnter={() => setHoveredSubmit(true)}
            onMouseLeave={() => setHoveredSubmit(false)}
            className="w-full min-h-[50px] rounded-[8px] px-6 py-3 text-[15px] font-semibold tracking-[0.02em] text-white shadow-[0_6px_18px_rgba(86,40,76,0.28)] active:scale-[0.985] transition-all duration-200 cursor-pointer disabled:opacity-65 disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#56284c]"
            style={{ backgroundColor: hoveredSubmit ? accentHover : accentPrimary }}
          >
            {isSubmitting ? 'Đang gửi lời chúc...' : 'Gửi Lời Chúc'}
          </button>
        </div>

        {/* Success confirmation banner */}
        {justSubmitted && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-[8px] bg-white/90 border border-[#efc4d7] px-4 py-2.5 text-sm font-medium text-[#56284c] shadow-sm animate-sheet-in"
          >
            <Check className="h-4 w-4 text-[#c2467c] shrink-0" />
            <span>Đã nhận lời chúc & xác nhận của bạn rồi nha!</span>
            {onOpenAttendees && (
              <button
                type="button"
                onClick={onOpenAttendees}
                className="text-xs font-semibold underline text-[#b63c71] hover:text-[#56284c] cursor-pointer"
              >
                Xem danh sách
              </button>
            )}
          </div>
        )}

        {syncNotice && (
          <p className="text-center text-xs text-[#7c4d6e]">{syncNotice}</p>
        )}
      </form>

      {/* Guestbook Wishes & Counts */}
      <div className="mx-auto mt-10 max-w-[460px] pt-6 border-t border-[#e7c4d5]/80">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <div>
            <h3 className="font-display text-xl font-bold text-[#4a2243]">
              Sổ Lưu Bút Bạn Bè
            </h3>
            <p className="text-xs text-[#78496c] tabular-nums mt-0.5">
              <span>{stats.total} lời nhắn</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>{stats.attending} tham gia</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>{stats.declined} bận rồi</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onOpenAttendees && (
              <button
                type="button"
                onClick={onOpenAttendees}
                className="inline-flex items-center gap-1.5 min-h-[34px] rounded-full bg-white/90 border border-[#e3c3d4] px-3 text-xs font-semibold text-[#56284c] hover:bg-white cursor-pointer whitespace-nowrap shrink-0"
              >
                <Users className="h-3.5 w-3.5" />
                <span>Xem ai đi</span>
              </button>
            )}
            {entries.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-2 text-xs font-medium text-[#5c2c52] hover:text-[#3a1935] underline-offset-4 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                aria-label="Xuất danh sách xác nhận ra file CSV"
              >
                <Download className="h-3.5 w-3.5" />
                <span>CSV</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter tabs */}
        <div
          className="inline-flex items-center gap-1 rounded-[8px] bg-white/70 p-1 border border-[#ead0de] mb-4"
          role="tablist"
          aria-label="Lọc danh sách lời chúc"
        >
          {[
            { key: 'all' as const, label: `Tất cả (${stats.total})` },
            { key: 'attending' as const, label: `Tham gia (${stats.attending})` },
            { key: 'declined' as const, label: `Bận rồi (${stats.declined})` },
          ].map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.key)}
                className={`min-h-[34px] rounded-[6px] px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-white shadow-sm'
                    : 'text-[#6c3f62] hover:text-[#3a1935]'
                }`}
                style={active ? { backgroundColor: accentPrimary } : undefined}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Wishes list */}
        {filteredEntries.length === 0 ? (
          <div className="py-8 text-center rounded-[10px] bg-white/55 border border-dashed border-[#e2bfd1]">
            <p className="text-sm text-[#78496c]">
              Chưa có lời nhắn nào trong mục này. Hãy là người đầu tiên gửi lời chúc nha!
            </p>
          </div>
        ) : (
          <ul className="space-y-3" data-testid="guestbook-list">
            {filteredEntries.map((entry) => (
              <li
                key={entry.id}
                className="rounded-[10px] bg-white/85 px-4 py-3.5 border border-[#edd5e2] shadow-[0_3px_12px_rgba(79,35,71,0.05)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-semibold text-[14px] text-[#3a1935]">
                        {entry.guestName}
                      </span>
                      <span className="text-[11px] text-[#835477]">
                        <span aria-hidden="true">· </span>
                        {entry.status === 'attending' ? 'Sẽ tham gia' : 'Bận mất rồi'}
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">
                          {formatRelativeVietnameseTime(entry.updatedAt || entry.createdAt, nowMs)}
                        </span>
                      </span>
                    </div>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-[#552d4e] break-words">
                      {entry.message}
                    </p>
                  </div>

                  {isAdminMode && (
                    <button
                      type="button"
                      onClick={() => void onDeleteRsvp(entry.id)}
                      aria-label={`Xóa lời nhắn của ${entry.guestName}`}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-[#9e668e] hover:text-[#b52a53] hover:bg-[#fdebf2] transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
