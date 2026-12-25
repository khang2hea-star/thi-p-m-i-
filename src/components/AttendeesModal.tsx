import { useState, useMemo, useEffect } from 'react';
import { X, Search, CheckCircle2, Clock, ChevronRight, ArrowLeft, Trash2, Calendar, MapPin, School, Phone, Sparkles, RefreshCw } from 'lucide-react';
import type { AttendanceStatus, RsvpEntry } from '../types/invitation';
import {
  computeRsvpStats,
  filterRsvps,
  formatRelativeVietnameseTime,
  formatShortVietnameseDate,
} from '../utils/invitation';

interface AttendeesModalProps {
  open: boolean;
  entries: RsvpEntry[];
  accentPrimary: string;
  isLiveSynced?: boolean;
  isRefreshing?: boolean;
  onRefresh?: () => void;
  onClose: () => void;
  onDeleteRsvp: (id: string) => Promise<void>;
}

export function AttendeesModal({
  open,
  entries,
  accentPrimary,
  isLiveSynced = false,
  isRefreshing = false,
  onRefresh,
  onClose,
  onDeleteRsvp,
}: AttendeesModalProps) {
  const [filter, setFilter] = useState<'all' | AttendanceStatus>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!open) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [open]);

  const stats = useMemo(() => computeRsvpStats(entries), [entries]);
  const visibleEntries = useMemo(() => {
    const byStatus = filterRsvps(entries, filter);
    const q = query.trim().toLowerCase();
    if (!q) return byStatus;
    return byStatus.filter(
      (item) =>
        item.guestName.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        (item.invitationSnapshot?.hostName || '').toLowerCase().includes(q) ||
        (item.invitationSnapshot?.classNameLabel || '').toLowerCase().includes(q)
    );
  }, [entries, filter, query]);

  const selectedEntry = useMemo(
    () => (selectedId ? entries.find((item) => item.id === selectedId) || null : null),
    [entries, selectedId]
  );

  if (!open) return null;

  function handleClose() {
    setSelectedId(null);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b1026]/45 backdrop-blur-[2px] p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="attendees-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-[460px] flex-col rounded-2xl bg-[#fff8fb] shadow-2xl border border-[#ebd1df] overflow-hidden animate-sheet-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#edd5e2] bg-white/75">
          <div className="flex items-center gap-2 min-w-0">
            {selectedEntry && (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Quay lại danh sách"
                className="min-h-[36px] min-w-[36px] -ml-1.5 flex items-center justify-center rounded-full text-[#56284c] hover:bg-[#f6e8f1] cursor-pointer"
              >
                <ArrowLeft className="h-4.5 w-4.5" />
              </button>
            )}
            <div className="min-w-0">
              <h2 id="attendees-modal-title" className="font-display text-xl font-bold text-[#4a2243] truncate">
                {selectedEntry ? selectedEntry.guestName : 'Danh Sách Tham Gia'}
              </h2>
              <p className="text-[11px] text-[#7c4d71] tabular-nums flex items-center gap-1.5 flex-wrap">
                {selectedEntry ? (
                  formatRelativeVietnameseTime(selectedEntry.updatedAt || selectedEntry.createdAt, nowMs)
                ) : (
                  <>
                    <span className={`inline-flex items-center gap-1 font-medium ${isLiveSynced ? 'text-[#1e6a40]' : 'text-[#b45309]'}`}>
                      <span
                        className={`h-2 w-2 rounded-full ${isLiveSynced ? 'bg-[#22a45b] animate-pulse' : 'bg-[#d97706]'}`}
                        aria-hidden="true"
                      />
                      <span>{isLiveSynced ? 'Lưu trên máy chủ · trực tiếp' : 'Chưa kết nối máy chủ'}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{stats.attending} đi / {stats.declined} bận</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {!selectedEntry && onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                aria-label="Làm mới danh sách"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full text-[#6f3d64] hover:bg-[#f7e2ec] cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Đóng danh sách tham gia"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#6f3d64] hover:bg-[#f7e2ec] cursor-pointer shrink-0"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!selectedEntry ? (
          <>
            <div className="px-4 pt-3.5 pb-2.5 space-y-2.5 border-b border-[#f0dce7]">
              {/* Search input */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#99688b]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm tên bạn bè..."
                  aria-label="Tìm tên bạn bè"
                  className="w-full min-h-[40px] rounded-lg border border-[#e3c3d4] bg-white pl-9 pr-3 text-sm text-[#3a1935] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8f4c7e]/40"
                />
              </div>

              {/* Filter tabs */}
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#f4e4ed] p-1">
                {[
                  { key: 'all' as const, label: `Tất cả (${stats.total})` },
                  { key: 'attending' as const, label: `Tham gia (${stats.attending})` },
                  { key: 'declined' as const, label: `Bận rồi (${stats.declined})` },
                ].map((item) => {
                  const active = filter === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setFilter(item.key)}
                      className={`min-h-[34px] rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active ? 'text-white shadow-sm' : 'text-[#6c3f62] hover:text-[#3a1935]'
                      }`}
                      style={active ? { backgroundColor: accentPrimary } : undefined}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5" data-testid="attendees-list">
              {!isLiveSynced && (
                <p className="rounded-lg bg-[#fff3e8] border border-[#f2cda9] px-3 py-2 text-[11px] leading-snug text-[#7a4218]">
                  Danh sách này chỉ lưu trên máy chủ để mọi người cùng nhìn thấy (không lưu trên máy cá nhân). Hiện máy chủ chưa được kết nối cơ sở dữ liệu dùng chung.
                </p>
              )}
              {visibleEntries.length === 0 ? (
                <div className="py-10 text-center rounded-xl bg-white/60 border border-dashed border-[#e2bfd1]">
                  <p className="text-sm text-[#78496c]">Chưa có ai trong danh sách này.</p>
                </div>
              ) : (
                visibleEntries.map((entry) => {
                  const ts = entry.updatedAt || entry.createdAt;
                  const attending = entry.status === 'attending';
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setSelectedId(entry.id)}
                      className="w-full text-left flex items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-3 border border-[#edd5e2] hover:border-[#c995b7] shadow-[0_2px_8px_rgba(79,35,71,0.04)] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-[14px] text-[#3a1935] truncate">
                            {entry.guestName}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${
                              attending
                                ? 'bg-[#e8f6ee] text-[#1f6d42]'
                                : 'bg-[#fcebf2] text-[#a52f59]'
                            }`}
                          >
                            {attending ? 'Sẽ tham gia' : 'Bận mất rồi'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#704466] truncate">{entry.message}</p>
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#926286] tabular-nums">
                          <Clock className="h-3 w-3 shrink-0" />
                          <span>{formatRelativeVietnameseTime(ts, nowMs)}</span>
                          {entry.invitationSnapshot && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Có lưu bản thiệp đã chỉnh</span>
                            </>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-[#a37597] shrink-0" />
                    </button>
                  );
                })
              )}
            </div>
          </>
        ) : (
          /* Detail view showing response + exact invitation customization snapshot */
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            <div className="rounded-xl bg-white p-4 border border-[#edd5e2] space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                    selectedEntry.status === 'attending'
                      ? 'bg-[#e8f6ee] text-[#1f6d42]'
                      : 'bg-[#fcebf2] text-[#a52f59]'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    {selectedEntry.status === 'attending'
                      ? 'Mình Nhất Định Sẽ Tham Gia'
                      : 'Sorry Mình Bận Mất Rùi'}
                  </span>
                </span>
                <span className="text-[11px] text-[#835477] tabular-nums">
                  {formatShortVietnameseDate(selectedEntry.updatedAt || selectedEntry.createdAt)}
                </span>
              </div>

              <div className="pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8c5a7f]">
                  Lời nhắn gửi lại
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#3a1935] break-words">
                  “{selectedEntry.message}”
                </p>
              </div>
              <p className="text-[11px] text-[#8f6083]">
                Cập nhật: <strong>{formatRelativeVietnameseTime(selectedEntry.updatedAt || selectedEntry.createdAt, nowMs)}</strong>
              </p>
            </div>

            {/* Snapshot of how they customized the invitation */}
            <div className="rounded-xl bg-white p-4 border border-[#edd5e2] space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#4a2243]">
                <Sparkles className="h-4 w-4 text-[#c2467c]" />
                <span>Bản thiệp người này đã chỉnh</span>
              </div>

              {selectedEntry.invitationSnapshot ? (
                <div className="space-y-2.5 text-xs text-[#4f2848]">
                  {selectedEntry.invitationSnapshot.polaroidImageUrl && (
                    <div className="flex items-center gap-3 pb-1">
                      <img
                        src={selectedEntry.invitationSnapshot.polaroidImageUrl}
                        alt={selectedEntry.invitationSnapshot.polaroidCaption}
                        className="h-16 w-14 rounded-md object-cover border border-[#e3c3d4]"
                      />
                      <div>
                        <p className="text-[11px] text-[#8a5b7d]">Chú thích Polaroid</p>
                        <p className="font-semibold text-[#3a1935]">
                          {selectedEntry.invitationSnapshot.polaroidCaption}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-lg bg-[#faf1f6] px-3 py-2">
                      <p className="text-[10px] text-[#8a5b7d]">Tên chủ thiệp</p>
                      <p className="font-semibold text-[#3a1935] truncate">
                        {selectedEntry.invitationSnapshot.hostName}
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#faf1f6] px-3 py-2">
                      <p className="text-[10px] text-[#8a5b7d]">Lớp</p>
                      <p className="font-semibold text-[#3a1935] truncate">
                        {selectedEntry.invitationSnapshot.classNameLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <School className="h-3.5 w-3.5 mt-0.5 text-[#8c527a] shrink-0" />
                    <span>{selectedEntry.invitationSnapshot.schoolName}</span>
                  </div>

                  <div className="flex items-start gap-2">
                    <Calendar className="h-3.5 w-3.5 mt-0.5 text-[#8c527a] shrink-0" />
                    <span>
                      {selectedEntry.invitationSnapshot.weekdayLabel}, {selectedEntry.invitationSnapshot.dayNumber}{' '}
                      {selectedEntry.invitationSnapshot.monthLabel} · {selectedEntry.invitationSnapshot.timeLabel}
                    </span>
                  </div>

                  <div className="flex items-start gap-2">
                    <MapPin className="h-3.5 w-3.5 mt-0.5 text-[#8c527a] shrink-0" />
                    <span>{selectedEntry.invitationSnapshot.addressText}</span>
                  </div>

                  <div className="flex items-start gap-2">
                    <Phone className="h-3.5 w-3.5 mt-0.5 text-[#8c527a] shrink-0" />
                    <span className="tabular-nums">{selectedEntry.invitationSnapshot.phoneDisplay}</span>
                  </div>

                  <div className="rounded-lg bg-[#faf1f6] px-3 py-2">
                    <p className="text-[10px] text-[#8a5b7d] mb-0.5">Lời nhắn trên thiệp</p>
                    <p className="italic text-[#4f2848]">“{selectedEntry.invitationSnapshot.quote}”</p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#855a79]">
                  Mục này được lưu từ trước nên chưa có bản chụp nội dung thiệp đã chỉnh.
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={async () => {
                  const id = selectedEntry.id;
                  setSelectedId(null);
                  await onDeleteRsvp(id);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b52a53] hover:underline cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Xóa phản hồi này</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="min-h-[38px] rounded-lg px-4 text-xs font-semibold text-white cursor-pointer"
                style={{ backgroundColor: accentPrimary }}
              >
                Quay lại
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
