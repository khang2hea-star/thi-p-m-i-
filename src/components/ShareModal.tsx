import { useEffect, useRef, useState } from 'react';
import { X, Copy, Check, AlertCircle } from 'lucide-react';
import type { InvitationConfig } from '../types/invitation';
import {
  buildPersonalizedInviteUrl,
  hasUnsharedLargeLocalPhotos,
  isDefaultInvitationConfig,
} from '../utils/invitation';
import { PolaroidDefaultIllustration } from './YearbookIllustrations';

interface ShareModalProps {
  open: boolean;
  config: InvitationConfig;
  shortInviteId: string | null;
  isEnsuringShortLink?: boolean;
  accentPrimary: string;
  onEnsureShortLink: () => Promise<string | null>;
  onClose: () => void;
}

export function ShareModal({
  open,
  config,
  shortInviteId,
  isEnsuringShortLink = false,
  accentPrimary,
  onEnsureShortLink,
  onClose,
}: ShareModalProps) {
  const [friendName, setFriendName] = useState('');
  const [copied, setCopied] = useState(false);

  const isCustomized = !isDefaultInvitationConfig(config);
  const ensureRef = useRef(onEnsureShortLink);
  ensureRef.current = onEnsureShortLink;
  const attemptedOpenRef = useRef(false);

  useEffect(() => {
    if (!open) {
      attemptedOpenRef.current = false;
      return;
    }
    if (isCustomized && !shortInviteId && !attemptedOpenRef.current) {
      attemptedOpenRef.current = true;
      void ensureRef.current();
    }
  }, [open, isCustomized, shortInviteId]);

  if (!open) return null;

  const baseUrl = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
  const waitingForShortId = isCustomized && !shortInviteId && isEnsuringShortLink;
  const shareUrl = waitingForShortId
    ? 'Đang tạo link ngắn...'
    : buildPersonalizedInviteUrl(baseUrl, friendName, config, shortInviteId);
  const hasTooLargeLocalPhoto = !shortInviteId && hasUnsharedLargeLocalPhotos(config);

  async function handleCopy() {
    let resolvedId = shortInviteId;
    if (!resolvedId && isCustomized) {
      resolvedId = await onEnsureShortLink();
    }
    const finalUrl = buildPersonalizedInviteUrl(baseUrl, friendName, config, resolvedId);
    try {
      await navigator.clipboard.writeText(finalUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      const input = document.getElementById('generated-share-url') as HTMLInputElement | null;
      if (input) {
        input.value = finalUrl;
        input.select();
      }
      document.execCommand?.('copy');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b1026]/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[420px] rounded-2xl bg-[#fff8fb] p-5 shadow-2xl border border-[#ebd1df] animate-sheet-in">
        <div className="flex items-center justify-between mb-4">
          <h2 id="share-modal-title" className="font-display text-xl font-bold text-[#4a2243]">
            Tạo Link Mời Bạn Bè
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ chia sẻ"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#6f3d64] hover:bg-[#f7e2ec] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Messenger-style share card preview matching the opening frame of the video */}
        <div className="mb-3.5 overflow-hidden rounded-xl border border-[#e6cad9] bg-white shadow-sm">
          <div className="h-36 w-full overflow-hidden bg-[#fdeef4]">
            {config.polaroidImageUrl ? (
              <img
                src={config.polaroidImageUrl}
                alt="Xem trước thẻ chia sẻ"
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="h-full w-full scale-110">
                <PolaroidDefaultIllustration name={config.hostName} />
              </div>
            )}
          </div>
          <div className="px-3.5 py-2.5 bg-[#f2f4f7]">
            <p className="text-[11px] text-[#647084] truncate">
              {baseUrl.replace(/^https?:\/\//, '')}
            </p>
            <p className="text-sm font-semibold text-[#1f2937] leading-snug mt-0.5">
              Thư Mời Tham Dự Chụp Hình Kỷ Yếu
            </p>
            <p className="text-xs text-[#4b5563] mt-0.5">
              {friendName.trim()
                ? `Thân mời ${friendName.trim()} đến dự cùng ${config.hostName}!`
                : `Trân trọng kính mời bạn đến dự cùng ${config.hostName}.`}
            </p>
          </div>
        </div>

        {/* Synced status note */}
        <p className="mb-2.5 flex items-start gap-1.5 text-xs text-[#4f2d49]">
          <Check className="h-3.5 w-3.5 text-[#1f8a4e] shrink-0 mt-0.5" />
          <span>
            Link được <strong>rút gọn siêu ngắn</strong> nhưng vẫn giữ đầy đủ ảnh bạn tải lên &amp; mọi nội dung đã chỉnh sửa!
          </span>
        </p>

        {hasTooLargeLocalPhoto && !waitingForShortId && (
          <div className="mb-3 flex items-start gap-2 rounded-lg bg-[#fff3e8] border border-[#f2cda9] px-3 py-2 text-[11px] leading-snug text-[#7a4218]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#c76a22]" />
            <span>
              Có tấm ảnh cũ dung lượng hơi lớn nên chưa gắn vào link dự phòng được. Bạn vào <strong>Chỉnh sửa → Hình ảnh</strong> chọn lại ảnh đó một lần nhé!
            </span>
          </div>
        )}

        <label htmlFor="share-friend-name" className="block text-xs font-semibold text-[#5a2a51] mb-1.5">
          Tên bạn bè được mời (tự điền vào “Thân Mời” &amp; form RSVP)
        </label>
        <input
          id="share-friend-name"
          type="text"
          maxLength={60}
          value={friendName}
          onChange={(e) => setFriendName(e.target.value)}
          placeholder="Ví dụ: Ngọc Hân, Bảo Châu..."
          className="w-full min-h-[44px] rounded-lg border border-[#e3c3d4] bg-white px-3.5 text-sm text-[#3a1935] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8f4c7e]/45 mb-3"
        />

        <div className="flex items-stretch gap-2">
          <input
            id="generated-share-url"
            type="text"
            readOnly
            value={shareUrl}
            aria-label="Đường dẫn lời mời đã tạo"
            className="min-w-0 flex-1 rounded-lg border border-[#e6cad9] bg-[#faf0f5] px-3 text-xs text-[#552d4e] font-mono"
          />
          <button
            type="button"
            disabled={waitingForShortId}
            onClick={() => void handleCopy()}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg px-4 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-65"
            style={{ backgroundColor: accentPrimary }}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                <span>Đã chép</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Chép link</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
