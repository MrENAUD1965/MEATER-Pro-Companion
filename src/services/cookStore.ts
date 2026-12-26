import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { CookSessionRecord, CustomPresetRecord } from '../types/probe';

const LOCAL_COOKS_KEY = 'meater_pro_local_cooks_v1';
const LOCAL_PRESETS_KEY = 'meater_pro_local_presets_v1';

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 120);
  return cleaned.length > 0 ? cleaned : `id_${Date.now()}`;
}

export function downsampleCurve(values: number[], maxPoints = 40): number[] {
  if (values.length === 0) return [68];
  if (values.length <= maxPoints) return values.map((v) => Number(v.toFixed(1)));
  const result: number[] = [];
  const step = (values.length - 1) / (maxPoints - 1);
  for (let i = 0; i < maxPoints; i++) {
    const idx = Math.round(i * step);
    result.push(Number(values[idx].toFixed(1)));
  }
  return result;
}

export function loadLocalCooks(): CookSessionRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_COOKS_KEY);
    if (!raw) return getDefaultReferenceCooks();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : getDefaultReferenceCooks();
  } catch {
    return getDefaultReferenceCooks();
  }
}

export function saveLocalCooks(cooks: CookSessionRecord[]): void {
  try {
    localStorage.setItem(LOCAL_COOKS_KEY, JSON.stringify(cooks.slice(0, 50)));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadLocalPresets(): CustomPresetRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalPresets(presets: CustomPresetRecord[]): void {
  try {
    localStorage.setItem(LOCAL_PRESETS_KEY, JSON.stringify(presets.slice(0, 30)));
  } catch {
    // Ignore storage quota issues
  }
}

export async function fetchCloudCooks(uid: string): Promise<CookSessionRecord[]> {
  const path = 'cookSessions';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt as Timestamp | undefined;
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        protein: String(data.protein ?? 'Beef'),
        cut: String(data.cut ?? ''),
        doneness: String(data.doneness ?? ''),
        cookingMethod: String(data.cookingMethod ?? ''),
        targetTempF: Number(data.targetTempF ?? 135),
        peakInternalF: Number(data.peakInternalF ?? 135),
        peakAmbientF: Number(data.peakAmbientF ?? 400),
        durationMinutes: Number(data.durationMinutes ?? 0),
        restMinutes: Number(data.restMinutes ?? 0),
        probeName: String(data.probeName ?? 'MEATER Pro #1'),
        rating: Number(data.rating ?? 5),
        notes: String(data.notes ?? ''),
        tempCurve: Array.isArray(data.tempCurve) ? data.tempCurve.map(Number) : [70, 135],
        createdAtMs: ts ? ts.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCookToCloud(
  record: Omit<CookSessionRecord, 'id' | 'ownerId' | 'createdAtMs'>
): Promise<CookSessionRecord> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Must be signed in to save to MEATER Cloud.');
  }
  const id = sanitizeId(`cook_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `cookSessions/${id}`;
  const curve = downsampleCurve(record.tempCurve, 40);

  const payload = {
    ownerId: uid,
    protein: record.protein.slice(0, 64),
    cut: record.cut.slice(0, 100),
    doneness: record.doneness.slice(0, 48),
    cookingMethod: record.cookingMethod.slice(0, 64),
    targetTempF: Math.min(221, Math.max(32, Number(record.targetTempF))),
    peakInternalF: Math.min(250, Math.max(32, Number(record.peakInternalF))),
    peakAmbientF: Math.min(1050, Math.max(32, Number(record.peakAmbientF))),
    durationMinutes: Math.min(4320, Math.max(0, Number(record.durationMinutes))),
    restMinutes: Math.min(240, Math.max(0, Number(record.restMinutes))),
    probeName: record.probeName.slice(0, 64),
    rating: Math.min(5, Math.max(1, Math.round(record.rating))),
    notes: record.notes.slice(0, 1000),
    tempCurve: curve,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'cookSessions', id), payload);
    return {
      ...record,
      id,
      ownerId: uid,
      tempCurve: curve,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCookInCloud(
  id: string,
  rating: number,
  notes: string
): Promise<void> {
  const path = `cookSessions/${id}`;
  try {
    await updateDoc(doc(db, 'cookSessions', id), {
      rating: Math.min(5, Math.max(1, Math.round(rating))),
      notes: notes.slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCookFromCloud(id: string): Promise<void> {
  const path = `cookSessions/${id}`;
  try {
    await deleteDoc(doc(db, 'cookSessions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCloudPresets(uid: string): Promise<CustomPresetRecord[]> {
  const path = 'customPresets';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt as Timestamp | undefined;
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        name: String(data.name ?? 'Custom Target'),
        protein: (data.protein ?? 'Beef') as CustomPresetRecord['protein'],
        cut: String(data.cut ?? ''),
        cookingMethod: String(data.cookingMethod ?? ''),
        targetTempF: Number(data.targetTempF ?? 135),
        ambientAlertMaxF: Number(data.ambientAlertMaxF ?? 550),
        restMinutes: Number(data.restMinutes ?? 8),
        createdAtMs: ts ? ts.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePresetToCloud(
  preset: Omit<CustomPresetRecord, 'id' | 'ownerId' | 'createdAtMs'>
): Promise<CustomPresetRecord> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Must be signed in to save custom presets to MEATER Cloud.');
  }
  const id = sanitizeId(`preset_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `customPresets/${id}`;
  const payload = {
    ownerId: uid,
    name: preset.name.slice(0, 80),
    protein: preset.protein.slice(0, 64),
    cut: preset.cut.slice(0, 100),
    cookingMethod: preset.cookingMethod.slice(0, 64),
    targetTempF: Math.min(221, Math.max(32, Number(preset.targetTempF))),
    ambientAlertMaxF: Math.min(1000, Math.max(100, Number(preset.ambientAlertMaxF))),
    restMinutes: Math.min(240, Math.max(0, Number(preset.restMinutes))),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'customPresets', id), payload);
    return {
      ...preset,
      id,
      ownerId: uid,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePresetFromCloud(id: string): Promise<void> {
  const path = `customPresets/${id}`;
  try {
    await deleteDoc(doc(db, 'customPresets', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function playAlertChime(kind: 'warning' | 'pull' | 'done'): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes =
      kind === 'done'
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === 'pull'
        ? [587.33, 880, 587.33]
        : [440, 392];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  } catch {
    // Ignore autoplay / audio context restrictions
  }
}

function getDefaultReferenceCooks(): CookSessionRecord[] {
  const now = Date.now();
  return [
    {
      id: 'ref_ribeye_1',
      ownerId: 'local',
      protein: 'Beef',
      cut: 'Bone-In Ribeye',
      doneness: 'Medium Rare',
      cookingMethod: 'Charcoal / Gas Grill',
      targetTempF: 135,
      peakInternalF: 136.4,
      peakAmbientF: 512,
      durationMinutes: 24,
      restMinutes: 8,
      probeName: 'MEATER Pro #1',
      rating: 5,
      notes: 'Pulled at 129°F over oak lump charcoal. Carryover hit 136.4°F right at 8 min rest with edge-to-edge rosy medium rare.',
      tempCurve: [46, 52, 60, 71, 82, 94, 105, 114, 122, 129, 133, 135.8, 136.4, 135.9],
      createdAtMs: now - 86400000 * 3,
    },
    {
      id: 'ref_brisket_2',
      ownerId: 'local',
      protein: 'Beef',
      cut: 'Whole Packer Brisket',
      doneness: 'Sliceable Tender',
      cookingMethod: 'Pellet / Offset Smoker',
      targetTempF: 201,
      peakInternalF: 202.1,
      peakAmbientF: 262,
      durationMinutes: 515,
      restMinutes: 45,
      probeName: 'MEATER Pro #1',
      rating: 5,
      notes: 'Wrapped in peach butcher paper at 166°F through the stall. Sensor S3 tracked coldest center flat pocket accurately.',
      tempCurve: [42, 68, 95, 122, 148, 161, 165, 166, 174, 186, 196, 200, 202.1, 198],
      createdAtMs: now - 86400000 * 9,
    },
  ];
}
