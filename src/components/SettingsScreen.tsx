import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FolderX,
  HardDrive,
  Info,
  Palette,
  Play,
  RotateCcw,
  Search,
  Sliders,
  Trash2,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { EQ_PRESETS } from '../services/db';
import type { AccentTheme, EqPresetName, NavTab, RepeatMode } from '../types/music';
import { APP_ICON_ART, formatDuration, formatFileSize } from '../utils/formatters';
import { FileImportTrigger } from './FileImportTrigger';

interface SettingsScreenProps {
  onNavigate?: (tab: NavTab) => void;
}

type SettingsSubPage = 'root' | 'equalizer' | 'playback' | 'scan' | 'storage' | 'appearance' | 'about';

const BAND_LABELS = ['60 Hz', '230 Hz', '910 Hz', '3.6 kHz', '14 kHz'];
const PRESET_LIST: EqPresetName[] = [
  'Normal',
  'Rock',
  'Pop',
  'Jazz',
  'Classical',
  'Dance',
  'Bass',
  'Vocal',
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onNavigate }) => {
  const {
    tracks,
    preferences,
    eqSettings,
    sleepRemainingSeconds,
    updatePreferences,
    updateEqSettings,
    applyEqPreset,
    resetEq,
    startSleepTimer,
    cancelSleepTimer,
    clearArtworkCache,
    addExcludedFolder,
    removeExcludedFolder,
  } = useMusic();

  const [subPage, setSubPage] = useState<SettingsSubPage>('root');
  const [customMinutes, setCustomMinutes] = useState('25');
  const [excludeInput, setExcludeInput] = useState('');
  const [profileNameDraft, setProfileNameDraft] = useState(preferences.profileName);

  const totalBytes = useMemo(
    () => tracks.reduce((sum, t) => sum + (t.fileSize || 0), 0),
    [tracks],
  );

  const handleBandChange = (idx: number, val: number) => {
    const nextBands = [...eqSettings.bands] as [number, number, number, number, number];
    nextBands[idx] = val;
    updateEqSettings({ preset: 'Custom', bands: nextBands });
  };

  const renderHeader = (title: string, backToRoot = false) => (
    <header className="flex items-center justify-between gap-4 pt-1 pb-2">
      <button
        type="button"
        aria-label="Back"
        onClick={() => (backToRoot ? setSubPage('root') : onNavigate?.('home'))}
        className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <h1 className="text-lg sm:text-xl font-semibold text-white">{title}</h1>
      <div className="w-11" />
    </header>
  );

  if (subPage === 'equalizer') {
    return (
      <div className="space-y-6 pb-10">
        {renderHeader('Equalizer', true)}

        <section className="rounded-3xl glass-surface-elevated p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">5-Band Graphic Equalizer</h2>
              <p className="text-xs text-[#C4B5FD]">
                Real-time Web Audio biquad filters, Bass Boost & Stereo Virtualizer
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateEqSettings({ enabled: !eqSettings.enabled })}
                className={`px-4 py-2 rounded-full text-xs font-semibold min-h-[38px] ${
                  eqSettings.enabled ? 'faliz-glow-btn text-white' : 'glass-surface text-[#C4B5FD]'
                }`}
              >
                {eqSettings.enabled ? 'Enabled' : 'Bypassed'}
              </button>
              <button
                type="button"
                onClick={resetEq}
                className="px-3.5 py-2 rounded-full glass-surface text-xs text-white inline-flex items-center gap-1.5 min-h-[38px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRESET_LIST.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={!eqSettings.enabled}
                onClick={() => applyEqPreset(preset)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium disabled:opacity-40 ${
                  eqSettings.preset === preset
                    ? 'faliz-glow-btn text-white'
                    : 'glass-surface text-[#E9D5FF]'
                }`}
              >
                {preset}
              </button>
            ))}
            {eqSettings.preset === 'Custom' && (
              <span className="px-3 py-1.5 text-xs text-[#E879F9]">
                Custom ({EQ_PRESETS.Custom ? 'Active' : ''})
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {BAND_LABELS.map((label, idx) => (
              <div key={label} className="rounded-2xl glass-surface p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-white font-medium">{label}</span>
                  <span className="font-mono-tabular text-[#C4B5FD]">
                    {eqSettings.bands[idx] > 0 ? `+${eqSettings.bands[idx]}` : eqSettings.bands[idx]} dB
                  </span>
                </div>
                <input
                  type="range"
                  aria-label={`${label} band`}
                  min={-12}
                  max={12}
                  step={1}
                  disabled={!eqSettings.enabled}
                  value={eqSettings.bands[idx]}
                  onChange={(e) => handleBandChange(idx, Number(e.target.value))}
                  className="w-full faliz-range"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl glass-surface p-4 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-white">Bass Boost</span>
                <span className="font-mono-tabular text-[#C4B5FD]">{eqSettings.bassBoost}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                disabled={!eqSettings.enabled}
                value={eqSettings.bassBoost}
                onChange={(e) => updateEqSettings({ bassBoost: Number(e.target.value) })}
                className="w-full faliz-range"
              />
            </div>

            <div className="rounded-2xl glass-surface p-4 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-white">Stereo Virtualizer</span>
                <span className="font-mono-tabular text-[#C4B5FD]">{eqSettings.virtualizer}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                disabled={!eqSettings.enabled}
                value={eqSettings.virtualizer}
                onChange={(e) => updateEqSettings({ virtualizer: Number(e.target.value) })}
                className="w-full faliz-range"
              />
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (subPage === 'playback') {
    return (
      <div className="space-y-6 pb-10">
        {renderHeader('Playback Settings', true)}

        <section className="rounded-3xl glass-surface-elevated p-6 space-y-5">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-sm font-medium text-white">Playback Speed</span>
              <span className="font-mono-tabular text-[#C4B5FD]">
                {preferences.playbackSpeed.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.05}
              value={preferences.playbackSpeed}
              onChange={(e) => updatePreferences({ playbackSpeed: Number(e.target.value) })}
              className="w-full faliz-range"
            />
          </div>

          <div className="flex items-center justify-between py-2 border-t border-white/10">
            <div>
              <p className="text-sm font-medium text-white">Default Shuffle</p>
              <p className="text-xs text-[#C4B5FD]">Start sessions with shuffle enabled</p>
            </div>
            <button
              type="button"
              onClick={() => updatePreferences({ defaultShuffle: !preferences.defaultShuffle })}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold ${
                preferences.defaultShuffle ? 'faliz-glow-btn text-white' : 'glass-surface text-[#C4B5FD]'
              }`}
            >
              {preferences.defaultShuffle ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-between py-2 border-t border-white/10">
            <div>
              <p className="text-sm font-medium text-white">Default Repeat Mode</p>
              <p className="text-xs text-[#C4B5FD]">Cycle off, repeat all, or repeat one</p>
            </div>
            <div className="flex gap-1.5">
              {(['off', 'all', 'one'] as RepeatMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updatePreferences({ defaultRepeat: mode })}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize ${
                    preferences.defaultRepeat === mode
                      ? 'faliz-glow-btn text-white'
                      : 'glass-surface text-[#C4B5FD]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between py-2 border-t border-white/10">
            <div>
              <p className="text-sm font-medium text-white">Gapless Playback</p>
              <p className="text-xs text-[#C4B5FD]">Seamless transitions between tracks</p>
            </div>
            <button
              type="button"
              onClick={() => updatePreferences({ gaplessPlayback: !preferences.gaplessPlayback })}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold ${
                preferences.gaplessPlayback ? 'faliz-glow-btn text-white' : 'glass-surface text-[#C4B5FD]'
              }`}
            >
              {preferences.gaplessPlayback ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-between py-2 border-t border-white/10">
            <div>
              <p className="text-sm font-medium text-white">Resume Playback on Launch</p>
              <p className="text-xs text-[#C4B5FD]">Restore last track and position after restart</p>
            </div>
            <button
              type="button"
              onClick={() =>
                updatePreferences({ resumePlaybackOnLaunch: !preferences.resumePlaybackOnLaunch })
              }
              className={`px-4 py-1.5 rounded-full text-xs font-semibold ${
                preferences.resumePlaybackOnLaunch
                  ? 'faliz-glow-btn text-white'
                  : 'glass-surface text-[#C4B5FD]'
              }`}
            >
              {preferences.resumePlaybackOnLaunch ? 'On' : 'Off'}
            </button>
          </div>

          {/* Sleep Timer */}
          <div className="pt-3 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#EC4899]" />
                <span className="text-sm font-semibold text-white">Sleep Timer</span>
              </div>
              {sleepRemainingSeconds !== null && (
                <span className="text-sm font-mono-tabular font-semibold text-[#E879F9]">
                  {formatDuration(sleepRemainingSeconds)}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {[15, 30, 45, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => startSleepTimer(m)}
                  className="px-4 py-2 rounded-full glass-surface text-xs font-medium text-white hover:bg-white/15"
                >
                  {m} min
                </button>
              ))}
              {sleepRemainingSeconds !== null && (
                <button
                  type="button"
                  onClick={cancelSleepTimer}
                  className="px-4 py-2 rounded-full bg-rose-500/20 text-xs font-medium text-rose-200"
                >
                  Cancel
                </button>
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = parseInt(customMinutes, 10);
                if (!Number.isNaN(parsed) && parsed > 0) startSleepTimer(parsed);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="number"
                min={1}
                max={480}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(e.target.value)}
                className="h-10 w-24 px-3 rounded-full glass-input text-sm text-white font-mono-tabular"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-full faliz-glow-btn text-xs font-semibold text-white"
              >
                Set Custom
              </button>
            </form>
          </div>
        </section>
      </div>
    );
  }

  if (subPage === 'scan' || subPage === 'storage') {
    return (
      <div className="space-y-6 pb-10">
        {renderHeader(subPage === 'scan' ? 'Scan Music' : 'Storage & Cache', true)}

        <section className="rounded-3xl glass-surface-elevated p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-white">Local Music Discovery</h2>
            <p className="text-xs text-[#C4B5FD] mt-0.5 font-mono-tabular">
              {tracks.length} tracks indexed · {formatFileSize(totalBytes)} local audio
            </p>
            <p className="text-xs text-[#C4B5FD] mt-1">
              Supported formats: MP3, FLAC, WAV, AAC, M4A, OGG, OPUS, WEBM
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <FileImportTrigger />
            <button
              type="button"
              onClick={() => void clearArtworkCache()}
              className="h-11 px-4 rounded-full glass-surface text-xs font-medium text-white inline-flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear Cached Artwork</span>
            </button>
          </div>

          <div className="pt-4 border-t border-white/10 space-y-3">
            <p className="text-xs font-semibold text-white">Excluded Folders</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addExcludedFolder(excludeInput);
                setExcludeInput('');
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={excludeInput}
                onChange={(e) => setExcludeInput(e.target.value)}
                placeholder="Folder name to exclude..."
                className="h-10 flex-1 px-4 rounded-full glass-input text-sm text-white placeholder:text-[#C4B5FD]/60"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-full faliz-glow-btn text-xs font-semibold text-white"
              >
                Exclude
              </button>
            </form>

            {preferences.excludedFolders.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {preferences.excludedFolders.map((folder) => (
                  <button
                    key={folder}
                    type="button"
                    onClick={() => removeExcludedFolder(folder)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-surface text-xs text-white"
                  >
                    <FolderX className="w-3.5 h-3.5" />
                    <span>{folder}</span>
                    <span>×</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }

  if (subPage === 'appearance') {
    return (
      <div className="space-y-6 pb-10">
        {renderHeader('Appearance & Profile', true)}

        <section className="rounded-3xl glass-surface-elevated p-6 space-y-5">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-white">Listener Profile Name</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updatePreferences({ profileName: profileNameDraft.trim() || 'Music Lover' });
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={profileNameDraft}
                onChange={(e) => setProfileNameDraft(e.target.value)}
                className="h-11 flex-1 px-4 rounded-full glass-input text-sm text-white"
              />
              <button
                type="submit"
                className="h-11 px-5 rounded-full faliz-glow-btn text-xs font-semibold text-white"
              >
                Save
              </button>
            </form>
          </div>

          <div className="space-y-2 pt-3 border-t border-white/10">
            <p className="text-sm font-semibold text-white">Accent Lighting</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'violet', label: 'Purple Gradient' },
                  { id: 'electric_blue', label: 'Electric Blue' },
                  { id: 'magenta_prism', label: 'Magenta Prism' },
                ] as { id: AccentTheme; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updatePreferences({ accentTheme: t.id })}
                  className={`px-4 py-2 rounded-full text-xs font-medium ${
                    preferences.accentTheme === t.id
                      ? 'faliz-glow-btn text-white'
                      : 'glass-surface text-[#E9D5FF]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-white/10">
            <div>
              <p className="text-sm font-medium text-white">Backdrop Tone</p>
              <p className="text-xs text-[#C4B5FD]">Switch between Deep Violet and Soft Lavender Navy</p>
            </div>
            <button
              type="button"
              onClick={() =>
                updatePreferences({
                  backdropMode:
                    preferences.backdropMode === 'deep_violet' ? 'soft_lavender' : 'deep_violet',
                })
              }
              className="px-4 py-1.5 rounded-full glass-surface text-xs font-semibold text-white"
            >
              {preferences.backdropMode === 'deep_violet' ? 'Deep Violet' : 'Soft Lavender'}
            </button>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-white/10">
            <div>
              <p className="text-sm font-medium text-white">Artwork Halo Glow</p>
              <p className="text-xs text-[#C4B5FD]">Luminous gradient ring around Now Playing cover</p>
            </div>
            <button
              type="button"
              onClick={() => updatePreferences({ showArtworkGlow: !preferences.showArtworkGlow })}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold ${
                preferences.showArtworkGlow ? 'faliz-glow-btn text-white' : 'glass-surface text-[#C4B5FD]'
              }`}
            >
              {preferences.showArtworkGlow ? 'On' : 'Off'}
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (subPage === 'about') {
    return (
      <div className="space-y-6 pb-10">
        {renderHeader('About FALIZ MUSIC', true)}

        <section className="rounded-3xl glass-surface-elevated p-6 space-y-5">
          <div className="flex items-center gap-4">
            <img
              src={APP_ICON_ART}
              alt="FALIZ MUSIC"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover border border-white/25"
            />
            <div>
              <h2 className="text-xl font-bold text-white">FALIZ MUSIC</h2>
              <p className="text-xs text-[#C4B5FD]">Version 1.0.0 · Offline Music Player</p>
              <p className="text-xs text-[#E9D5FF] mt-0.5">
                Developer: Fahad Mohamed · GameSiteOnline
              </p>
              <p className="text-[11px] font-mono-tabular text-[#C4B5FD]/80">
                com.gamesiteonline.falizmusic
              </p>
            </div>
          </div>

          <a
            href="/downloads/FALIZ-MUSIC-source.zip"
            download="FALIZ-MUSIC-source.zip"
            className="w-full h-12 rounded-full faliz-glow-btn text-sm font-semibold text-white inline-flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Download Complete Flutter Source ZIP</span>
          </a>

          <p className="text-xs text-[#C4B5FD] leading-relaxed">
            Includes the full 8-layer Flutter/Dart Android codebase, Gradle setup, adaptive icon/splash assets, unit/widget/integration tests, and build docs. Note: compiling a binary APK requires Flutter SDK &amp; Android SDK locally.
          </p>
        </section>
      </div>
    );
  }

  // Screen 6 Root Settings List
  return (
    <div className="space-y-6 pb-10">
      {renderHeader('Settings', false)}

      {/* Audio Settings */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold tracking-wide text-[#C4B5FD] px-1">
          Audio Settings
        </h2>
        <div className="space-y-2.5">
          <SettingsRow
            icon={Sliders}
            title="Equalizer"
            subtitle="Enhance your sound"
            onClick={() => setSubPage('equalizer')}
          />
          <SettingsRow
            icon={Play}
            title="Playback Settings"
            subtitle="Shuffle, Repeat, Speed, Sleep Timer"
            onClick={() => setSubPage('playback')}
          />
        </div>
      </section>

      {/* Library */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold tracking-wide text-[#C4B5FD] px-1">Library</h2>
        <div className="space-y-2.5">
          <SettingsRow
            icon={Search}
            title="Scan Music"
            subtitle="Find music on your device"
            onClick={() => setSubPage('scan')}
          />
          <SettingsRow
            icon={HardDrive}
            title="Storage & Cache"
            subtitle={`${tracks.length} tracks · ${formatFileSize(totalBytes)}`}
            onClick={() => setSubPage('storage')}
          />
        </div>
      </section>

      {/* Appearance */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold tracking-wide text-[#C4B5FD] px-1">Appearance</h2>
        <SettingsRow
          icon={Palette}
          title="Theme"
          subtitle="Purple Gradient · Profile & Artwork"
          onClick={() => setSubPage('appearance')}
        />
      </section>

      {/* About */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold tracking-wide text-[#C4B5FD] px-1">About</h2>
        <SettingsRow
          icon={Info}
          title="About FALIZ MUSIC"
          subtitle="v1.0.0 · GameSiteOnline · Source ZIP"
          onClick={() => setSubPage('about')}
        />
      </section>
    </div>
  );
};

interface SettingsRowProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
  onClick: () => void;
}

const SettingsRow: React.FC<SettingsRowProps> = ({ icon: Icon, title, subtitle, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full rounded-2xl glass-surface px-4 py-3.5 flex items-center gap-4 text-left hover:bg-white/[0.12] transition-colors min-h-[64px]"
  >
    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#A855F7]/30 to-[#3B82F6]/30 border border-white/20 flex items-center justify-center text-[#E9D5FF] shrink-0">
      <Icon className="w-5 h-5" />
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-sm font-semibold text-white">{title}</p>
      <p className="text-xs text-[#C4B5FD] truncate mt-0.5">{subtitle}</p>
    </div>
    <ChevronRight className="w-5 h-5 text-[#C4B5FD] shrink-0" />
  </button>
);
