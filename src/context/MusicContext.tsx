import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { FalizAudioEngine } from '../services/audioEngine';
import {
  clearCachedArtwork,
  DEFAULT_EQ_SETTINGS,
  deletePlaylist as dbDeletePlaylist,
  deleteTrack as dbDeleteTrack,
  EQ_PRESETS,
  getAllPlaylists,
  getAllTracks,
  loadEqSettings,
  loadLastPlayback,
  loadPreferences,
  persistEqSettings,
  persistLastPlayback,
  persistPreferences,
  savePlaylist,
  saveTrack,
  saveTracks,
} from '../services/db';
import { extractAudioMetadata, getFileExtension, isSupportedAudioFile } from '../services/metadataParser';
import type {
  AppPreferences,
  EqPresetName,
  EqSettings,
  Playlist,
  RepeatMode,
  Track,
} from '../types/music';

interface MusicContextValue {
  tracks: Track[];
  playlists: Playlist[];
  preferences: AppPreferences;
  eqSettings: EqSettings;
  queue: string[];
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  sleepRemainingSeconds: number | null;
  isLoadingLibrary: boolean;
  isScanning: boolean;
  scanProgress: { processed: number; total: number } | null;
  statusMessage: string | null;
  isNowPlayingOpen: boolean;
  setIsNowPlayingOpen: (open: boolean) => void;
  clearStatusMessage: () => void;

  importFiles: (files: FileList | File[]) => Promise<void>;
  removeTrack: (trackId: string) => Promise<void>;
  playTrack: (trackId: string, customQueue?: string[]) => Promise<void>;
  togglePlayPause: () => void;
  playNext: () => void;
  playPrevious: () => void;
  seekTo: (seconds: number) => void;
  seekBy: (deltaSeconds: number) => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  toggleFavorite: (trackId: string) => Promise<void>;
  updateTrackLrc: (trackId: string, lrcContent: string) => Promise<void>;

  reorderQueue: (fromIdx: number, toIdx: number) => void;
  removeFromQueue: (trackId: string) => void;
  enqueueNext: (trackId: string) => void;

  createPlaylist: (name: string, initialTrackIds?: string[]) => Promise<Playlist>;
  renamePlaylist: (playlistId: string, name: string) => Promise<void>;
  updatePlaylistCover: (playlistId: string, coverDataUrl: string | null) => Promise<void>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackIndex: number) => Promise<void>;
  reorderPlaylistTrack: (playlistId: string, fromIdx: number, toIdx: number) => Promise<void>;
  playPlaylist: (playlistId: string, shuffled?: boolean) => Promise<void>;

  updatePreferences: (patch: Partial<AppPreferences>) => void;
  updateEqSettings: (patch: Partial<EqSettings>) => void;
  applyEqPreset: (preset: EqPresetName) => void;
  resetEq: () => void;
  startSleepTimer: (minutes: number) => void;
  cancelSleepTimer: () => void;
  clearArtworkCache: () => Promise<void>;
  addExcludedFolder: (folder: string) => void;
  removeExcludedFolder: (folder: string) => void;
  getFrequencyData: (target: Uint8Array<ArrayBuffer>) => boolean;
}

const MusicContext = createContext<MusicContextValue | null>(null);

