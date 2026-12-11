export type RepeatMode = 'off' | 'one' | 'all';

export type LibraryCategory =
  | 'all'
  | 'playlists'
  | 'folders'
  | 'favorites'
  | 'albums'
  | 'artists'
  | 'genres'
  | 'recent_added'
  | 'recent_played'
  | 'most_played';

export type SortField =
  | 'title'
  | 'artist'
  | 'album'
  | 'duration'
  | 'addedAt'
  | 'lastPlayedAt';

export type SortOrder = 'asc' | 'desc';

export type AccentTheme = 'violet' | 'electric_blue' | 'magenta_prism';

export interface LyricLine {
  timeMs: number;
  text: string;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  trackNumber: number;
  duration: number;
  folderPath: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  extension: string;
  addedAt: number;
  lastPlayedAt: number | null;
  playCount: number;
  isFavorite: boolean;
  artworkDataUrl: string | null;
  embeddedLyrics: string | null;
  lrcContent: string | null;
  fileBlob?: Blob;
  objectUrl?: string;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  coverImageDataUrl?: string | null;
  createdAt: number;
  updatedAt: number;
  lastPlayedAt?: number | null;
}

export type EqPresetName =
  | 'Normal'
  | 'Rock'
  | 'Pop'
  | 'Jazz'
  | 'Classical'
  | 'Dance'
  | 'Bass'
  | 'Vocal'
  | 'Custom';

export interface EqSettings {
  enabled: boolean;
  preset: EqPresetName;
  bands: [number, number, number, number, number];
  bassBoost: number;
  virtualizer: number;
}

export interface AppPreferences {
  profileName: string;
  profileAvatarDataUrl: string | null;
  accentTheme: AccentTheme;
  backdropMode: 'deep_violet' | 'soft_lavender';
  showArtworkGlow: boolean;
  gaplessPlayback: boolean;
  resumePlaybackOnLaunch: boolean;
  defaultShuffle: boolean;
  defaultRepeat: RepeatMode;
  crossfadeSeconds: number;
  playbackSpeed: number;
  volume: number;
  excludedFolders: string[];
  hasCompletedOnboarding: boolean;
}

export type NavTab = 'home' | 'library' | 'playlists' | 'settings';

export type SettingsSubPage =
  | 'root'
  | 'equalizer'
  | 'playback'
  | 'sleep'
  | 'scan'
  | 'storage'
  | 'appearance'
  | 'about';

export type DetailViewState =
  | { type: 'album'; name: string }
  | { type: 'artist'; name: string }
  | { type: 'genre'; name: string }
  | { type: 'folder'; name: string }
  | { type: 'playlist'; id: string }
  | null;
