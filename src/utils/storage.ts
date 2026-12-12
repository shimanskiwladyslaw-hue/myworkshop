import JSZip from 'jszip';
import { InventoryItem, LocationNode, WorkshopState } from '../types/inventory';
import { INITIAL_STATE } from '../data/seed';

const STORAGE_KEY = 'myworkshop_state_v2';

export function loadState(): WorkshopState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as WorkshopState;
    if (!parsed.locations || !parsed.items) return INITIAL_STATE;
    return parsed;
  } catch {
    return INITIAL_STATE;
  }
}

export function saveState(state: WorkshopState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function getLocationPath(locationId: string, locations: LocationNode[]): LocationNode[] {
  const map = new Map(locations.map((l) => [l.id, l]));
  const chain: LocationNode[] = [];
  let cur = map.get(locationId);
  let guard = 0;
  while (cur && guard < 15) {
    chain.unshift(cur);
    cur = cur.parentId ? map.get(cur.parentId) : undefined;
    guard++;
  }
  return chain;
}

export function formatLocationPath(locationId: string, locations: LocationNode[]): string {
  const chain = getLocationPath(locationId, locations);
  return chain.map((l) => l.name).join(' → ') || 'Без места';
}

export function getRootSpace(locationId: string, locations: LocationNode[]): string {
  const chain = getLocationPath(locationId, locations);
  return chain[0]?.name ?? 'Без места';
}

export function getDescendantIds(rootId: string, locations: LocationNode[]): string[] {
  const result = [rootId];
  const queue = [rootId];
  while (queue.length > 0) {
    const id = queue.shift()!;
    for (const loc of locations) {
      if (loc.parentId === id) {
        result.push(loc.id);
        queue.push(loc.id);
      }
    }
  }
  return result;
}

export function getLocationItemsCount(locId: string, locations: LocationNode[], items: InventoryItem[]): { itemsCount: number; totalQty: number } {
  const ids = new Set(getDescendantIds(locId, locations));
  const matching = items.filter((i) => ids.has(i.locationId));
  return {
    itemsCount: matching.length,
    totalQty: matching.reduce((acc, i) => acc + i.qty, 0),
  };
}

export function isLoanOverdue(dueDate: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return dueDate < today;
}

export async function fileToCompressedDataUrl(file: File, maxDim = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Некорректное изображение'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function exportBackupZip(state: WorkshopState): Promise<void> {
  const zip = new JSZip();
  zip.file('myworkshop-data.json', JSON.stringify(state, null, 2));
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `myworkshop-backup-${new Date().toISOString().slice(0, 10)}.zip`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importBackupFile(file: File): Promise<WorkshopState> {
  if (file.name.endsWith('.json')) {
    const text = await file.text();
    const parsed = JSON.parse(text) as WorkshopState;
    if (!Array.isArray(parsed.items) || !Array.isArray(parsed.locations)) {
      throw new Error('Неверная структура JSON');
    }
    return parsed;
  }
  const zip = await JSZip.loadAsync(file);
  const dataFile = zip.file('myworkshop-data.json');
  if (!dataFile) throw new Error('В архиве не найден файл myworkshop-data.json');
  const text = await dataFile.async('string');
  const parsed = JSON.parse(text) as WorkshopState;
  if (!Array.isArray(parsed.items) || !Array.isArray(parsed.locations)) {
    throw new Error('Неверная структура данных в архиве');
  }
  return parsed;
}
