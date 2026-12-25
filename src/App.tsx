import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Pencil, Share2, Users, Volume2, VolumeX } from 'lucide-react';
import type { AttendanceStatus, InvitationConfig, RsvpEntry } from './types/invitation';
import {
  DEFAULT_INVITATION_CONFIG,
  INITIAL_SEED_RSVPS,
  THEME_ACCENT_PALETTE,
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsSearchUrl,
  buildInvitationSnapshot,
  decodeInvitationFromToken,
  encodeInvitationToToken,
  extractInvitationTokenFromLocation,
  parseGuestNameFromSearch,
  sanitizePhoneHref,
  upsertRsvpByKey,
} from './utils/invitation';
import {
  CallButtonSticker,
  CandyCaneSticker,
  ChibiGirlSticker,
  GhostBowSticker,
  GhostSunglassesSticker,
  HeartSticker,
  LollipopSticker,
  PopsicleSticker,
  QuotePhoneDoodle,
  StarDoodle,
  WrappedCandySticker,
} from './components/Stickers';
import { PolaroidDefaultIllustration } from './components/YearbookIllustrations';
import { FilmStrip } from './components/FilmStrip';
import { RsvpGuestbook } from './components/RsvpGuestbook';
import { EditorDrawer } from './components/EditorDrawer';
import { ShareModal } from './components/ShareModal';
import { PhotoLightbox } from './components/PhotoLightbox';
import { AttendeesModal } from './components/AttendeesModal';

const LOCAL_CONFIG_KEY = 'ky-yeu-config-v2';
const LEGACY_CONFIG_KEY = 'ky-yeu-config-v1';
const LOCAL_RSVPS_KEY = 'ky-yeu-rsvps-v1';
const LOCAL_CLIENT_KEY = 'ky-yeu-client-id-v1';
const RSVP_CHANNEL_NAME = 'ky-yeu-rsvps-sync';
const BG_MUSIC_PRIMARY = '/bg-music.mp3';
const BG_MUSIC_FALLBACK = '/assets/aistudio/Following_-_Watch_videos_from_creators_you_follow_-_TikTok_6d2464f0.mp3';

function stripSampleEntries(list: RsvpEntry[]): RsvpEntry[] {
  return list.filter((item) => item && typeof item.id === 'string' && !item.id.startsWith('seed-'));
}

