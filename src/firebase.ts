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
import type { AttendanceStatus, InvitationSnapshot, RsvpEntry } from './types/invitation';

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
