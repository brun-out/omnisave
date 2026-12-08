import { BoardStyle, WorkspaceData } from '../types/omnisave';

const DB_NAME = 'omnisave_workspace_db';
const STORE_NAME = 'workspace';
const WORKSPACE_KEY = 'main_v1';
const FALLBACK_LS_KEY = 'omnisave_workspace_fallback_v1';
const BOARD_BG_LS_KEY = 'omnisave_board_bg_v1';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function loadSavedBoardBackground(): {
  boardStyle?: BoardStyle;
  customBoardImage?: string;
} | null {
  try {
    const raw = localStorage.getItem(BOARD_BG_LS_KEY);
    return raw
      ? (JSON.parse(raw) as { boardStyle?: BoardStyle; customBoardImage?: string })
      : null;
  } catch {
    return null;
  }
}

export async function loadWorkspace(): Promise<WorkspaceData | null> {
  const bgOverride = loadSavedBoardBackground();
  try {
    const db = await openDB();
    const data = await new Promise<WorkspaceData | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(WORKSPACE_KEY);
      req.onsuccess = () => resolve((req.result as WorkspaceData) ?? null);
      req.onerror = () => reject(req.error);
    });
    if (data && bgOverride) {
      return {
        ...data,
        settings: {
          ...data.settings,
          ...(bgOverride.boardStyle ? { boardStyle: bgOverride.boardStyle } : {}),
          ...(bgOverride.customBoardImage !== undefined
            ? { customBoardImage: bgOverride.customBoardImage }
            : {}),
        },
      };
    }
    return data;
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_LS_KEY);
      return raw ? (JSON.parse(raw) as WorkspaceData) : null;
    } catch {
      return null;
    }
  }
}

export async function saveWorkspace(data: WorkspaceData): Promise<void> {
  try {
    localStorage.setItem(
      BOARD_BG_LS_KEY,
      JSON.stringify({
        boardStyle: data.settings.boardStyle,
        customBoardImage: data.settings.customBoardImage,
      })
    );
  } catch {
    // Ignore localStorage quota if custom image is very large; IndexedDB still persists it
  }

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, WORKSPACE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors if fallback fails
    }
  }
}

export async function clearWorkspaceStorage(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).delete(WORKSPACE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore
  }
  localStorage.removeItem(FALLBACK_LS_KEY);
  localStorage.removeItem(BOARD_BG_LS_KEY);
}