function getOrCreateClientKey(): string {
  try {
    const existing = localStorage.getItem(LOCAL_CLIENT_KEY);
    if (existing) return existing;
    const generated = `dev-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem(LOCAL_CLIENT_KEY, generated);
    return generated;
  } catch {
    return 'dev-local';
  }
}

function enforceLockedColor(cfg: InvitationConfig): InvitationConfig {
  return {
    ...DEFAULT_INVITATION_CONFIG,
    ...cfg,
    themeAccent: 'plum',
    filmPhotos:
      Array.isArray(cfg.filmPhotos) && cfg.filmPhotos.length === 5
        ? cfg.filmPhotos
        : DEFAULT_INVITATION_CONFIG.filmPhotos,
  };
}

function readInitialConfig(): InvitationConfig {
  if (typeof window !== 'undefined') {
    // Wipe legacy v1 storage so every browser resets cleanly to the original blush-pink background & default art
    try {
      localStorage.removeItem(LEGACY_CONFIG_KEY);
    } catch {
      // ignore storage errors
    }
    const token = extractInvitationTokenFromLocation(window.location.search, window.location.hash);
    if (token) {
      const fromUrl = decodeInvitationFromToken(token);
      if (fromUrl) {
        return enforceLockedColor(fromUrl);
      }
    }
  }
  try {
    const saved = localStorage.getItem(LOCAL_CONFIG_KEY);
    if (saved) return enforceLockedColor(JSON.parse(saved) as InvitationConfig);
  } catch {
    // ignore storage errors
  }
  return DEFAULT_INVITATION_CONFIG;
}

export default function App() {
  const [hasUrlConfig] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const token = extractInvitationTokenFromLocation(window.location.search, window.location.hash);
    return Boolean(token && decodeInvitationFromToken(token));
  });

  const [config, setConfig] = useState<InvitationConfig>(readInitialConfig);

  const [rsvps, setRsvps] = useState<RsvpEntry[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_RSVPS_KEY);
      if (saved) return stripSampleEntries(JSON.parse(saved) as RsvpEntry[]);
    } catch {
      // ignore storage errors
    }
    return INITIAL_SEED_RSVPS;
  });

  const [guestNameParam] = useState<string>(() =>
    typeof window !== 'undefined' ? parseGuestNameFromSearch(window.location.search) : ''
  );

  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<'info' | 'photos'>('info');
  const [shareOpen, setShareOpen] = useState(false);
  const [attendeesOpen, setAttendeesOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [musicSrc, setMusicSrc] = useState(BG_MUSIC_PRIMARY);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [userManuallyPaused, setUserManuallyPaused] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [isSubmittingRsvp, setIsSubmittingRsvp] = useState(false);
  const [isLiveSynced, setIsLiveSynced] = useState(false);
  const [isRefreshingRsvps, setIsRefreshingRsvps] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userPausedRef = useRef(false);
  const broadcastRef = useRef<BroadcastChannel | null>(null);

  function applyRealRsvps(list: RsvpEntry[], broadcast = false) {
    const realOnly = stripSampleEntries(list);
    setRsvps(realOnly);
    try {
      localStorage.setItem(LOCAL_RSVPS_KEY, JSON.stringify(realOnly));
    } catch {
      // ignore quota errors
    }
    if (broadcast) {
      try {
        broadcastRef.current?.postMessage({ type: 'rsvps-updated', rsvps: realOnly });
      } catch {
        // ignore channel errors
      }
    }
  }

  async function refreshRsvpsNow(showSpinner = false) {
    if (showSpinner) setIsRefreshingRsvps(true);
    try {
      const res = await fetch('/api/rsvps', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { rsvps?: RsvpEntry[] };
        if (Array.isArray(data.rsvps)) {
          applyRealRsvps(data.rsvps);
          setIsLiveSynced(true);
          return true;
        }
      }
      setIsLiveSynced(false);
      return false;
    } catch {
      setIsLiveSynced(false);
      return false;
    } finally {
      if (showSpinner) setIsRefreshingRsvps(false);
    }
  }

  // Sync invitation & real-time public attendee list (BroadcastChannel + SSE stream + 5s polling fallback)
  useEffect(() => {
    let active = true;
    let eventSource: EventSource | null = null;

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const channel = new BroadcastChannel(RSVP_CHANNEL_NAME);
        broadcastRef.current = channel;
        channel.onmessage = (evt) => {
          const msg = evt.data as { type?: string; rsvps?: RsvpEntry[] };
          if (active && msg?.type === 'rsvps-updated' && Array.isArray(msg.rsvps)) {
            setRsvps(stripSampleEntries(msg.rsvps));
          }
        };
      } catch {
        // ignore unsupported environments
      }
    }

    async function loadInitial() {
      const gotRsvps = await refreshRsvpsNow(false);
      if (!active) return;
      try {
        const res = await fetch('/api/state', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as {
          invitation?: InvitationConfig;
          rsvps?: RsvpEntry[];
        };
        if (!active) return;
        if (data.invitation && !hasUrlConfig) {
          const locked = enforceLockedColor(data.invitation);
          setConfig(locked);
          try {
            localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify(locked));
          } catch {
            // ignore quota errors
          }
        }
        if (!gotRsvps && Array.isArray(data.rsvps)) {
          applyRealRsvps(data.rsvps);
          setIsLiveSynced(true);
        }
      } catch {
        // static Vercel / offline keeps local state
      }
    }
    void loadInitial();

    // Instant live push stream (works on Express server; cleanly falls back to polling on Vercel serverless)
    if (typeof EventSource !== 'undefined') {
      try {
        eventSource = new EventSource('/api/rsvps/stream');
        eventSource.onmessage = (evt) => {
          try {
            const payload = JSON.parse(evt.data) as { rsvps?: RsvpEntry[] };
            if (active && Array.isArray(payload.rsvps)) {
              applyRealRsvps(payload.rsvps);
              setIsLiveSynced(true);
            }
          } catch {
            // ignore malformed event
          }
        };
        eventSource.onerror = () => {
          eventSource?.close();
          eventSource = null;
        };
      } catch {
        eventSource = null;
      }
    }

    // Real-time polling every 5 seconds while tab is visible (keeps Vercel serverless live across all phones)
    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshRsvpsNow(false);
      }
    }, 5000);

    const onVisibleOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void refreshRsvpsNow(false);
      }
    };
    window.addEventListener('focus', onVisibleOrFocus);
    document.addEventListener('visibilitychange', onVisibleOrFocus);

    return () => {
      active = false;
      window.clearInterval(pollTimer);
      window.removeEventListener('focus', onVisibleOrFocus);
      document.removeEventListener('visibilitychange', onVisibleOrFocus);
      eventSource?.close();
      broadcastRef.current?.close();
      broadcastRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasUrlConfig]);

  // Auto-play background MP3 at full volume with synchronous user-gesture unlock for mobile Safari/Chrome
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = false;
    audio.volume = 1.0;

    const cleanupUnlock = () => {
      document.removeEventListener('pointerdown', tryUnlock);
      document.removeEventListener('touchend', tryUnlock);
      document.removeEventListener('click', tryUnlock);
      document.removeEventListener('keydown', tryUnlock);
    };

    const startPlayback = () => {
      if (userPausedRef.current) return;
      audio.muted = false;
      audio.volume = 1.0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setIsMusicPlaying(true);
            cleanupUnlock();
          })
          .catch(() => {
            setIsMusicPlaying(false);
          });
      }
    };

    const tryUnlock = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest('[data-testid="music-toggle"], [data-testid="music-hint"]')) return;
      startPlayback();
    };

    const onPlaying = () => {
      setIsMusicPlaying(true);
      cleanupUnlock();
    };
    const onPause = () => setIsMusicPlaying(false);

    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('pause', onPause);

    startPlayback();
    document.addEventListener('pointerdown', tryUnlock, { passive: true });
    document.addEventListener('touchend', tryUnlock, { passive: true });
    document.addEventListener('click', tryUnlock, { passive: true });
    document.addEventListener('keydown', tryUnlock);

    return () => {
      cleanupUnlock();
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('pause', onPause);
    };
  }, [musicSrc]);

  function toggleMusic() {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      userPausedRef.current = true;
      setUserManuallyPaused(true);
      audio.pause();
      setIsMusicPlaying(false);
    } else {
      userPausedRef.current = false;
      setUserManuallyPaused(false);
      audio.muted = false;
      audio.volume = 1.0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => setIsMusicPlaying(true))
          .catch(() => {
            // Try fallback MP3 path if primary failed to decode/load
            if (musicSrc !== BG_MUSIC_FALLBACK) {
              setMusicSrc(BG_MUSIC_FALLBACK);
            }
            setIsMusicPlaying(false);
          });
      }
    }
  }

  function openEditor(tab: 'info' | 'photos' = 'info') {
    setEditorTab(tab);
    setEditorOpen(true);
  }

  async function handleSaveConfig(nextConfig: InvitationConfig) {
    const locked = enforceLockedColor(nextConfig);
    setIsSavingConfig(true);
    setConfig(locked);
    try {
      localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify(locked));
    } catch {
      // ignore quota
    }
    // Always sync edited details into URL hash so even copying the address bar works across devices on Vercel!
    try {
      const token = encodeInvitationToToken(locked);
      const nextUrl = `${window.location.pathname}${window.location.search}#d=${token}`;
      window.history.replaceState(null, '', nextUrl);
    } catch {
      // ignore history errors
    }
    try {
      const res = await fetch('/api/invitation', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(locked),
      });
      if (res.ok) {
        const data = (await res.json()) as { invitation?: InvitationConfig };
        if (data.invitation) setConfig(enforceLockedColor(data.invitation));
      }
    } catch {
      // fallback already saved in URL hash & localStorage
    } finally {
      setIsSavingConfig(false);
    }
  }

  async function handleResetDefaults() {
    setConfig(DEFAULT_INVITATION_CONFIG);
    try {
      localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify(DEFAULT_INVITATION_CONFIG));
    } catch {
      // ignore
    }
    try {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    } catch {
      // ignore
    }
    try {
      const res = await fetch('/api/invitation/reset', { method: 'POST' });
      if (res.ok) {
        const data = (await res.json()) as { invitation?: InvitationConfig };
        if (data.invitation) setConfig(data.invitation);
      }
    } catch {
      // ignore
    }
  }

  async function handleSubmitRsvp(payload: {
    guestName: string;
    message: string;
    status: AttendanceStatus;
  }): Promise<boolean> {
    setIsSubmittingRsvp(true);
    setSyncNotice(null);
    const nowIso = new Date().toISOString();
    const invitationSnapshot = buildInvitationSnapshot(config);
    const clientKey = getOrCreateClientKey();
    const localEntry: RsvpEntry = {
      id: `local-${Date.now()}`,
      guestName: payload.guestName,
      message: payload.message,
      status: payload.status,
      createdAt: nowIso,
      updatedAt: nowIso,
      submitterKey: clientKey,
      invitationSnapshot,
    };

    try {
      const res = await fetch('/api/rsvps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, invitationSnapshot }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          entry?: RsvpEntry;
          rsvps?: RsvpEntry[];
          replaced?: boolean;
        };
        if (Array.isArray(data.rsvps)) {
          applyRealRsvps(data.rsvps, true);
          setIsLiveSynced(true);
        } else {
          const saved = data.entry || localEntry;
          setRsvps((prev) => {
            const { list } = upsertRsvpByKey(prev, saved, clientKey);
            try {
              localStorage.setItem(LOCAL_RSVPS_KEY, JSON.stringify(list));
            } catch {
              // ignore
            }
            try {
              broadcastRef.current?.postMessage({ type: 'rsvps-updated', rsvps: list });
            } catch {
              // ignore
            }
            return list;
          });
          setIsLiveSynced(true);
        }
        if (data.replaced) {
          setSyncNotice('Đã cập nhật phản hồi mới nhất của bạn (mỗi IP chỉ giữ 1 lượt mới nhất).');
        }
        return true;
      }
      throw new Error('Server error');
    } catch {
      let wasReplaced = false;
      setRsvps((prev) => {
        const { list, replaced } = upsertRsvpByKey(prev, localEntry, clientKey);
        wasReplaced = replaced;
        try {
          localStorage.setItem(LOCAL_RSVPS_KEY, JSON.stringify(list));
        } catch {
          // ignore
        }
        try {
          broadcastRef.current?.postMessage({ type: 'rsvps-updated', rsvps: list });
        } catch {
          // ignore
        }
        return list;
      });
      setIsLiveSynced(false);
      setSyncNotice(
        wasReplaced
          ? 'Đã cập nhật lượt mới nhất trên máy này (bật Vercel Blob để đồng bộ chung mọi người).'
          : 'Đã lưu tạm trên trình duyệt này (bật Vercel Blob để đồng bộ chung mọi người).'
      );
      return true;
    } finally {
      setIsSubmittingRsvp(false);
    }
  }

  async function handleDeleteRsvp(id: string) {
    setRsvps((prev) => {
      const next = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem(LOCAL_RSVPS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      try {
        broadcastRef.current?.postMessage({ type: 'rsvps-updated', rsvps: next });
      } catch {
        // ignore
      }
      return next;
    });
    try {
      const res = await fetch(`/api/rsvps?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) {
        await fetch(`/api/rsvps/${encodeURIComponent(id)}`, { method: 'DELETE' });
      }
    } catch {
      // already removed locally
    }
  }

  const palette = THEME_ACCENT_PALETTE.plum;
  const mapsSearchUrl = buildGoogleMapsSearchUrl(config.mapQuery || config.addressText);
  const mapsEmbedUrl = buildGoogleMapsEmbedUrl(config.mapQuery || config.addressText);
  const safePhoneHref = sanitizePhoneHref(config.phoneHref || config.phoneDisplay);

  return (
    <div className="invitation-backdrop relative min-h-screen overflow-x-hidden">
      {/* Decorative outer wing stickers visible on desktop widescreen viewports */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0 hidden lg:block" aria-hidden="true">
        <LollipopSticker
          className="animate-float-slow absolute top-[12%] left-[6%] w-16 opacity-80"
          style={{ '--sticker-rot': '-18deg' } as React.CSSProperties}
        />
        <StarDoodle
          className="animate-float-sway absolute top-[28%] left-[14%] w-9 opacity-70"
          style={{ '--sticker-rot': '12deg' } as React.CSSProperties}
        />
        <PopsicleSticker
          className="animate-float-slow absolute top-[54%] left-[7%] w-16 opacity-80"
          style={{ '--sticker-rot': '-14deg', animationDelay: '0.8s' } as React.CSSProperties}
        />
        <WrappedCandySticker
          className="animate-float-sway absolute bottom-[18%] left-[13%] w-16 opacity-75"
          style={{ '--sticker-rot': '15deg' } as React.CSSProperties}
        />

        <GhostBowSticker
          className="animate-float-sway absolute top-[12%] right-[8%] w-20 opacity-85"
          style={{ '--sticker-rot': '8deg' } as React.CSSProperties}
        />
        <CandyCaneSticker
          className="animate-float-slow absolute top-[34%] right-[12%] w-14 opacity-80"
          style={{ '--sticker-rot': '24deg', animationDelay: '1.1s' } as React.CSSProperties}
        />
        <LollipopSticker
          className="animate-float-slow absolute bottom-[30%] right-[8%] w-16 opacity-80"
          style={{ '--sticker-rot': '16deg', animationDelay: '0.4s' } as React.CSSProperties}
        />
        <HeartSticker
          className="animate-heart-drift absolute bottom-[14%] right-[15%] w-8"
          color="#f48fb1"
          style={{ '--drift-x': '-16px' } as React.CSSProperties}
        />
      </div>

      {/* Compact top-right host action bar (non-intrusive, single-line) */}
      <div className="fixed top-3 right-3 sm:top-4 sm:right-5 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setAttendeesOpen(true);
            void refreshRsvpsNow(false);
          }}
          aria-label="Xem danh sách ai tham gia"
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-white/88 backdrop-blur-md px-3 text-xs font-semibold text-[#4a2243] border border-[#ebd0de] shadow-sm hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Users className="h-3.5 w-3.5" />
          <span className="tabular-nums">{rsvps.length}</span>
          <span className="hidden sm:inline">Người dự</span>
        </button>
        <button
          type="button"
          onClick={() => setShareOpen(true)}
          aria-label="Tạo link mời bạn bè"
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-white/88 backdrop-blur-md px-3 sm:px-3.5 text-xs font-semibold text-[#4a2243] border border-[#ebd0de] shadow-sm hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Chia sẻ</span>
        </button>
        <button
          type="button"
          onClick={() => openEditor('info')}
          aria-label="Chỉnh sửa thông tin thiệp"
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 text-xs font-semibold text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          style={{ backgroundColor: palette.primary }}
        >
          <Pencil className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Chỉnh sửa</span>
        </button>
      </div>

      {/* Background audio element using the clean short MP3 path with fallback */}
      <audio
        ref={audioRef}
        src={musicSrc}
        onError={() => {
          if (musicSrc !== BG_MUSIC_FALLBACK) {
            setMusicSrc(BG_MUSIC_FALLBACK);
          }
        }}
        autoPlay
        loop
        preload="auto"
        playsInline
        aria-hidden="true"
      />

      {/* Main vertical scrapbook invitation card — seamlessly matches the page background color */}
      <main className="relative z-10 mx-auto w-full max-w-[560px] min-h-screen bg-transparent sm:my-4 overflow-hidden pb-6">
        {/* ======================== HERO SECTION ======================== */}
        <section className="relative px-4 sm:px-7 pt-16 sm:pt-12 pb-6">
          {/* Drifting cute doodles inside hero */}
          <GhostSunglassesSticker
            className="animate-float-sway pointer-events-none absolute top-14 -right-1 sm:top-1 sm:right-1 w-20 sm:w-26 z-10"
            style={{ '--sticker-rot': '5deg' } as React.CSSProperties}
          />
          <LollipopSticker
            className="animate-float-slow pointer-events-none absolute -top-2 -left-2 sm:left-0 w-10 sm:w-11 opacity-85 z-0"
            style={{ '--sticker-rot': '-24deg' } as React.CSSProperties}
          />
          <StarDoodle
            className="pointer-events-none absolute top-24 left-[36%] w-6 opacity-75"
            style={{ '--sticker-rot': '10deg' } as React.CSSProperties}
          />
          <WrappedCandySticker
            className="animate-float-sway pointer-events-none absolute top-[148px] right-2 w-11 opacity-85"
            style={{ '--sticker-rot': '22deg', animationDelay: '0.7s' } as React.CSSProperties}
          />

          {/* Header title stack */}
          <header className="relative z-10 pr-16 sm:pr-20">
            <p className="font-display text-[22px] sm:text-[26px] font-semibold leading-tight title-sticker-sm">
              {config.eyebrow}
            </p>
            <h1 className="font-display mt-0.5 text-[clamp(1.75rem,6.5vw,2.55rem)] font-extrabold leading-[1.12] tracking-[-0.015em] title-sticker text-balance">
              {config.titleLine1}
              <br />
              {config.titleLine2}
            </h1>
            <p className="font-script mt-1 pl-6 sm:pl-14 text-[25px] sm:text-[30px] font-semibold text-[#d36795] leading-none -rotate-[2deg]">
              {config.englishSubtitle}
            </p>
          </header>

          {/* Two-column Polaroid + Invitation Details split matching video */}
          <div className="relative z-10 mt-6 grid grid-cols-[1.06fr_0.94fr] gap-3 sm:gap-5 items-start">
            {/* Left: Tilted Polaroid card with translucent lavender washi tape */}
            <div className="relative pt-2 pl-1">
              {/* Washi tape at top-left corner */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-1 left-2 z-20 h-6 w-20 -rotate-[22deg] rounded-[2px] bg-[#cbb2dc]/75 shadow-sm border border-white/40"
              />

              <button
                type="button"
                onClick={() => openEditor('photos')}
                aria-label="Mở chỉnh sửa ảnh Polaroid"
                className="group relative block w-full -rotate-[4.5deg] rounded-[3px] bg-white p-2.5 pb-4 sm:p-3 sm:pb-5 shadow-[0_14px_28px_rgba(79,35,71,0.2)] border border-[#f5e3ec] transition-transform duration-300 hover:-rotate-[2deg] hover:scale-[1.02] cursor-pointer text-left"
              >
                <div className="aspect-[4/5] w-full overflow-hidden rounded-[2px] bg-[#f8e4ed]">
                  {config.polaroidImageUrl ? (
                    <img
                      src={config.polaroidImageUrl}
                      alt={`Ảnh kỷ yếu của ${config.hostName}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <PolaroidDefaultIllustration name={config.hostName} />
                  )}
                </div>

                {/* Handwritten Polaroid caption */}
                <p className="font-script mt-2.5 text-center text-[24px] sm:text-[30px] font-bold leading-none text-[#4a2243] truncate">
                  {config.polaroidCaption}
                </p>
              </button>

              {/* Soft drifting mini hearts beside Polaroid */}
              <HeartSticker
                className="animate-heart-drift pointer-events-none absolute -bottom-3 right-3 w-5"
                color="#f48fb1"
                style={{ '--drift-x': '10px' } as React.CSSProperties}
              />
            </div>

            {/* Right: Thân Mời + Date & Time + Quote */}
            <div className="relative pt-1 text-center flex flex-col items-center">
              {/* Cute floating ghost with bow behind date */}
              <GhostBowSticker
                className="animate-float-slow pointer-events-none absolute -right-4 top-20 w-16 sm:w-20 opacity-90 z-20"
                style={{ '--sticker-rot': '8deg', animationDelay: '0.5s' } as React.CSSProperties}
              />

              <p className="font-display text-[19px] sm:text-[22px] font-bold text-[#4d2246]">
                Thân Mời
              </p>

              {/* Personalized guest name when ?to= is provided */}
              {guestNameParam ? (
                <p
                  data-testid="personalized-guest-name"
                  className="font-script mt-0.5 text-[24px] sm:text-[28px] font-bold leading-tight text-[#b83f72] max-w-full break-words"
                >
                  {guestNameParam}
                </p>
              ) : (
                <p className="text-[11px] sm:text-xs font-medium text-[#7e4c72] mt-0.5">
                  {config.classNameLabel} · Cuối cấp 2
                </p>
              )}

              {/* Subtle floating hearts under Thân Mời */}
              <div className="mt-1.5 mb-2 flex items-center justify-center gap-1.5" aria-hidden="true">
                <HeartSticker className="w-3.5 h-3.5 -rotate-12" color="#f59ab9" />
                <div className="h-[1.5px] w-14 sm:w-16 rounded-full" style={{ backgroundColor: palette.primary }} />
                <HeartSticker className="w-3.5 h-3.5 rotate-12" color="#f07da8" />
              </div>

              {/* Date block matching exact hierarchy from video */}
              <div className="relative z-10 mt-1 space-y-0.5">
                <p className="font-display text-[19px] sm:text-[22px] font-bold text-[#4d2246]">
                  {config.monthLabel}
                </p>
                <p
                  className="font-display text-[48px] sm:text-[60px] font-extrabold leading-[0.95] tabular-nums"
                  style={{ color: palette.primary }}
                >
                  {config.dayNumber}
                </p>
                <p className="font-display text-[16px] sm:text-[18px] font-semibold text-[#5a2b51] pt-0.5">
                  {config.weekdayLabel}
                </p>
                <p className="text-[14px] sm:text-[15px] font-semibold tracking-wide text-[#6b3961] tabular-nums">
                  {config.timeLabel}
                </p>
              </div>
            </div>
          </div>

          {/* Quote strip under Polaroid & Date matching video */}
          <div className="relative z-10 mt-6 ml-auto max-w-[330px] flex items-center gap-2.5 pr-1">
            <QuotePhoneDoodle className="w-11 h-11 shrink-0 -rotate-6" />
            <p className="font-script text-[20px] sm:text-[23px] font-semibold leading-[1.25] text-[#4d2246] text-center">
              “{config.quote}”
            </p>
          </div>
        </section>

        {/* ======================== 35MM FILM STRIP ======================== */}
        <div className="relative">
          <HeartSticker
            className="animate-heart-drift pointer-events-none absolute top-2 left-8 w-5 z-20"
            color="#f07da8"
            style={{ '--drift-x': '12px', animationDelay: '1.2s' } as React.CSSProperties}
          />
          <StarDoodle
            className="pointer-events-none absolute bottom-3 right-10 w-6 z-20 opacity-80"
          />
          <FilmStrip photos={config.filmPhotos} onSelectPhoto={(idx) => setLightboxIndex(idx)} />
        </div>

        {/* ======================== LOCATION ("ĐỊA CHỈ") ======================== */}
        <section id="location" className="relative px-5 sm:px-8 pt-4 pb-8">
          {/* Decorative popsicle & lollipop flanking the map */}
          <PopsicleSticker
            className="animate-float-slow pointer-events-none absolute -left-4 sm:-left-5 bottom-16 w-12 sm:w-14 z-20"
            style={{ '--sticker-rot': '-18deg' } as React.CSSProperties}
          />
          <LollipopSticker
            className="animate-float-sway pointer-events-none absolute -left-2 -bottom-2 w-11 sm:w-12 z-10"
            style={{ '--sticker-rot': '18deg', animationDelay: '0.6s' } as React.CSSProperties}
          />
          <HeartSticker
            className="animate-float-slow pointer-events-none absolute right-2 bottom-24 w-8 z-20 opacity-90"
            color="#d89be8"
            style={{ '--sticker-rot': '12deg', animationDelay: '0.3s' } as React.CSSProperties}
          />

          {/* Right-aligned torn plum paper banner matching video */}
          <div className="flex flex-col items-end mb-5">
            <div
              className="torn-paper-banner inline-flex items-center px-8 sm:px-10 py-2.5"
              style={{ backgroundColor: palette.primary }}
            >
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-wide">
                Địa Chỉ
              </h2>
            </div>
            <p className="mt-2.5 text-right text-[14px] sm:text-[15px] font-semibold text-[#4a2243] leading-snug max-w-[380px]">
              Đ/c : {config.addressText}
            </p>
          </div>

          {/* Embedded Google Maps preview card */}
          <div className="relative z-10 mx-auto max-w-[400px] overflow-hidden rounded-[12px] bg-white border-[2px] border-white shadow-[0_12px_28px_rgba(79,35,71,0.18)]">
            <div className="relative h-[220px] sm:h-[240px] w-full bg-[#e8f0e8]">
              <iframe
                title={`Bản đồ đến ${config.schoolName}`}
                src={mapsEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-full w-full border-0"
              />
            </div>
          </div>

          {/* Primary Address Button matching video */}
          <div className="relative z-10 mt-5 flex justify-center">
            <a
              href={mapsSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] min-w-[210px] inline-flex items-center justify-center gap-2 rounded-[8px] px-8 py-2.5 text-[15px] font-semibold text-white shadow-[0_6px_18px_rgba(86,40,76,0.28)] active:scale-[0.985] transition-transform"
              style={{ backgroundColor: palette.primary }}
            >
              <MapPin className="h-4 w-4" />
              <span>Địa Chỉ</span>
            </a>
          </div>
        </section>

        {/* Subtle divider */}
        <div className="mx-auto w-2/3 border-t border-dashed border-[#e4b8ce]" aria-hidden="true" />

        {/* ======================== RSVP & GUESTBOOK ======================== */}
        <div className="relative">
          <PopsicleSticker
            className="animate-float-slow pointer-events-none absolute right-2 top-8 w-12 sm:w-14 opacity-90 z-10"
            style={{ '--sticker-rot': '16deg', animationDelay: '0.9s' } as React.CSSProperties}
          />
          <LollipopSticker
            className="animate-float-sway pointer-events-none absolute left-1 top-[260px] w-11 opacity-85 z-0"
            style={{ '--sticker-rot': '-15deg' } as React.CSSProperties}
          />
          <CandyCaneSticker
            className="animate-float-slow pointer-events-none absolute -left-2 bottom-[60px] w-10 opacity-70 z-0"
            style={{ '--sticker-rot': '-28deg', animationDelay: '0.4s' } as React.CSSProperties}
          />

          <RsvpGuestbook
            initialGuestName={guestNameParam}
            entries={rsvps}
            accentPrimary={palette.primary}
            accentHover={palette.hover}
            accentBorder={palette.border}
            onSubmitRsvp={handleSubmitRsvp}
            onDeleteRsvp={handleDeleteRsvp}
            onOpenAttendees={() => {
              setAttendeesOpen(true);
              void refreshRsvpsNow(false);
            }}
            isAdminMode={true}
            isSubmitting={isSubmittingRsvp}
            syncNotice={syncNotice}
          />
        </div>

        {/* ======================== FOOTER CALL & CHIBI ======================== */}
        <footer className="relative px-6 pt-4 pb-10 min-h-[156px] flex items-end justify-between gap-2">
          <div className="relative z-10 pb-2">
            <a
              href={`tel:${safePhoneHref}`}
              aria-label={`Gọi điện thoại cho ${config.hostName}`}
              className="group inline-flex items-center gap-3 min-h-[56px] rounded-full bg-white/85 pl-2 pr-5 border border-[#edd0df] shadow-[0_6px_18px_rgba(79,35,71,0.12)] hover:bg-white transition-colors"
            >
              <CallButtonSticker className="w-11 h-11 shrink-0 transition-transform group-hover:scale-105" />
              <div className="text-left">
                <span className="block text-[15px] font-bold text-[#4a2243] leading-tight">
                  {config.callButtonLabel}
                </span>
                <span className="block text-xs text-[#7b4d70] tabular-nums">
                  {config.phoneDisplay}
                </span>
              </div>
            </a>

            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#7f4f73] pl-1">
              <span>{config.classNameLabel}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="underline-offset-2 hover:underline font-medium cursor-pointer"
              >
                Tạo link mời
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setEditorOpen(true)}
                className="underline-offset-2 hover:underline font-medium cursor-pointer"
              >
                Tùy chỉnh thiệp
              </button>
            </div>
          </div>

          <ChibiGirlSticker className="pointer-events-none absolute -right-1 bottom-0 w-32 sm:w-36" />
        </footer>
      </main>

      {/* Fixed spinning vinyl music disc toggle (bottom-left exact match from video) */}
      <div className="fixed bottom-4 left-4 sm:bottom-5 sm:left-5 z-40 flex items-center gap-2">
        <button
          type="button"
          data-testid="music-toggle"
          onClick={toggleMusic}
          aria-label={isMusicPlaying ? 'Tắt nhạc nền' : 'Bật nhạc nền kỷ yếu'}
          aria-pressed={isMusicPlaying}
          className="h-12 w-12 rounded-full bg-[#1a1019] p-1 shadow-[0_6px_20px_rgba(40,14,35,0.42)] border-2 border-white/90 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#56284c] transition-transform hover:scale-105 shrink-0"
        >
          <div
            className={`relative h-full w-full rounded-full bg-[radial-gradient(circle,#f4a6c5_0%,#f4a6c5_24%,#332130_26%,#1a1019_58%,#3c2538_62%,#140b13_100%)] flex items-center justify-center ${
              isMusicPlaying ? 'animate-vinyl-spin' : ''
            }`}
          >
            {isMusicPlaying ? (
              <Volume2 className="h-3.5 w-3.5 text-[#3a1935]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#3a1935]" />
            )}
          </div>
        </button>

        {!isMusicPlaying && !userManuallyPaused && (
          <button
            type="button"
            data-testid="music-hint"
            onClick={toggleMusic}
            className="min-h-[34px] rounded-full bg-white/92 backdrop-blur-md px-3 text-xs font-semibold text-[#56284c] border border-[#e6c4d6] shadow-sm hover:bg-white cursor-pointer whitespace-nowrap"
          >
            Chạm bật nhạc ♪
          </button>
        )}
      </div>

      {/* Modals & Drawers */}
      <EditorDrawer
        open={editorOpen}
        initialTab={editorTab}
        config={config}
        isSaving={isSavingConfig}
        onClose={() => setEditorOpen(false)}
        onSave={handleSaveConfig}
        onResetDefaults={handleResetDefaults}
      />

      <ShareModal
        open={shareOpen}
        config={config}
        accentPrimary={palette.primary}
        onClose={() => setShareOpen(false)}
      />

      <AttendeesModal
        open={attendeesOpen}
        entries={rsvps}
        accentPrimary={palette.primary}
        isLiveSynced={isLiveSynced}
        isRefreshing={isRefreshingRsvps}
        onRefresh={() => void refreshRsvpsNow(true)}
        onClose={() => setAttendeesOpen(false)}
        onDeleteRsvp={handleDeleteRsvp}
      />

      <PhotoLightbox
        photos={config.filmPhotos}
        selectedIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={(nextIdx) => setLightboxIndex(nextIdx)}
      />
    </div>
  );
}
