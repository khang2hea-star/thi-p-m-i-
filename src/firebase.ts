import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { AttendanceStatus, InvitationConfig, InvitationSnapshot, RsvpEntry } from './types/invitation';
import { DEFAULT_INVITATION_CONFIG, sanitizePhoneHref } from './utils/invitation';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

const RSVPS_COLLECTION = 'rsvps';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return new Date().toISOString();
}

function docDataToRsvp(id: string, data: Record<string, unknown>): RsvpEntry {
  const status: AttendanceStatus = data.status === 'declined' ? 'declined' : 'attending';
  const rawSnap = data.invitationSnapshot as Record<string, unknown> | undefined;
  let invitationSnapshot: InvitationSnapshot | undefined;
  if (rawSnap && typeof rawSnap === 'object' && typeof rawSnap.hostName === 'string') {
    invitationSnapshot = {
      hostName: String(rawSnap.hostName),
      classNameLabel: String(rawSnap.classNameLabel || ''),
      schoolName: String(rawSnap.schoolName || ''),
      addressText: String(rawSnap.addressText || ''),
      monthLabel: String(rawSnap.monthLabel || ''),
      dayNumber: String(rawSnap.dayNumber || ''),
      weekdayLabel: String(rawSnap.weekdayLabel || ''),
      timeLabel: String(rawSnap.timeLabel || ''),
      quote: String(rawSnap.quote || ''),
      phoneDisplay: String(rawSnap.phoneDisplay || ''),
      polaroidCaption: String(rawSnap.polaroidCaption || rawSnap.hostName),
      ...(typeof rawSnap.polaroidImageUrl === 'string' && rawSnap.polaroidImageUrl
        ? { polaroidImageUrl: rawSnap.polaroidImageUrl }
        : {}),
    };
  }

  return {
    id,
    guestName: typeof data.guestName === 'string' ? data.guestName : '',
    message: typeof data.message === 'string' ? data.message : '',
    status,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt || data.createdAt),
    submitterKey: typeof data.submitterKey === 'string' ? data.submitterKey : id,
    invitationSnapshot,
  };
}

function sortNewestFirst(entries: RsvpEntry[]): RsvpEntry[] {
  return [...entries].sort((a, b) => {
    const tA = new Date(a.updatedAt || a.createdAt).getTime() || 0;
    const tB = new Date(b.updatedAt || b.createdAt).getTime() || 0;
    return tB - tA;
  });
}

export function subscribeToServerRsvps(
  onData: (entries: RsvpEntry[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, RSVPS_COLLECTION),
    where('status', 'in', ['attending', 'declined']),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const entries = snapshot.docs.map((d) => docDataToRsvp(d.id, d.data() as Record<string, unknown>));
      onData(sortNewestFirst(entries));
    },
    (error) => {
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
      } else {
        handleFirestoreError(error, OperationType.LIST, RSVPS_COLLECTION);
      }
    }
  );
}

export async function fetchServerRsvpsOnce(): Promise<RsvpEntry[]> {
  try {
    const q = query(
      collection(db, RSVPS_COLLECTION),
      where('status', 'in', ['attending', 'declined']),
      limit(200)
    );
    const snapshot = await getDocs(q);
    const entries = snapshot.docs.map((d) => docDataToRsvp(d.id, d.data() as Record<string, unknown>));
    return sortNewestFirst(entries);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, RSVPS_COLLECTION);
  }
}

export async function resolveServerSubmitterKey(): Promise<string> {
  try {
    const res = await fetch('/api/rsvps?mode=key', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { submitterKey?: string };
      if (data.submitterKey && /^[a-zA-Z0-9_-]{3,64}$/.test(data.submitterKey)) {
        return data.submitterKey;
      }
    }
  } catch {
    // Fallback below if /api/rsvps?mode=key is unreachable
  }

  const raw = `${navigator.userAgent}|${navigator.language}|${screen.width}x${screen.height}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    const hex = Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 16);
    return `ip_${hex}`;
  }
  return `ip_web_${Date.now().toString(36)}`;
}

export async function saveServerRsvpToFirestore(
  submitterKey: string,
  payload: {
    guestName: string;
    message: string;
    status: AttendanceStatus;
    invitationSnapshot?: InvitationSnapshot;
  }
): Promise<{ replaced: boolean }> {
  const docPath = `${RSVPS_COLLECTION}/${submitterKey}`;
  const docRef = doc(db, RSVPS_COLLECTION, submitterKey);

  let exists = false;
  try {
    const snap = await getDoc(docRef);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (exists) {
    try {
      await updateDoc(docRef, {
        guestName: payload.guestName.trim().slice(0, 60),
        message: payload.message.trim().slice(0, 300),
        status: payload.status,
        updatedAt: serverTimestamp(),
        ...(payload.invitationSnapshot ? { invitationSnapshot: payload.invitationSnapshot } : {}),
      });
      return { replaced: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  }

  try {
    await setDoc(docRef, {
      id: submitterKey,
      submitterKey,
      guestName: payload.guestName.trim().slice(0, 60),
      message: payload.message.trim().slice(0, 300),
      status: payload.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...(payload.invitationSnapshot ? { invitationSnapshot: payload.invitationSnapshot } : {}),
    });
    return { replaced: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function deleteServerRsvpFromFirestore(id: string): Promise<void> {
  const docPath = `${RSVPS_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, RSVPS_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

const INVITES_COLLECTION = 'invites';
const OWNER_KEY_STORAGE = 'ky-yeu-owner-key-v1';
const MY_INVITE_ID_STORAGE = 'ky-yeu-my-invite-id-v1';
const SHORT_ID_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';

function randomShortChars(length: number): string {
  let result = '';
  const buf = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < length; i += 1) {
      buf[i] = Math.floor(Math.random() * 256);
    }
  }
  for (let i = 0; i < length; i += 1) {
    result += SHORT_ID_CHARS[buf[i] % SHORT_ID_CHARS.length];
  }
  return result;
}

