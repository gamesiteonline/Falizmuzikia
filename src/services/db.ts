import type { AppPreferences, EqPresetName, EqSettings, Playlist, Track } from '../types/music';

const DB_NAME = 'faliz_music_db';
const DB_VERSION = 1;
const STORE_TRACKS = 'tracks';
const STORE_PLAYLISTS = 'playlists';

const PREFS_KEY = 'faliz_music_preferences_v1';
const EQ_KEY = 'faliz_music_eq_v1';
const PLAYBACK_STATE_KEY = 'faliz_music_last_playback_v1';

export const EQ_PRESETS: Record<EqPresetName, [number, number, number, number, number]> = {
  Normal: [0, 0, 0, 0, 0],
  Rock: [4, 2, -1, 3, 5],
  Pop: [-1, 2, 4, 2, -1],
  Jazz: [3, 2, -2, 2, 4],
  Classical: [4, 2, -1, 2, 4],
  Dance: [5, 3, 0, 2, 4],
  Bass: [7, 4, 0, -1, 0],
  Vocal: [-2, 0, 4, 4, 1],
  Custom: [0, 0, 0, 0, 0],
};

export const DEFAULT_EQ_SETTINGS: EqSettings = {
  enabled: true,
  preset: 'Normal',
  bands: [0, 0, 0, 0, 0],
  bassBoost: 0,
  virtualizer: 0,
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  profileName: 'Music Lover',
  profileAvatarDataUrl: null,
  accentTheme: 'violet',
  backdropMode: 'deep_violet',
  showArtworkGlow: true,
  gaplessPlayback: true,
  resumePlaybackOnLaunch: true,
  defaultShuffle: false,
  defaultRepeat: 'off',
  crossfadeSeconds: 0,
  playbackSpeed: 1,
  volume: 0.85,
  excludedFolders: [],
  hasCompletedOnboarding: false,
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_TRACKS)) {
        db.createObjectStore(STORE_TRACKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PLAYLISTS)) {
        db.createObjectStore(STORE_PLAYLISTS, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllTracks(): Promise<Track[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TRACKS, 'readonly');
    const store = tx.objectStore(STORE_TRACKS);
    const req = store.getAll();
    req.onsuccess = () => {
      const items = (req.result as Track[]) || [];
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveTracks(tracks: Track[]): Promise<void> {
  if (tracks.length === 0) return;
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TRACKS, 'readwrite');
    const store = tx.objectStore(STORE_TRACKS);
    for (const track of tracks) {
      const { objectUrl: _ignored, ...persistable } = track;
      store.put(persistable);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveTrack(track: Track): Promise<void> {
  return saveTracks([track]);
}

export async function deleteTrack(trackId: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TRACKS, 'readwrite');
    tx.objectStore(STORE_TRACKS).delete(trackId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearCachedArtwork(): Promise<void> {
  const tracks = await getAllTracks();
  const updated = tracks.map((t) => ({ ...t, artworkDataUrl: null }));
  await saveTracks(updated);
}

export async function getAllPlaylists(): Promise<Playlist[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PLAYLISTS, 'readonly');
    const req = tx.objectStore(STORE_PLAYLISTS).getAll();
    req.onsuccess = () => resolve((req.result as Playlist[]) || []);
    req.onerror = () => reject(req.error);
  });
}

export async function savePlaylist(playlist: Playlist): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PLAYLISTS, 'readwrite');
    tx.objectStore(STORE_PLAYLISTS).put(playlist);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deletePlaylist(playlistId: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PLAYLISTS, 'readwrite');
    tx.objectStore(STORE_PLAYLISTS).delete(playlistId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function loadPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function persistPreferences(prefs: AppPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadEqSettings(): EqSettings {
  try {
    const raw = localStorage.getItem(EQ_KEY);
    if (!raw) return DEFAULT_EQ_SETTINGS;
    return { ...DEFAULT_EQ_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_EQ_SETTINGS;
  }
}

export function persistEqSettings(eq: EqSettings): void {
  try {
    localStorage.setItem(EQ_KEY, JSON.stringify(eq));
  } catch {
    // Ignore storage quota errors
  }
}

export interface PersistedPlaybackSnapshot {
  trackId: string | null;
  positionSeconds: number;
  queueIds: string[];
}

export function loadLastPlayback(): PersistedPlaybackSnapshot {
  try {
    const raw = localStorage.getItem(PLAYBACK_STATE_KEY);
    if (!raw) return { trackId: null, positionSeconds: 0, queueIds: [] };
    return JSON.parse(raw) as PersistedPlaybackSnapshot;
  } catch {
    return { trackId: null, positionSeconds: 0, queueIds: [] };
  }
}

export function persistLastPlayback(snapshot: PersistedPlaybackSnapshot): void {
  try {
    localStorage.setItem(PLAYBACK_STATE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore
  }
}
