import React, { useState, useRef } from 'react';
import { X, Upload, RotateCcw, Check } from 'lucide-react';
import type { InvitationConfig } from '../types/invitation';
import { THEME_ACCENT_PALETTE, sanitizePhoneHref } from '../utils/invitation';

interface EditorDrawerProps {
  open: boolean;
  config: InvitationConfig;
  isSaving: boolean;
  onClose: () => void;
  onSave: (nextConfig: InvitationConfig) => Promise<void>;
  onResetDefaults: () => Promise<void>;
}

/** Compress uploaded photos in-browser so they fit cleanly in storage without huge payloads */
function resizeImageToDataUrl(file: File, maxWidth = 960, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Không thể xử lý ảnh'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Tệp ảnh không hợp lệ'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh'));
    reader.readAsDataURL(file);
  });
}

export function EditorDrawer({
  open,
  config,
  isSaving,
  onClose,
  onSave,
  onResetDefaults,
}: EditorDrawerProps) {
  const [tab, setTab] = useState<'info' | 'photos' | 'theme'>('info');
  const [draft, setDraft] = useState<InvitationConfig>(config);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const prevOpenRef = useRef(false);

  if (open && !prevOpenRef.current) {
    setDraft(config);
    setUploadError(null);
    setUploadNotice(null);
    setUploadingSlot(null);
    setSavedToast(false);
  }
  prevOpenRef.current = open;

  if (!open) return null;

  async function uploadPhotoToServer(dataUrl: string): Promise<{ url: string; shared: boolean; needsStorage?: boolean }> {
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      if (res.ok) {
        const data = (await res.json()) as { url?: string };
        if (data.url) {
          return { url: data.url, shared: true };
        }
      }
      if (res.status === 503) {
        return { url: dataUrl, shared: false, needsStorage: true };
      }
    } catch {
      // Fallback to local data URL preview if offline
    }
    return { url: dataUrl, shared: false };
  }

  async function handlePolaroidUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadNotice(null);
    setUploadingSlot('polaroid');
    try {
      const dataUrl = await resizeImageToDataUrl(file, 840, 0.84);
      const uploaded = await uploadPhotoToServer(dataUrl);
      setDraft((prev) => ({ ...prev, polaroidImageUrl: uploaded.url }));
      if (uploaded.shared) {
        setUploadNotice('Đã tải ảnh lên thành công! Bấm "Lưu thiệp" rồi gửi link là bạn bè cũng thấy ảnh này.');
      } else if (uploaded.needsStorage) {
        setUploadError('Để lưu ảnh cho mọi người cùng xem trên Vercel, hãy bật Storage → Blob (miễn phí) trong trang Vercel rồi Redeploy — hoặc dán link ảnh https://... bên dưới.');
      } else {
        setUploadError('Ảnh đang lưu tạm trên máy này vì chưa kết nối được kho lưu ảnh online.');
      }
    } catch {
      setUploadError('Không đọc được ảnh này, bạn thử chọn tệp JPG hoặc PNG nhé.');
    } finally {
      setUploadingSlot(null);
      e.target.value = '';
    }
  }

  async function handleFilmUpload(index: number, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadNotice(null);
    setUploadingSlot(`film-${index}`);
    try {
      const dataUrl = await resizeImageToDataUrl(file, 640, 0.8);
      const uploaded = await uploadPhotoToServer(dataUrl);
      setDraft((prev) => {
        const nextPhotos = prev.filmPhotos.map((p, i) => (i === index ? { ...p, url: uploaded.url } : p));
        return { ...prev, filmPhotos: nextPhotos };
      });
      if (uploaded.shared) {
        setUploadNotice('Đã tải ảnh lên thành công! Bấm "Lưu thiệp" rồi gửi link là bạn bè cũng thấy ảnh này.');
      } else if (uploaded.needsStorage) {
        setUploadError('Để lưu ảnh cho mọi người cùng xem trên Vercel, hãy bật Storage → Blob (miễn phí) trong trang Vercel rồi Redeploy — hoặc dán link ảnh https://... bên dưới.');
      } else {
        setUploadError('Ảnh đang lưu tạm trên máy này vì chưa kết nối được kho lưu ảnh online.');
      }
    } catch {
      setUploadError('Không đọc được ảnh này, bạn thử chọn tệp JPG hoặc PNG nhé.');
    } finally {
      setUploadingSlot(null);
      e.target.value = '';
    }
  }

  async function handleSaveClick() {
    const normalized: InvitationConfig = {
      ...draft,
      hostName: draft.hostName.trim() || 'Minh Anh',
      polaroidCaption: draft.polaroidCaption.trim() || draft.hostName.trim() || 'Minh Anh',
      callButtonLabel: draft.callButtonLabel.trim() || `Gọi Cho ${draft.hostName.trim() || 'Mình'}`,
      phoneHref: sanitizePhoneHref(draft.phoneDisplay || draft.phoneHref),
      updatedAt: new Date().toISOString(),
    };
    await onSave(normalized);
    setSavedToast(true);
    window.setTimeout(() => {
      setSavedToast(false);
      onClose();
    }, 650);
  }

  const inputClass =
    'w-full min-h-[42px] rounded-lg border border-[#e3c3d4] bg-white px-3 py-2 text-sm text-[#3a1935] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8f4c7e]/45';
  const labelClass = 'block text-xs font-semibold text-[#5a2a51] mb-1';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#2b1026]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex h-full w-full max-w-[430px] flex-col bg-[#fff7fb] shadow-2xl border-l border-[#ebd1df] animate-sheet-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#edd5e2]">
          <h2 id="editor-drawer-title" className="font-display text-xl font-bold text-[#4a2243]">
            Chỉnh Sửa Thiệp
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng chỉnh sửa"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#6f3d64] hover:bg-[#f7e2ec] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="px-5 pt-3.5">
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#f4e4ed] p-1">
            {[
              { id: 'info' as const, label: 'Thông tin' },
              { id: 'photos' as const, label: 'Hình ảnh' },
              { id: 'theme' as const, label: 'Màu sắc' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-white text-[#4a2243] shadow-sm'
                    : 'text-[#7c4d71] hover:text-[#4a2243]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {tab === 'info' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ed-hostName" className={labelClass}>Tên của bạn</label>
                  <input
                    id="ed-hostName"
                    type="text"
                    value={draft.hostName}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        hostName: e.target.value,
                        polaroidCaption: e.target.value,
                        callButtonLabel: `Gọi Cho ${e.target.value || 'Mình'}`,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ed-class" className={labelClass}>Lớp học</label>
                  <input
                    id="ed-class"
                    type="text"
                    value={draft.classNameLabel}
                    onChange={(e) => setDraft((prev) => ({ ...prev, classNameLabel: e.target.value }))}
                    className={inputClass}
                    placeholder="Lớp 9A1"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ed-school" className={labelClass}>Trường THCS (cấp 2)</label>
                <input
                  id="ed-school"
                  type="text"
                  value={draft.schoolName}
                  onChange={(e) => setDraft((prev) => ({ ...prev, schoolName: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="ed-address" className={labelClass}>Địa chỉ hiển thị</label>
                <input
                  id="ed-address"
                  type="text"
                  value={draft.addressText}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      addressText: e.target.value,
                      mapQuery: e.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ed-month" className={labelClass}>Tháng</label>
                  <input
                    id="ed-month"
                    type="text"
                    value={draft.monthLabel}
                    onChange={(e) => setDraft((prev) => ({ ...prev, monthLabel: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ed-day" className={labelClass}>Ngày</label>
                  <input
                    id="ed-day"
                    type="text"
                    value={draft.dayNumber}
                    onChange={(e) => setDraft((prev) => ({ ...prev, dayNumber: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ed-weekday" className={labelClass}>Thứ</label>
                  <input
                    id="ed-weekday"
                    type="text"
                    value={draft.weekdayLabel}
                    onChange={(e) => setDraft((prev) => ({ ...prev, weekdayLabel: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ed-time" className={labelClass}>Giờ hẹn</label>
                  <input
                    id="ed-time"
                    type="text"
                    value={draft.timeLabel}
                    onChange={(e) => setDraft((prev) => ({ ...prev, timeLabel: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ed-quote" className={labelClass}>Lời nhắn trên thiệp</label>
                <textarea
                  id="ed-quote"
                  rows={2}
                  value={draft.quote}
                  onChange={(e) => setDraft((prev) => ({ ...prev, quote: e.target.value }))}
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div>
                <label htmlFor="ed-phone" className={labelClass}>Số điện thoại liên hệ</label>
                <input
                  id="ed-phone"
                  type="tel"
                  value={draft.phoneDisplay}
                  onChange={(e) => setDraft((prev) => ({ ...prev, phoneDisplay: e.target.value }))}
                  className={inputClass}
                  placeholder="0912 345 678"
                />
              </div>
            </>
          )}

          {tab === 'photos' && (
            <div className="space-y-4">
              {uploadNotice && (
                <p role="status" className="rounded-lg bg-[#e9f7ef] border border-[#b9e2ca] px-3 py-2 text-xs font-medium text-[#1e6a40]">
                  {uploadNotice}
                </p>
              )}

              {uploadError && (
                <p role="alert" className="rounded-lg bg-[#fdebf2] px-3 py-2 text-xs font-medium text-[#b52a53]">
                  {uploadError}
                </p>
              )}

              <div className="rounded-xl bg-white p-3.5 border border-[#edd5e2] space-y-2.5">
                <p className="text-xs font-semibold text-[#5a2a51]">Ảnh Polaroid chính</p>
                <div className="flex items-center gap-3">
                  <div className="h-16 w-14 rounded bg-[#fdeef4] border border-[#e3c3d4] overflow-hidden shrink-0 flex items-center justify-center text-[11px] text-[#8f5e80]">
                    {draft.polaroidImageUrl ? (
                      <img src={draft.polaroidImageUrl} alt="Ảnh Polaroid xem trước" className="h-full w-full object-cover" />
                    ) : (
                      'Mặc định'
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <label className="inline-flex items-center gap-1.5 min-h-[38px] rounded-lg bg-[#f6e8f1] px-3 text-xs font-semibold text-[#4a2243] hover:bg-[#edd4e4] cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{uploadingSlot === 'polaroid' ? 'Đang tải lên...' : 'Tải ảnh lên'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingSlot !== null}
                        onChange={(e) => void handlePolaroidUpload(e)}
                        className="sr-only"
                      />
                    </label>
                    {draft.polaroidImageUrl && (
                      <button
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, polaroidImageUrl: '' }))}
                        className="block text-[11px] text-[#8c527a] hover:underline cursor-pointer"
                      >
                        Dùng lại ảnh minh họa mặc định
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label htmlFor="ed-polaroid-url" className="block text-[11px] font-medium text-[#6f3f64] mb-1">
                    Hoặc dán link ảnh (`https://...`) để bạn bè mở link cũng thấy:
                  </label>
                  <input
                    id="ed-polaroid-url"
                    type="url"
                    value={draft.polaroidImageUrl.startsWith('data:') ? '' : draft.polaroidImageUrl}
                    onChange={(e) => setDraft((prev) => ({ ...prev, polaroidImageUrl: e.target.value }))}
                    placeholder="https://i.imgur.com/..."
                    className="w-full min-h-[36px] rounded-lg border border-[#e3c3d4] bg-[#fffafd] px-2.5 text-xs text-[#3a1935]"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#5a2a51]">5 ảnh trên cuộn phim 35mm</p>
                {draft.filmPhotos.map((photo, index) => (
                  <div
                    key={photo.id}
                    className="rounded-xl bg-white p-3 border border-[#edd5e2] space-y-2"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-16 rounded bg-[#2a1d28] overflow-hidden shrink-0 flex items-center justify-center text-[10px] text-white/80">
                        {photo.url ? (
                          <img src={photo.url} alt={photo.caption} className="h-full w-full object-cover" />
                        ) : (
                          `Khung ${index + 1}`
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <input
                          type="text"
                          value={photo.caption}
                          aria-label={`Chú thích ảnh ${index + 1}`}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraft((prev) => ({
                              ...prev,
                              filmPhotos: prev.filmPhotos.map((p, i) => (i === index ? { ...p, caption: val } : p)),
                            }));
                          }}
                          className="w-full rounded border border-[#e6cad9] px-2 py-1 text-xs text-[#3a1935]"
                        />
                        <div className="flex items-center gap-3">
                          <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5a2a51] hover:underline cursor-pointer">
                            <Upload className="h-3 w-3" />
                            <span>{uploadingSlot === `film-${index}` ? 'Đang tải...' : 'Đổi ảnh'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingSlot !== null}
                              onChange={(e) => void handleFilmUpload(index, e)}
                              className="sr-only"
                            />
                          </label>
                          {photo.url && (
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  filmPhotos: prev.filmPhotos.map((p, i) => (i === index ? { ...p, url: '' } : p)),
                                }))
                              }
                              className="text-[11px] text-[#8c527a] hover:underline cursor-pointer"
                            >
                              Gỡ
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    <input
                      type="url"
                      aria-label={`Link ảnh khung ${index + 1}`}
                      value={photo.url.startsWith('data:') ? '' : photo.url}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          filmPhotos: prev.filmPhotos.map((p, i) => (i === index ? { ...p, url: val } : p)),
                        }));
                      }}
                      placeholder="Hoặc dán link ảnh https://..."
                      className="w-full min-h-[32px] rounded border border-[#e6cad9] bg-[#fffafd] px-2 text-[11px] text-[#3a1935]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'theme' && (
            <div className="space-y-4">
              <p className="text-sm text-[#6b3c60]">
                Chọn tông màu nhấn cho dải giấy rách, viền khung và các nút chính trên thiệp:
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                {(Object.keys(THEME_ACCENT_PALETTE) as Array<InvitationConfig['themeAccent']>).map((key) => {
                  const palette = THEME_ACCENT_PALETTE[key];
                  const active = draft.themeAccent === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, themeAccent: key }))}
                      className={`flex items-center justify-between rounded-xl px-4 py-3 border text-left transition-colors cursor-pointer ${
                        active ? 'bg-white shadow-sm' : 'bg-white/60 hover:bg-white'
                      }`}
                      style={{ borderColor: active ? palette.primary : '#ead0de' }}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className="h-6 w-6 rounded-full border border-white shadow-sm"
                          style={{ backgroundColor: palette.primary }}
                        />
                        <span className="text-sm font-semibold text-[#3a1935]">{palette.label}</span>
                      </span>
                      {active && <Check className="h-4 w-4 text-[#4a2243]" />}
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[#edd5e2]">
                <button
                  type="button"
                  onClick={() => void onResetDefaults()}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#8c527a] hover:text-[#b52a53] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Khôi phục nội dung mẫu ban đầu</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 px-5 py-4 border-t border-[#edd5e2] bg-white/85">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] flex-1 rounded-lg border border-[#dfbfd0] px-4 text-sm font-medium text-[#5a2a51] hover:bg-[#faf0f5] cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleSaveClick()}
            className="min-h-[44px] flex-[1.6] inline-flex items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-semibold text-white shadow-sm cursor-pointer disabled:opacity-65"
            style={{ backgroundColor: THEME_ACCENT_PALETTE[draft.themeAccent].primary }}
          >
            {savedToast ? (
              <>
                <Check className="h-4 w-4" />
                <span>Đã lưu!</span>
              </>
            ) : isSaving ? (
              'Đang lưu...'
            ) : (
              'Lưu thiệp'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
