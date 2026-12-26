// Data layer. Two backends behind one API:
//  - hosted: the artifact's private per-user database (data/users/<id>/) and asset storage
//  - local:  IndexedDB in this browser (used when run outside claude.ai)
// Items are grouped into one document per collection per month, so years of
// habit check-ins stay well inside document limits.
import { useSyncExternalStore } from 'react';

export type Item = { id: string; date?: string; [k: string]: any };
export type Coll =
  | 'settings' | 'categories' | 'boards' | 'pins' | 'goals' | 'habits' | 'checkins' | 'tasks'
  | 'days' | 'journal' | 'prayers' | 'plans' | 'workouts' | 'logs' | 'money' | 'budgets'
  | 'savings' | 'bills' | 'events' | 'reviews';

type Buckets = Record<string, Record<string, Item>>; // "coll~month" -> id -> item
type State = {
  status: 'loading' | 'ready' | 'error' | 'signedout';
  mode: 'hosted' | 'local';
  buckets: Buckets;
  error?: string;
  saving: number;
};

let state: State = { status: 'loading', mode: 'local', buckets: {}, saving: 0 };
const listeners = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; cache.clear(); listeners.forEach((l) => l()); };
const cache = new Map<string, Item[]>();

export const useStore = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => state);

export function all(coll: Coll): Item[] {
  let v = cache.get(coll);
  if (!v) {
    v = Object.entries(state.buckets)
      .filter(([k]) => k.startsWith(coll + '~'))
      .flatMap(([, items]) => Object.values(items));
    cache.set(coll, v);
  }
  return v;
}
export const byId = (coll: Coll, id?: string) => all(coll).find((i) => i.id === id);

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const bucketOf = (coll: Coll, item: Item) => `${coll}~${item.date ? item.date.slice(0, 7) : 'all'}`;

let db: any = null;
let assets: any = null;
let base = '';
const queues = new Map<string, Promise<void>>();
const pending = new Set<string>(); // coalesces bursts of edits into one write per document

function idb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open('bloom-2027', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('buckets');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

function persist(key: string) {
  if (pending.has(key)) return;
  pending.add(key);
  set({ saving: state.saving + 1 });
  const next = (queues.get(key) ?? Promise.resolve()).then(async () => {
    pending.delete(key);
    const items = state.buckets[key] ?? {};
    try {
      if (state.mode === 'hosted') await db.doc(`${base}/${key}`).set({ items });
      else {
        const d = await idb();
        await new Promise<void>((res, rej) => {
          const tx = d.transaction('buckets', 'readwrite');
          tx.objectStore('buckets').put(items, key);
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        });
      }
      if (state.error) set({ error: undefined });
    } catch (e: any) {
      set({ error: `Your last change was not saved (${e?.code ?? e?.message ?? 'storage error'}). Keep this page open and try the change again.` });
    } finally {
      set({ saving: state.saving - 1 });
    }
  });
  queues.set(key, next);
}

export function save(coll: Coll, item: Partial<Item>): Item {
  const prev = item.id ? byId(coll, item.id) : undefined;
  const full = { ...prev, ...item, id: item.id ?? uid() } as Item;
  Object.keys(full).forEach((k) => full[k] === undefined && delete full[k]);
  const key = bucketOf(coll, full);
  const buckets = { ...state.buckets };
  const touched = new Set([key]);
  if (prev && bucketOf(coll, prev) !== key) {
    const old = bucketOf(coll, prev);
    const { [prev.id]: _, ...rest } = buckets[old];
    buckets[old] = rest;
    touched.add(old);
  }
  buckets[key] = { ...buckets[key], [full.id]: full };
  set({ buckets });
  touched.forEach(persist);
  return full;
}

export function remove(coll: Coll, id: string) {
  const item = byId(coll, id);
  if (!item) return;
  const key = bucketOf(coll, item);
  const { [id]: _, ...rest } = state.buckets[key];
  set({ buckets: { ...state.buckets, [key]: rest } });
  persist(key);
}

async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const s = Math.min(1, 1400 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * s);
  c.height = Math.round(img.height * s);
  const g = c.getContext('2d')!;
  g.fillStyle = '#FFFCF7';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not process image'))), 'image/jpeg', 0.84));
}

export const canUpload = () => state.mode === 'local' || !!assets;

export async function uploadImage(file: File): Promise<{ src: string; assetId?: string }> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file (JPG, PNG or WebP).');
  const blob = await shrink(file);
  if (state.mode === 'hosted') {
    const r = await assets.upload(blob, { type: 'image/jpeg' });
    return { src: r.url, assetId: r.id };
  }
  return new Promise((res) => {
    const f = new FileReader();
    f.onload = () => res({ src: f.result as string });
    f.readAsDataURL(blob);
  });
}
export const deleteImage = (assetId?: string) => { if (assetId && assets) assets.delete(assetId).catch(() => {}); };

export const exportData = () => JSON.stringify({ app: '2027-bloom', version: 1, buckets: state.buckets }, null, 1);
export function importData(text: string) {
  const d = JSON.parse(text);
  if (d.app !== '2027-bloom' || typeof d.buckets !== 'object') throw new Error('That is not a 2027 Bloom backup.');
  const buckets = { ...state.buckets };
  for (const [k, items] of Object.entries(d.buckets as Buckets)) buckets[k] = { ...buckets[k], ...items };
  set({ buckets });
  Object.keys(d.buckets).forEach(persist);
}
export function eraseAll() {
  const keys = Object.keys(state.buckets);
  all('pins').forEach((p) => deleteImage(p.assetId));
  set({ buckets: Object.fromEntries(keys.map((k) => [k, {}])) });
  keys.forEach(persist);
}

export async function init() {
  const claude = (window as any).claude;
  try {
    if (claude?.use) {
      set({ mode: 'hosted' });
      const [d, user, a] = await Promise.all([claude.use('db'), claude.use('user'), claude.use('assets')]);
      const id = d && user ? await user.id() : null;
      if (!d || !id) return set({ status: 'signedout' });
      db = d; assets = a; base = `data/users/${id}`;
      const timer = setTimeout(() => state.status === 'loading' && set({ status: 'error', error: 'Your data cannot be reached yet. Check your connection; this page will continue when it responds.' }), 12000);
      db.collection(base).limit(1000).onSnapshot(
        (snap: any) => {
          // Editing stays locked until the server has answered, so a stale cache never overwrites it.
          if (snap.metadata.fromCache && state.status !== 'ready') return;
          clearTimeout(timer);
          if (state.saving) return;
          const buckets: Buckets = {};
          snap.docs.forEach((doc: any) => { buckets[doc.id] = { ...doc.data().items }; });
          set({ buckets, status: 'ready', error: undefined });
        },
        (e: any) => { clearTimeout(timer); set({ status: 'error', error: `Could not load your data (${e.code}).` }); },
      );
    } else {
      const d = await idb();
      const store = d.transaction('buckets').objectStore('buckets');
      const buckets: Buckets = {};
      await new Promise<void>((res, rej) => {
        const r = store.openCursor();
        r.onsuccess = () => { const c = r.result; if (c) { buckets[c.key as string] = c.value; c.continue(); } else res(); };
        r.onerror = () => rej(r.error);
      });
      set({ buckets, status: 'ready' });
    }
  } catch (e: any) {
    set({ status: 'error', error: `Storage is unavailable: ${e?.message ?? e?.code}` });
  }
}
