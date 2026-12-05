import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db } from './firebase';
import type { MessageContext, ScanReport } from '../types/scam';
import { sanitizeScanPayload } from '../utils/scamHeuristics';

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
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

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const displayName = (user.displayName || user.email?.split('@')[0] || 'User').slice(0, 100);
  const email = (user.email || 'unknown@user.local').slice(0, 200);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName,
        email,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserScans(
  uid: string,
  onData: (scans: ScanReport[]) => void,
  onError: (error: Error) => void,
): () => void {
  const path = `users/${uid}/scans`;
  const q = query(
    collection(db, 'users', uid, 'scans'),
    orderBy('createdAt', 'desc'),
    limit(50),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: ScanReport[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const createdAtTs = data.createdAt as Timestamp | undefined;
        const createdAtIso =
          createdAtTs && typeof createdAtTs.toDate === 'function'
            ? createdAtTs.toDate().toISOString()
            : new Date().toISOString();

        const docType =
          data.type === 'url' || data.type === 'pdf' || data.type === 'image'
            ? data.type
            : 'message';

        return {
          id: String(data.id ?? docSnap.id),
          type: docType,
          input: String(data.input ?? ''),
          context: (data.context ?? 'general') as MessageContext,
          verdict:
            data.verdict === 'Safe' ||
            data.verdict === 'Suspicious' ||
            data.verdict === 'High Risk'
              ? data.verdict
              : 'Suspicious',
          riskScore: typeof data.riskScore === 'number' ? data.riskScore : 50,
          scamCategory: String(data.scamCategory ?? 'Scan Report'),
          summary: String(data.summary ?? ''),
          warningSigns: Array.isArray(data.warningSigns)
            ? data.warningSigns.map(String)
            : [],
          recommendedActions: Array.isArray(data.recommendedActions)
            ? data.recommendedActions.map(String)
            : [],
          scamShieldAdvice: String(data.scamShieldAdvice ?? ''),
          createdAt: createdAtIso,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function saveUserScan(uid: string, report: ScanReport): Promise<void> {
  const payload = sanitizeScanPayload(report, uid);
  const path = `users/${uid}/scans/${payload.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'scans', payload.id), {
      ...payload,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserScan(uid: string, scanId: string): Promise<void> {
  const path = `users/${uid}/scans/${scanId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'scans', scanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearUserScans(uid: string, scanIds: string[]): Promise<void> {
  if (scanIds.length === 0) return;
  const path = `users/${uid}/scans`;
  try {
    const batch = writeBatch(db);
    for (const scanId of scanIds) {
      batch.delete(doc(db, 'users', uid, 'scans', scanId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
