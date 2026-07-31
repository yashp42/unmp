import { readFileSync, existsSync } from 'fs';
import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  setLogLevel,
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc
} from 'firebase/firestore';
import { db as memoryDb } from './db.js';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
    },
    operationType,
    path
  };
  console.warn('[FIRESTORE NOTICE]', JSON.stringify(errInfo));
  return errInfo;
}

let firestoreDb: any = null;

export function initFirestore() {
  try {
    const configPath = './firebase-applet-config.json';
    if (!existsSync(configPath)) {
      console.warn('[FIRESTORE] firebase-applet-config.json not found');
      return null;
    }
    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    if (!config || !config.apiKey) {
      console.warn('[FIRESTORE] Invalid firebase configuration');
      return null;
    }

    setLogLevel('error');
    const app = getApps().length === 0 ? initializeApp(config) : getApps()[0];
    const databaseId = config.firestoreDatabaseId;
    firestoreDb = databaseId ? getFirestore(app, databaseId) : getFirestore(app);
    console.log('[FIRESTORE] Initialized Firestore successfully with databaseId:', databaseId || 'default');
    return firestoreDb;
  } catch (err) {
    console.error('[FIRESTORE INIT ERROR]', err);
    return null;
  }
}

export function getDb() {
  if (!firestoreDb) {
    initFirestore();
  }
  return firestoreDb;
}

export const COLLECTIONS = [
  'users',
  'artists',
  'albums',
  'tracks',
  'lore',
  'theories',
  'news',
  'comments',
  'connectionsEdges',
  'collections',
  'felt_states'
];

function sanitizeForFirestore(obj: any): any {
  if (obj === null || obj === undefined) return null;
  if (Array.isArray(obj)) {
    return obj.map(sanitizeForFirestore);
  }
  if (typeof obj === 'object') {
    const clean: Record<string, any> = {};
    for (const key of Object.keys(obj)) {
      if (obj[key] !== undefined) {
        clean[key] = sanitizeForFirestore(obj[key]);
      }
    }
    return clean;
  }
  return obj;
}

export async function syncFromFirestore() {
  const fDb = getDb();
  if (!fDb) return;

  for (const colName of COLLECTIONS) {
    try {
      const colRef = collection(fDb, colName);
      const snapshot = await getDocs(colRef);

      if (!snapshot.empty) {
        const items: any[] = [];
        snapshot.forEach((docSnap) => {
          items.push({ id: docSnap.id, ...docSnap.data() });
        });
        (memoryDb as any)[colName] = items;
        console.log(`[FIRESTORE LOAD] Loaded ${items.length} items for '${colName}'`);
      } else {
        const seedItems = (memoryDb as any)[colName];
        if (Array.isArray(seedItems) && seedItems.length > 0) {
          console.log(`[FIRESTORE SEED] Seeding ${seedItems.length} items into '${colName}'...`);
          for (const item of seedItems) {
            if (item && item.id) {
              const docRef = doc(fDb, colName, String(item.id));
              await setDoc(docRef, sanitizeForFirestore(item));
            }
          }
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, colName);
    }
  }

  try {
    const sessionsCol = collection(fDb, 'sessions');
    const sessionsSnap = await getDocs(sessionsCol);
    if (!sessionsSnap.empty) {
      const sessionsObj: Record<string, string> = {};
      sessionsSnap.forEach((dSnap) => {
        const data = dSnap.data();
        if (data && data.userId) {
          sessionsObj[dSnap.id] = data.userId;
        }
      });
      (memoryDb as any).sessions = sessionsObj;
    } else if ((memoryDb as any).sessions) {
      for (const [token, userId] of Object.entries((memoryDb as any).sessions)) {
        const docRef = doc(fDb, 'sessions', token);
        await setDoc(docRef, { userId });
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'sessions');
  }

  console.log('[FIRESTORE SYNC] Completed initial synchronization with Firestore cloud database.');
}

export async function saveDocument(collectionName: string, id: string, data: any) {
  const fDb = getDb();
  if (!fDb) return;
  try {
    const docRef = doc(fDb, collectionName, String(id));
    await setDoc(docRef, sanitizeForFirestore(data), { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${collectionName}/${id}`);
  }
}

export async function deleteDocument(collectionName: string, id: string) {
  const fDb = getDb();
  if (!fDb) return;
  try {
    const docRef = doc(fDb, collectionName, String(id));
    await deleteDoc(docRef);
    console.log(`[FIRESTORE DELETE] Deleted ${collectionName}/${id}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${collectionName}/${id}`);
  }
}

export async function saveSessionToken(token: string, userId: string) {
  const fDb = getDb();
  if (!fDb) return;
  try {
    const docRef = doc(fDb, 'sessions', token);
    await setDoc(docRef, { userId });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `sessions/${token}`);
  }
}

export async function deleteSessionToken(token: string) {
  const fDb = getDb();
  if (!fDb) return;
  try {
    const docRef = doc(fDb, 'sessions', token);
    await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `sessions/${token}`);
  }
}