export const MusicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());
  const [eqSettings, setEqSettings] = useState<EqSettings>(() => loadEqSettings());

  const [queue, setQueue] = useState<string[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffle] = useState(() => loadPreferences().defaultShuffle);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(() => loadPreferences().defaultRepeat);
  const [sleepEndTimestamp, setSleepEndTimestamp] = useState<number | null>(null);
  const [sleepRemainingSeconds, setSleepRemainingSeconds] = useState<number | null>(null);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState<{ processed: number; total: number } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);

  const tracksRef = useRef<Track[]>(tracks);
  tracksRef.current = tracks;
  const queueRef = useRef<string[]>(queue);
  queueRef.current = queue;
  const currentTrackIdRef = useRef<string | null>(currentTrackId);
  currentTrackIdRef.current = currentTrackId;
  const shuffleRef = useRef(shuffle);
  shuffleRef.current = shuffle;
  const repeatRef = useRef(repeatMode);
  repeatRef.current = repeatMode;
  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;

  const engineRef = useRef<FalizAudioEngine | null>(null);

  const visibleTracks = useMemo(() => {
    const excluded = preferences.excludedFolders;
    if (excluded.length === 0) return tracks;
    return tracks.filter(
      (t) => !excluded.some((ex) => t.folderPath.toLowerCase().startsWith(ex.toLowerCase())),
    );
  }, [tracks, preferences.excludedFolders]);

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? null,
    [tracks, currentTrackId],
  );

  const showNotice = useCallback((msg: string) => {
    setStatusMessage(msg);
  }, []);

  const clearStatusMessage = useCallback(() => {
    setStatusMessage(null);
  }, []);

  const playTrackInternal = useCallback(
    async (trackId: string, autoPlay: boolean, seekSeconds = 0) => {
      const target = tracksRef.current.find((t) => t.id === trackId);
      if (!target || !engineRef.current) return;

      setCurrentTrackId(trackId);
      setCurrentTime(seekSeconds);
      setDuration(target.duration);

      const ok = await engineRef.current.loadTrack(target, autoPlay, seekSeconds);
      if (ok && autoPlay) {
        const updated: Track = {
          ...target,
          lastPlayedAt: Date.now(),
          playCount: target.playCount + 1,
        };
        setTracks((prev) => prev.map((t) => (t.id === trackId ? updated : t)));
        void saveTrack(updated);
      }
    },
    [],
  );

  const handleNextInternal = useCallback(
    (fromEnded = false) => {
      const q = queueRef.current;
      if (q.length === 0) return;

      if (fromEnded && repeatRef.current === 'one' && currentTrackIdRef.current) {
        engineRef.current?.seek(0);
        void engineRef.current?.play();
        return;
      }

      const currentIdx = currentTrackIdRef.current ? q.indexOf(currentTrackIdRef.current) : -1;

      if (shuffleRef.current && q.length > 1) {
        let randomIdx = Math.floor(Math.random() * q.length);
        if (randomIdx === currentIdx) {
          randomIdx = (currentIdx + 1) % q.length;
        }
        void playTrackInternal(q[randomIdx], true);
        return;
      }

      const nextIdx = currentIdx + 1;
      if (nextIdx < q.length) {
        void playTrackInternal(q[nextIdx], true);
      } else if (repeatRef.current === 'all' && q.length > 0) {
        void playTrackInternal(q[0], true);
      } else {
        setIsPlaying(false);
        engineRef.current?.pause();
      }
    },
    [playTrackInternal],
  );

  const handlePreviousInternal = useCallback(() => {
    const q = queueRef.current;
    if (q.length === 0) return;
    if (currentTime > 4) {
      engineRef.current?.seek(0);
      setCurrentTime(0);
      return;
    }
    const currentIdx = currentTrackIdRef.current ? q.indexOf(currentTrackIdRef.current) : 0;
    const prevIdx = currentIdx > 0 ? currentIdx - 1 : q.length - 1;
    void playTrackInternal(q[prevIdx], true);
  }, [currentTime, playTrackInternal]);

  useEffect(() => {
    const engine = new FalizAudioEngine(
      {
        onTimeUpdate: (time, dur) => {
          setCurrentTime(time);
          if (dur > 0) setDuration(dur);
        },
        onTrackEnded: () => handleNextInternal(true),
        onPlayStateChange: (playing) => setIsPlaying(playing),
        onError: (msg) => {
          showNotice(msg);
          if (queueRef.current.length > 1) {
            window.setTimeout(() => handleNextInternal(false), 600);
          }
        },
        onMediaNext: () => handleNextInternal(false),
        onMediaPrevious: () => handlePreviousInternal(),
      },
      eqSettings,
    );

    engine.setVolume(preferences.volume);
    engine.setPlaybackSpeed(preferences.playbackSpeed);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [storedTracks, storedPlaylists] = await Promise.all([
          getAllTracks(),
          getAllPlaylists(),
        ]);
        if (!active) return;

        setTracks(storedTracks);
        setPlaylists(storedPlaylists);

        const last = loadLastPlayback();
        const validQueue = last.queueIds.filter((id) => storedTracks.some((t) => t.id === id));
        if (validQueue.length > 0) {
          setQueue(validQueue);
        } else if (storedTracks.length > 0) {
          setQueue(storedTracks.map((t) => t.id));
        }

        if (
          preferencesRef.current.resumePlaybackOnLaunch &&
          last.trackId &&
          storedTracks.some((t) => t.id === last.trackId)
        ) {
          tracksRef.current = storedTracks;
          await playTrackInternal(last.trackId, false, last.positionSeconds || 0);
        }
      } catch {
        showNotice('Could not read local music database.');
      } finally {
        if (active) setIsLoadingLibrary(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [playTrackInternal, showNotice]);

  useEffect(() => {
    persistLastPlayback({
      trackId: currentTrackId,
      positionSeconds: currentTime,
      queueIds: queue,
    });
  }, [currentTrackId, currentTime, queue]);

  useEffect(() => {
    const root = document.documentElement;
    if (preferences.accentTheme === 'electric_blue') {
      root.style.setProperty('--accent-primary', '#6366F1');
      root.style.setProperty('--accent-secondary', '#3B82F6');
    } else if (preferences.accentTheme === 'magenta_prism') {
      root.style.setProperty('--accent-primary', '#D946EF');
      root.style.setProperty('--accent-secondary', '#8B5CF6');
    } else {
      root.style.setProperty('--accent-primary', '#A855F7');
      root.style.setProperty('--accent-secondary', '#EC4899');
    }
  }, [preferences.accentTheme]);

  useEffect(() => {
    if (!sleepEndTimestamp) {
      setSleepRemainingSeconds(null);
      return;
    }

    const tick = () => {
      const remaining = Math.ceil((sleepEndTimestamp - Date.now()) / 1000);
      if (remaining <= 0) {
        setSleepEndTimestamp(null);
        setSleepRemainingSeconds(null);
        engineRef.current?.pause();
        setIsPlaying(false);
        showNotice('Sleep timer finished — playback paused.');
      } else {
        setSleepRemainingSeconds(remaining);
      }
    };

    tick();
    const timerId = window.setInterval(tick, 1000);
    return () => window.clearInterval(timerId);
  }, [sleepEndTimestamp, showNotice]);

  const importFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const filesArray = Array.from(fileList);
      const audioFiles = filesArray.filter((f) => isSupportedAudioFile(f.name));
      const lrcFiles = filesArray.filter((f) => f.name.toLowerCase().endsWith('.lrc'));

      if (audioFiles.length === 0) {
        showNotice('No supported audio files found (MP3, FLAC, WAV, AAC, M4A, OGG, OPUS).');
        return;
      }

      const lrcMap = new Map<string, string>();
      for (const lrcFile of lrcFiles) {
        try {
          const base = lrcFile.name.replace(/\.lrc$/i, '').toLowerCase();
          lrcMap.set(base, await lrcFile.text());
        } catch {
          // ignore
        }
      }

      setIsScanning(true);
      setScanProgress({ processed: 0, total: audioFiles.length });

      const existingMap = new Map<string, Track>();
      for (const t of tracksRef.current) {
        existingMap.set(`${t.folderPath}/${t.fileName}:${t.fileSize}`, t);
      }

      const newlyAdded: Track[] = [];
      for (let i = 0; i < audioFiles.length; i++) {
        const file = audioFiles[i];
        const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || '';
        const folderPath = relPath.includes('/')
          ? relPath.split('/').slice(0, -1).join('/')
          : 'Downloads';

        const dedupeKey = `${folderPath}/${file.name}:${file.size}`;
        if (!existingMap.has(dedupeKey)) {
          const meta = await extractAudioMetadata(file);
          const baseName = file.name.replace(/\.[^/.]+$/, '').toLowerCase();
          const matchedLrc = lrcMap.get(baseName) ?? null;

          const newTrack: Track = {
            id: crypto.randomUUID(),
            title: meta.title,
            artist: meta.artist,
            album: meta.album,
            genre: meta.genre,
            trackNumber: meta.trackNumber,
            duration: meta.duration,
            folderPath,
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type || `audio/${getFileExtension(file.name)}`,
            extension: getFileExtension(file.name).toUpperCase(),
            addedAt: Date.now() + i,
            lastPlayedAt: null,
            playCount: 0,
            isFavorite: false,
            artworkDataUrl: meta.artworkDataUrl,
            embeddedLyrics: meta.embeddedLyrics,
            lrcContent: matchedLrc,
            fileBlob: file,
          };
          newlyAdded.push(newTrack);
        }

        setScanProgress({ processed: i + 1, total: audioFiles.length });
      }

      if (newlyAdded.length > 0) {
        await saveTracks(newlyAdded);
        const combined = [...tracksRef.current, ...newlyAdded];
        setTracks(combined);
        if (queueRef.current.length === 0) {
          setQueue(combined.map((t) => t.id));
        } else {
          setQueue((prev) => [...prev, ...newlyAdded.map((t) => t.id)]);
        }
        showNotice(`Imported ${newlyAdded.length} track${newlyAdded.length === 1 ? '' : 's'} into FALIZ MUSIC.`);
      } else {
        showNotice('Library is already up to date — no duplicates added.');
      }

      if (!preferencesRef.current.hasCompletedOnboarding) {
        const nextPrefs = { ...preferencesRef.current, hasCompletedOnboarding: true };
        setPreferences(nextPrefs);
        persistPreferences(nextPrefs);
      }

      setIsScanning(false);
      setScanProgress(null);
    },
    [showNotice],
  );

  const removeTrack = useCallback(
    async (trackId: string) => {
      await dbDeleteTrack(trackId);
      setTracks((prev) => prev.filter((t) => t.id !== trackId));
      setQueue((prev) => prev.filter((id) => id !== trackId));
      if (currentTrackIdRef.current === trackId) {
        engineRef.current?.pause();
        setCurrentTrackId(null);
        setIsPlaying(false);
      }
      showNotice('Removed track from FALIZ MUSIC library.');
    },
    [showNotice],
  );

  const playTrack = useCallback(
    async (trackId: string, customQueue?: string[]) => {
      if (customQueue && customQueue.length > 0) {
        setQueue(customQueue);
      } else if (!queueRef.current.includes(trackId)) {
        setQueue(visibleTracks.map((t) => t.id));
      }
      await playTrackInternal(trackId, true);
    },
    [playTrackInternal, visibleTracks],
  );

  const togglePlayPause = useCallback(() => {
    if (!currentTrackIdRef.current) {
      const first = visibleTracks[0];
      if (first) {
        void playTrack(first.id, visibleTracks.map((t) => t.id));
      }
      return;
    }
    if (isPlaying) {
      engineRef.current?.pause();
    } else {
      void engineRef.current?.play();
    }
  }, [isPlaying, playTrack, visibleTracks]);

  const seekTo = useCallback((seconds: number) => {
    engineRef.current?.seek(seconds);
    setCurrentTime(seconds);
  }, []);

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      const target = Math.max(0, Math.min(currentTime + deltaSeconds, duration || currentTime + deltaSeconds));
      seekTo(target);
    },
    [currentTime, duration, seekTo],
  );

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => !prev);
  }, []);

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const toggleFavorite = useCallback(async (trackId: string) => {
    const existing = tracksRef.current.find((t) => t.id === trackId);
    if (!existing) return;
    const updated: Track = { ...existing, isFavorite: !existing.isFavorite };
    setTracks((prev) => prev.map((t) => (t.id === trackId ? updated : t)));
    await saveTrack(updated);
  }, []);

  const updateTrackLrc = useCallback(
    async (trackId: string, lrcContent: string) => {
      const existing = tracksRef.current.find((t) => t.id === trackId);
      if (!existing) return;
      const updated: Track = { ...existing, lrcContent };
      setTracks((prev) => prev.map((t) => (t.id === trackId ? updated : t)));
      await saveTrack(updated);
      showNotice('Local lyrics file associated with track.');
    },
    [showNotice],
  );

  const reorderQueue = useCallback((fromIdx: number, toIdx: number) => {
    setQueue((prev) => {
      if (fromIdx < 0 || toIdx < 0 || fromIdx >= prev.length || toIdx >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  }, []);

  const removeFromQueue = useCallback((trackId: string) => {
    setQueue((prev) => prev.filter((id) => id !== trackId));
  }, []);

  const enqueueNext = useCallback(
    (trackId: string) => {
      setQueue((prev) => {
        const filtered = prev.filter((id) => id !== trackId);
        const curIdx = currentTrackIdRef.current ? filtered.indexOf(currentTrackIdRef.current) : -1;
        if (curIdx === -1) return [trackId, ...filtered];
        const next = [...filtered];
        next.splice(curIdx + 1, 0, trackId);
        return next;
      });
      showNotice('Added to Up Next.');
    },
    [showNotice],
  );

  const createPlaylist = useCallback(
    async (name: string, initialTrackIds: string[] = []): Promise<Playlist> => {
      const now = Date.now();
      const playlist: Playlist = {
        id: crypto.randomUUID(),
        name: name.trim() || 'Untitled Playlist',
        trackIds: initialTrackIds,
        coverImageDataUrl: null,
        createdAt: now,
        updatedAt: now,
        lastPlayedAt: null,
      };
      await savePlaylist(playlist);
      setPlaylists((prev) => [playlist, ...prev]);
      showNotice(`Created playlist "${playlist.name}".`);
      return playlist;
    },
    [showNotice],
  );

  const renamePlaylist = useCallback(async (playlistId: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id !== playlistId) return p;
        const updated = { ...p, name: clean, updatedAt: Date.now() };
        void savePlaylist(updated);
        return updated;
      }),
    );
  }, []);

  const updatePlaylistCover = useCallback(async (playlistId: string, coverDataUrl: string | null) => {
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id !== playlistId) return p;
        const updated = { ...p, coverImageDataUrl: coverDataUrl, updatedAt: Date.now() };
        void savePlaylist(updated);
        return updated;
      }),
    );
  }, []);

  const deletePlaylist = useCallback(
    async (playlistId: string) => {
      await dbDeletePlaylist(playlistId);
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      showNotice('Playlist deleted.');
    },
    [showNotice],
  );

  const addTrackToPlaylist = useCallback(
    async (playlistId: string, trackId: string) => {
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          const updated = {
            ...p,
            trackIds: [...p.trackIds, trackId],
            updatedAt: Date.now(),
          };
          void savePlaylist(updated);
          return updated;
        }),
      );
      showNotice('Added song to playlist.');
    },
    [showNotice],
  );

  const removeTrackFromPlaylist = useCallback(async (playlistId: string, trackIndex: number) => {
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id !== playlistId) return p;
        const nextIds = [...p.trackIds];
        nextIds.splice(trackIndex, 1);
        const updated = { ...p, trackIds: nextIds, updatedAt: Date.now() };
        void savePlaylist(updated);
        return updated;
      }),
    );
  }, []);

  const reorderPlaylistTrack = useCallback(
    async (playlistId: string, fromIdx: number, toIdx: number) => {
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId) return p;
          if (fromIdx < 0 || toIdx < 0 || fromIdx >= p.trackIds.length || toIdx >= p.trackIds.length) {
            return p;
          }
          const nextIds = [...p.trackIds];
          const [moved] = nextIds.splice(fromIdx, 1);
          nextIds.splice(toIdx, 0, moved);
          const updated = { ...p, trackIds: nextIds, updatedAt: Date.now() };
          void savePlaylist(updated);
          return updated;
        }),
      );
    },
    [],
  );

  const playPlaylist = useCallback(
    async (playlistId: string, shuffled = false) => {
      const target = playlists.find((p) => p.id === playlistId);
      if (!target || target.trackIds.length === 0) {
        showNotice('This playlist has no playable tracks.');
        return;
      }
      const validIds = target.trackIds.filter((id) => tracksRef.current.some((t) => t.id === id));
      if (validIds.length === 0) return;

      const updatedPlaylist = { ...target, lastPlayedAt: Date.now() };
      setPlaylists((prev) => prev.map((p) => (p.id === playlistId ? updatedPlaylist : p)));
      void savePlaylist(updatedPlaylist);

      setShuffle(shuffled);
      const startId = shuffled
        ? validIds[Math.floor(Math.random() * validIds.length)]
        : validIds[0];
      await playTrack(startId, validIds);
    },
    [playTrack, playlists, showNotice],
  );

  const updatePreferences = useCallback((patch: Partial<AppPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      persistPreferences(next);
      if (patch.volume !== undefined) engineRef.current?.setVolume(patch.volume);
      if (patch.playbackSpeed !== undefined) engineRef.current?.setPlaybackSpeed(patch.playbackSpeed);
      if (patch.defaultShuffle !== undefined) setShuffle(patch.defaultShuffle);
      if (patch.defaultRepeat !== undefined) setRepeatMode(patch.defaultRepeat);
      return next;
    });
  }, []);

  const updateEqSettings = useCallback((patch: Partial<EqSettings>) => {
    setEqSettings((prev) => {
      const next = { ...prev, ...patch };
      persistEqSettings(next);
      engineRef.current?.applyEqSettings(next);
      return next;
    });
  }, []);

  const applyEqPreset = useCallback((preset: EqPresetName) => {
    setEqSettings((prev) => {
      const next: EqSettings = {
        ...prev,
        preset,
        bands: [...EQ_PRESETS[preset]] as [number, number, number, number, number],
      };
      persistEqSettings(next);
      engineRef.current?.applyEqSettings(next);
      return next;
    });
  }, []);

  const resetEq = useCallback(() => {
    persistEqSettings(DEFAULT_EQ_SETTINGS);
    setEqSettings(DEFAULT_EQ_SETTINGS);
    engineRef.current?.applyEqSettings(DEFAULT_EQ_SETTINGS);
  }, []);

  const startSleepTimer = useCallback(
    (minutes: number) => {
      const mins = Math.max(1, Math.min(480, Math.round(minutes)));
      setSleepEndTimestamp(Date.now() + mins * 60 * 1000);
      showNotice(`Sleep timer set for ${mins} minute${mins === 1 ? '' : 's'}.`);
    },
    [showNotice],
  );

  const cancelSleepTimer = useCallback(() => {
    setSleepEndTimestamp(null);
    setSleepRemainingSeconds(null);
    showNotice('Sleep timer cancelled.');
  }, [showNotice]);

  const clearArtworkCache = useCallback(async () => {
    await clearCachedArtwork();
    setTracks((prev) => prev.map((t) => ({ ...t, artworkDataUrl: null })));
    showNotice('Cleared cached embedded album artwork.');
  }, [showNotice]);

  const addExcludedFolder = useCallback((folder: string) => {
    const clean = folder.trim();
    if (!clean) return;
    setPreferences((prev) => {
      if (prev.excludedFolders.includes(clean)) return prev;
      const next = { ...prev, excludedFolders: [...prev.excludedFolders, clean] };
      persistPreferences(next);
      return next;
    });
  }, []);

  const removeExcludedFolder = useCallback((folder: string) => {
    setPreferences((prev) => {
      const next = {
        ...prev,
        excludedFolders: prev.excludedFolders.filter((f) => f !== folder),
      };
      persistPreferences(next);
      return next;
    });
  }, []);

  const getFrequencyData = useCallback((target: Uint8Array<ArrayBuffer>): boolean => {
    return engineRef.current?.getFrequencyData(target) ?? false;
  }, []);

  const value: MusicContextValue = {
    tracks: visibleTracks,
    playlists,
    preferences,
    eqSettings,
    queue,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    shuffle,
    repeatMode,
    sleepRemainingSeconds,
    isLoadingLibrary,
    isScanning,
    scanProgress,
    statusMessage,
    isNowPlayingOpen,
    setIsNowPlayingOpen,
    clearStatusMessage,
    importFiles,
    removeTrack,
    playTrack,
    togglePlayPause,
    playNext: () => handleNextInternal(false),
    playPrevious: handlePreviousInternal,
    seekTo,
    seekBy,
    toggleShuffle,
    cycleRepeatMode,
    toggleFavorite,
    updateTrackLrc,
    reorderQueue,
    removeFromQueue,
    enqueueNext,
    createPlaylist,
    renamePlaylist,
    updatePlaylistCover,
    deletePlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    reorderPlaylistTrack,
    playPlaylist,
    updatePreferences,
    updateEqSettings,
    applyEqPreset,
    resetEq,
    startSleepTimer,
    cancelSleepTimer,
    clearArtworkCache,
    addExcludedFolder,
    removeExcludedFolder,
    getFrequencyData,
  };

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
};

export function useMusic(): MusicContextValue {
  const ctx = useContext(MusicContext);
  if (!ctx) {
    throw new Error('useMusic must be used within MusicProvider');
  }
  return ctx;
}