function getOrCreateInviteOwnerKey(): string {
  try {
    const existing = localStorage.getItem(OWNER_KEY_STORAGE);
    if (existing && /^[a-zA-Z0-9_-]{3,64}$/.test(existing)) {
      return existing;
    }
    const created = `ok_${randomShortChars(16)}`;
    localStorage.setItem(OWNER_KEY_STORAGE, created);
    return created;
  } catch {
    return `ok_${randomShortChars(16)}`;
  }
}

export function getSavedMyInviteId(): string | null {
  try {
    const saved = localStorage.getItem(MY_INVITE_ID_STORAGE);
    return saved && /^[a-zA-Z0-9_-]{3,32}$/.test(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function clearSavedMyInviteId(): void {
  try {
    localStorage.removeItem(MY_INVITE_ID_STORAGE);
  } catch {
    // ignore storage errors
  }
}

function sanitizeInviteDocFields(config: InvitationConfig) {
  const cleanStr = (val: unknown, fallback: string, maxLen: number) =>
    typeof val === 'string' ? val.trim().slice(0, maxLen) : fallback.slice(0, maxLen);

  const hostName = cleanStr(config.hostName, DEFAULT_INVITATION_CONFIG.hostName, 50) || DEFAULT_INVITATION_CONFIG.hostName;
  const rawPolaroid = typeof config.polaroidImageUrl === 'string' ? config.polaroidImageUrl.trim() : '';
  const polaroidImageUrl = rawPolaroid.length <= 240000 ? rawPolaroid : '';

  const filmPhotos = DEFAULT_INVITATION_CONFIG.filmPhotos.map((def, idx) => {
    const incoming = Array.isArray(config.filmPhotos) ? config.filmPhotos[idx] : undefined;
    const rawUrl = incoming && typeof incoming.url === 'string' ? incoming.url.trim() : '';
    const safeUrl = rawUrl.length <= 78000 ? rawUrl : '';
    const caption = incoming ? cleanStr(incoming.caption, def.caption, 80) : def.caption;
    return {
      id: def.id,
      url: safeUrl,
      caption,
      variant: def.variant,
    };
  });

  return {
    eyebrow: cleanStr(config.eyebrow, DEFAULT_INVITATION_CONFIG.eyebrow, 40),
    titleLine1: cleanStr(config.titleLine1, DEFAULT_INVITATION_CONFIG.titleLine1, 60),
    titleLine2: cleanStr(config.titleLine2, DEFAULT_INVITATION_CONFIG.titleLine2, 60),
    englishSubtitle: cleanStr(config.englishSubtitle, DEFAULT_INVITATION_CONFIG.englishSubtitle, 60),
    hostName,
    classNameLabel: cleanStr(config.classNameLabel, DEFAULT_INVITATION_CONFIG.classNameLabel, 40),
    schoolName: cleanStr(config.schoolName, DEFAULT_INVITATION_CONFIG.schoolName, 120),
    addressText: cleanStr(config.addressText, DEFAULT_INVITATION_CONFIG.addressText, 200),
    mapQuery: cleanStr(config.mapQuery, DEFAULT_INVITATION_CONFIG.mapQuery, 200),
    monthLabel: cleanStr(config.monthLabel, DEFAULT_INVITATION_CONFIG.monthLabel, 24),
    dayNumber: cleanStr(config.dayNumber, DEFAULT_INVITATION_CONFIG.dayNumber, 8),
    weekdayLabel: cleanStr(config.weekdayLabel, DEFAULT_INVITATION_CONFIG.weekdayLabel, 24),
    timeLabel: cleanStr(config.timeLabel, DEFAULT_INVITATION_CONFIG.timeLabel, 24),
    quote: cleanStr(config.quote, DEFAULT_INVITATION_CONFIG.quote, 220),
    phoneDisplay: cleanStr(config.phoneDisplay, DEFAULT_INVITATION_CONFIG.phoneDisplay, 25),
    callButtonLabel: cleanStr(config.callButtonLabel, `Gọi Cho ${hostName}`, 60),
    polaroidCaption: cleanStr(config.polaroidCaption, hostName, 50),
    polaroidImageUrl,
    filmPhotos,
  };
}

export async function saveShortInviteToFirestore(
  config: InvitationConfig,
  preferredInviteId?: string | null
): Promise<string> {
  const ownerKey = getOrCreateInviteOwnerKey();
  const fields = sanitizeInviteDocFields(config);
  const candidateId =
    (preferredInviteId && /^[a-zA-Z0-9_-]{3,32}$/.test(preferredInviteId) ? preferredInviteId : null) ||
    getSavedMyInviteId();

  if (candidateId) {
    const candidatePath = `${INVITES_COLLECTION}/${candidateId}`;
    const candidateRef = doc(db, INVITES_COLLECTION, candidateId);
    let snapExists = false;
    let sameOwner = false;
    try {
      const snap = await getDoc(candidateRef);
      snapExists = snap.exists();
      sameOwner = snapExists && snap.data()?.ownerKey === ownerKey;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, candidatePath);
    }

    if (snapExists && sameOwner) {
      try {
        await updateDoc(candidateRef, {
          ...fields,
          updatedAt: serverTimestamp(),
        });
        try {
          localStorage.setItem(MY_INVITE_ID_STORAGE, candidateId);
        } catch {
          // ignore storage errors
        }
        return candidateId;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, candidatePath);
      }
    }
  }

  const newId = randomShortChars(8);
  const docPath = `${INVITES_COLLECTION}/${newId}`;
  try {
    await setDoc(doc(db, INVITES_COLLECTION, newId), {
      id: newId,
      ownerKey,
      ...fields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    try {
      localStorage.setItem(MY_INVITE_ID_STORAGE, newId);
    } catch {
      // ignore storage errors
    }
    return newId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function loadShortInviteFromFirestore(inviteId: string): Promise<InvitationConfig | null> {
  const cleanId = inviteId.trim();
  if (!/^[a-zA-Z0-9_-]{3,32}$/.test(cleanId)) {
    return null;
  }
  const docPath = `${INVITES_COLLECTION}/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, INVITES_COLLECTION, cleanId));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    const str = (key: string, fallback: string, max: number) =>
      typeof data[key] === 'string' ? (data[key] as string).slice(0, max) : fallback;

    const hostName = str('hostName', DEFAULT_INVITATION_CONFIG.hostName, 50) || DEFAULT_INVITATION_CONFIG.hostName;
    const phoneDisplay = str('phoneDisplay', DEFAULT_INVITATION_CONFIG.phoneDisplay, 25);
    const rawFilm = Array.isArray(data.filmPhotos) ? data.filmPhotos : [];

    const filmPhotos = DEFAULT_INVITATION_CONFIG.filmPhotos.map((def, idx) => {
      const item = rawFilm[idx] as Record<string, unknown> | undefined;
      if (!item || typeof item !== 'object') return def;
      return {
        ...def,
        url: typeof item.url === 'string' ? item.url : '',
        caption: typeof item.caption === 'string' ? item.caption.slice(0, 80) : def.caption,
      };
    });

    return {
      ...DEFAULT_INVITATION_CONFIG,
      eyebrow: str('eyebrow', DEFAULT_INVITATION_CONFIG.eyebrow, 40),
      titleLine1: str('titleLine1', DEFAULT_INVITATION_CONFIG.titleLine1, 60),
      titleLine2: str('titleLine2', DEFAULT_INVITATION_CONFIG.titleLine2, 60),
      englishSubtitle: str('englishSubtitle', DEFAULT_INVITATION_CONFIG.englishSubtitle, 60),
      hostName,
      classNameLabel: str('classNameLabel', DEFAULT_INVITATION_CONFIG.classNameLabel, 40),
      schoolName: str('schoolName', DEFAULT_INVITATION_CONFIG.schoolName, 120),
      addressText: str('addressText', DEFAULT_INVITATION_CONFIG.addressText, 200),
      mapQuery: str('mapQuery', DEFAULT_INVITATION_CONFIG.mapQuery, 200),
      monthLabel: str('monthLabel', DEFAULT_INVITATION_CONFIG.monthLabel, 24),
      dayNumber: str('dayNumber', DEFAULT_INVITATION_CONFIG.dayNumber, 8),
      weekdayLabel: str('weekdayLabel', DEFAULT_INVITATION_CONFIG.weekdayLabel, 24),
      timeLabel: str('timeLabel', DEFAULT_INVITATION_CONFIG.timeLabel, 24),
      quote: str('quote', DEFAULT_INVITATION_CONFIG.quote, 220),
      phoneDisplay,
      phoneHref: sanitizePhoneHref(phoneDisplay),
      callButtonLabel: str('callButtonLabel', `Gọi Cho ${hostName}`, 60),
      polaroidCaption: str('polaroidCaption', hostName, 50),
      polaroidImageUrl: typeof data.polaroidImageUrl === 'string' ? data.polaroidImageUrl : '',
      filmPhotos,
      themeAccent: 'plum',
      updatedAt: timestampToIso(data.updatedAt || data.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}
