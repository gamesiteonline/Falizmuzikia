import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Clock,
  FileCheck2,
  FolderX,
  HardDrive,
  Info,
  Palette,
  Play,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  Sliders,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import type {
  AccentTheme,
  EqPresetName,
  NavTab,
  RepeatMode,
  SettingsSubPage,
} from '../types/music';
import { APP_ICON_ART, formatDuration, formatFileSize } from '../utils/formatters';
import { FileImportTrigger } from './FileImportTrigger';
import { GlassSwitch, PageHeader } from './ui/GlassPrimitives';

interface SettingsScreenProps {
  initialSection?: SettingsSubPage;
  sectionTrigger?: number;
  onNavigate?: (tab: NavTab) => void;
  onOpenProfileModal?: () => void;
}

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

const SOCIAL_LINKS: {
  id: string;
  label: string;
  handle: string;
  href: string;
  iconSrc: string;
  external: boolean;
}[] = [
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    handle: '+255 796 339 436',
    href: 'https://wa.me/255796339436?s=t',
    iconSrc: '/assets/aistudio/download__2__f82bf86b.png',
    external: true,
  },
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@ard.sing',
    href: 'https://www.instagram.com/ard.sing',
    iconSrc: '/assets/aistudio/download_638288a0.png',
    external: true,
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    handle: '@gamesiteonline',
    href: 'https://www.tiktok.com/@gamesiteonline',
    iconSrc: '/assets/aistudio/1yaMcZljvS49tzIx_3fac76fe.webp',
    external: true,
  },
  {
    id: 'facebook',
    label: 'Facebook',
    handle: 'Profile',
    href: 'https://www.facebook.com/profile.php?id=61555020317398',
    iconSrc: '/assets/aistudio/download__3__33006677.png',
    external: true,
  },
  {
    id: 'youtube',
    label: 'YouTube',
    handle: '@gamesiteonline',
    href: 'https://youtube.com/@gamesiteonline?si=F28fRkA90qVoCdyE',
    iconSrc: '/assets/aistudio/download__1__4929f92c.png',
    external: true,
  },
  {
    id: 'email',
    label: 'Email',
    handle: 'gamesiteonlinetz@gmail.com',
    href: 'mailto:gamesiteonlinetz@gmail.com',
    iconSrc: '/assets/aistudio/download__4__2d03c56e.png',
    external: false,
  },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  initialSection,
  sectionTrigger,
  onNavigate,
  onOpenProfileModal,
}) => {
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

  const [subPage, setSubPage] = useState<SettingsSubPage>(initialSection ?? 'root');
  const [customMinutes, setCustomMinutes] = useState('25');
  const [excludeInput, setExcludeInput] = useState('');
  const [profileNameDraft, setProfileNameDraft] = useState(preferences.profileName);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    if (initialSection) {
      setSubPage(initialSection);
    }
  }, [initialSection, sectionTrigger]);

  useEffect(() => {
    setProfileNameDraft(preferences.profileName);
  }, [preferences.profileName]);

  const totalBytes = useMemo(
    () => tracks.reduce((sum, t) => sum + (t.fileSize || 0), 0),
    [tracks],
  );

  const handleBandChange = (idx: number, val: number) => {
    const nextBands = [...eqSettings.bands] as [number, number, number, number, number];
    nextBands[idx] = val;
    updateEqSettings({ preset: 'Custom', bands: nextBands });
  };

  if (subPage === 'equalizer') {
    return (
      <div className="space-y-6 pb-10">
        <PageHeader
          title="Equalizer"
          backLabel="Back to Settings"
          onBack={() => setSubPage('root')}
        />

        <section className="rounded-[24px] glass-surface-elevated p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">5-Band Graphic Equalizer</h2>
              <p className="text-xs text-[#C4B5FD] mt-0.5">
                Real-time Web Audio biquad filters, Bass Boost &amp; Stereo Virtualizer
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#E9D5FF]">
                  {eqSettings.enabled ? 'Enabled' : 'Bypassed'}
                </span>
                <GlassSwitch
                  checked={eqSettings.enabled}
                  onChange={() => updateEqSettings({ enabled: !eqSettings.enabled })}
                  ariaLabel="Toggle equalizer"
                />
              </div>
              <button
                type="button"
                onClick={resetEq}
                className="px-3.5 py-2 rounded-full glass-surface text-xs text-white hover:bg-white/15 inline-flex items-center gap-1.5 min-h-[36px]"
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
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium disabled:opacity-40 transition-colors ${
                  eqSettings.preset === preset
                    ? 'faliz-glow-btn text-white'
                    : 'glass-surface text-[#E9D5FF] hover:text-white'
                }`}
              >
                {preset}
              </button>
            ))}
            {eqSettings.preset === 'Custom' && (
              <span className="px-3 py-1.5 rounded-full glass-surface border-[#EC4899]/40 text-xs font-medium text-[#F0ABFC]">
                Custom Active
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
                aria-label="Bass Boost"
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
                aria-label="Stereo Virtualizer"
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
        <PageHeader
          title="Playback Preferences"
          backLabel="Back to Settings"
          onBack={() => setSubPage('root')}
        />

        <section className="rounded-[24px] glass-surface-elevated p-5 sm:p-6 space-y-5">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-sm font-medium text-white">Playback Speed</span>
              <span className="font-mono-tabular text-[#C4B5FD]">
                {preferences.playbackSpeed.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              aria-label="Playback Speed"
              min={0.5}
              max={2}
              step={0.05}
              value={preferences.playbackSpeed}
              onChange={(e) => updatePreferences({ playbackSpeed: Number(e.target.value) })}
              className="w-full faliz-range"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-2.5 border-t border-white/10">
            <div>
              <p className="text-sm font-medium text-white">Default Shuffle</p>
              <p className="text-xs text-[#C4B5FD]">Start sessions with shuffle enabled</p>
            </div>
            <GlassSwitch
              checked={preferences.defaultShuffle}
              onChange={() => updatePreferences({ defaultShuffle: !preferences.defaultShuffle })}
              ariaLabel="Default Shuffle"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-t border-white/10">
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
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${
                    preferences.defaultRepeat === mode
                      ? 'faliz-glow-btn text-white'
                      : 'glass-surface text-[#C4B5FD] hover:text-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 py-2.5 border-t border-white/10">
            <div>
              <p className="text-sm font-medium text-white">Gapless Playback</p>
              <p className="text-xs text-[#C4B5FD]">Seamless transitions between tracks</p>
            </div>
            <GlassSwitch
              checked={preferences.gaplessPlayback}
              onChange={() => updatePreferences({ gaplessPlayback: !preferences.gaplessPlayback })}
              ariaLabel="Gapless Playback"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-2.5 border-t border-white/10">
            <div>
              <p className="text-sm font-medium text-white">Resume Playback on Launch</p>
              <p className="text-xs text-[#C4B5FD]">Restore last track and position after restart</p>
            </div>
            <GlassSwitch
              checked={preferences.resumePlaybackOnLaunch}
              onChange={() =>
                updatePreferences({ resumePlaybackOnLaunch: !preferences.resumePlaybackOnLaunch })
              }
              ariaLabel="Resume Playback on Launch"
            />
          </div>
        </section>
      </div>
    );
  }

  if (subPage === 'sleep') {
    return (
      <div className="space-y-6 pb-10">
        <PageHeader
          title="Sleep Timer"
          backLabel="Back to Settings"
          onBack={() => setSubPage('root')}
        />

        <section className="rounded-[24px] glass-surface-elevated p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#EC4899]/35 to-[#A855F7]/35 border border-white/20 flex items-center justify-center text-white">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Auto-Stop Playback</h2>
                <p className="text-xs text-[#C4B5FD]">
                  Pause music automatically when the countdown finishes
                </p>
              </div>
            </div>
            {sleepRemainingSeconds !== null && (
              <span className="text-base font-mono-tabular font-semibold text-[#F0ABFC]">
                {formatDuration(sleepRemainingSeconds)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {[15, 30, 45, 60, 90].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => startSleepTimer(m)}
                className="px-4 py-2 rounded-full glass-surface text-xs font-medium text-white hover:bg-white/15 transition-colors"
              >
                {m} min
              </button>
            ))}
            {sleepRemainingSeconds !== null && (
              <button
                type="button"
                onClick={cancelSleepTimer}
                className="px-4 py-2 rounded-full bg-rose-500/25 border border-rose-400/35 text-xs font-medium text-rose-200 hover:bg-rose-500/35 transition-colors"
              >
                Cancel Timer
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = parseInt(customMinutes, 10);
              if (!Number.isNaN(parsed) && parsed > 0) startSleepTimer(parsed);
            }}
            className="flex items-center gap-2.5 pt-2 border-t border-white/10"
          >
            <input
              type="number"
              aria-label="Custom sleep timer minutes"
              min={1}
              max={480}
              value={customMinutes}
              onChange={(e) => setCustomMinutes(e.target.value)}
              className="h-11 w-24 px-4 rounded-full glass-input text-sm text-white font-mono-tabular"
            />
            <span className="text-xs text-[#C4B5FD]">minutes</span>
            <button
              type="submit"
              className="h-11 px-5 rounded-full faliz-glow-btn text-xs font-semibold text-white ml-auto"
            >
              Start Custom Timer
            </button>
          </form>
        </section>
      </div>
    );
  }

  if (subPage === 'scan' || subPage === 'storage') {
    return (
      <div className="space-y-6 pb-10">
        <PageHeader
          title={subPage === 'scan' ? 'Scan Music' : 'Storage & Cache'}
          backLabel="Back to Settings"
          onBack={() => setSubPage('root')}
        />

        <section className="rounded-[24px] glass-surface-elevated p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-white">Local Music Discovery</h2>
            <p className="text-xs text-[#C4B5FD] mt-0.5 font-mono-tabular">
              {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'} indexed ·{' '}
              {formatFileSize(totalBytes)} local audio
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
              className="h-11 px-4 rounded-full glass-surface text-xs font-medium text-white hover:bg-white/15 inline-flex items-center gap-2 transition-colors"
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
                className="h-11 flex-1 px-4 rounded-full glass-input text-sm text-white placeholder:text-[#C4B5FD]/60"
              />
              <button
                type="submit"
                className="h-11 px-5 rounded-full faliz-glow-btn text-xs font-semibold text-white"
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-surface text-xs text-white hover:bg-white/15 transition-colors"
                  >
                    <FolderX className="w-3.5 h-3.5" />
                    <span>{folder}</span>
                    <span aria-hidden="true">×</span>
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
        <PageHeader
          title="Theme & Appearance"
          backLabel="Back to Settings"
          onBack={() => setSubPage('root')}
        />

        <section className="rounded-[24px] glass-surface-elevated p-5 sm:p-6 space-y-5">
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

          <div className="space-y-2.5 pt-3 border-t border-white/10">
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
                  className={`px-4 py-2 rounded-full text-xs font-medium transition-colors ${
                    preferences.accentTheme === t.id
                      ? 'faliz-glow-btn text-white'
                      : 'glass-surface text-[#E9D5FF] hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/10">
            <div>
              <p className="text-sm font-medium text-white">Backdrop Tone</p>
              <p className="text-xs text-[#C4B5FD]">
                Switch between Deep Violet and Soft Lavender Navy
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                updatePreferences({
                  backdropMode:
                    preferences.backdropMode === 'deep_violet' ? 'soft_lavender' : 'deep_violet',
                })
              }
              className="px-4 py-2 rounded-full glass-surface text-xs font-semibold text-white hover:bg-white/15 transition-colors shrink-0"
            >
              {preferences.backdropMode === 'deep_violet' ? 'Deep Violet' : 'Soft Lavender'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/10">
            <div>
              <p className="text-sm font-medium text-white">Artwork Halo Glow</p>
              <p className="text-xs text-[#C4B5FD]">
                Luminous gradient ring around Now Playing cover
              </p>
            </div>
            <GlassSwitch
              checked={preferences.showArtworkGlow}
              onChange={() => updatePreferences({ showArtworkGlow: !preferences.showArtworkGlow })}
              ariaLabel="Artwork Halo Glow"
            />
          </div>
        </section>
      </div>
    );
  }

  const handleShareApp = async () => {
    const shareUrl = window.location.origin;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'FALIZ MUSIC',
          text: 'Check out FALIZ MUSIC — offline music player by GameSiteOnline.',
          url: shareUrl,
        });
        return;
      } catch {
        // User dismissed native share sheet or share unavailable; fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2500);
    } catch {
      setShareCopied(false);
    }
  };

  if (subPage === 'about') {
    return (
      <div className="space-y-6 pb-10">
        <PageHeader
          title="About FALIZ MUSIC"
          backLabel="Back to Settings"
          onBack={() => setSubPage('root')}
        />

        {/* Centered Brand Hero matching reference */}
        <section className="flex flex-col items-center text-center pt-4 pb-2 space-y-2.5">
          <img
            src={APP_ICON_ART}
            alt="FALIZ MUSIC"
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-3xl object-cover border border-[#D8B4FE]/35 shadow-xl shadow-[#A855F7]/30"
          />
          <div className="space-y-0.5">
            <h2 className="text-2xl font-bold tracking-tight text-white">FALIZ MUSIC</h2>
            <p className="text-xs font-mono-tabular text-[#C4B5FD]">Version 1.0.0</p>
            <p className="text-[11px] text-[#E9D5FF]/80">
              Fahad Mohamed · GameSiteOnline
            </p>
          </div>
        </section>

        {/* Share Card */}
        <section className="rounded-[24px] glass-surface overflow-hidden">
          <button
            type="button"
            onClick={() => void handleShareApp()}
            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.08] transition-colors min-h-[58px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-[#E9D5FF] shrink-0">
                {shareCopied ? (
                  <Check className="w-4.5 h-4.5 text-emerald-300" />
                ) : (
                  <Share2 className="w-4.5 h-4.5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">
                  {shareCopied ? 'App Link Copied!' : 'Share FALIZ MUSIC'}
                </p>
                <p className="text-xs text-[#C4B5FD] truncate">
                  Share this offline music player with friends
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-[#C4B5FD] shrink-0" />
          </button>
        </section>

        {/* Social Media & Contact */}
        <section className="rounded-[24px] glass-surface p-4 sm:p-5 space-y-3.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#C4B5FD] px-1">
            Follow &amp; Connect
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {SOCIAL_LINKS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                target={item.external ? '_blank' : undefined}
                rel={item.external ? 'noopener noreferrer' : undefined}
                title={`${item.label} (${item.handle})`}
                className="rounded-2xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 p-3 flex flex-col items-center justify-center gap-2 text-center transition-colors min-h-[82px]"
              >
                <img
                  src={item.iconSrc}
                  alt={item.label}
                  className="w-8 h-8 rounded-lg object-contain shrink-0"
                />
                <span className="text-[11px] font-medium text-[#E9D5FF] leading-tight">
                  {item.label}
                </span>
              </a>
            ))}
          </div>
          <p className="text-[11px] text-[#C4B5FD] text-center truncate px-2">
            gamesiteonlinetz@gmail.com · @gamesiteonline
          </p>
        </section>

        {/* Privacy Policy & Terms of Service Card matching reference */}
        <section className="rounded-[24px] glass-surface overflow-hidden divide-y divide-white/10">
          <button
            type="button"
            onClick={() => setLegalModal('privacy')}
            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.08] transition-colors min-h-[58px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-[#E9D5FF] shrink-0">
                <ShieldCheck className="w-4.5 h-4.5" />
              </div>
              <span className="text-sm font-semibold text-white">Privacy Policy</span>
            </div>
            <ChevronRight className="w-5 h-5 text-[#C4B5FD] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setLegalModal('terms')}
            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.08] transition-colors min-h-[58px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-[#E9D5FF] shrink-0">
                <FileCheck2 className="w-4.5 h-4.5" />
              </div>
              <span className="text-sm font-semibold text-white">Terms of Service</span>
            </div>
            <ChevronRight className="w-5 h-5 text-[#C4B5FD] shrink-0" />
          </button>
        </section>

        {/* Privacy / Terms Modal */}
        {legalModal && (
          <div
            onClick={() => setLegalModal(null)}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl glass-surface-elevated p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">
                  {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
                </h3>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setLegalModal(null)}
                  className="w-9 h-9 rounded-full glass-circle-btn flex items-center justify-center text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {legalModal === 'privacy' ? (
                <div className="space-y-2.5 text-xs sm:text-sm text-[#E9D5FF] leading-relaxed">
                  <p>
                    FALIZ MUSIC operates 100% locally and offline on your device. Imported audio files, cover artwork, playlists, and preferences are stored only in your browser&apos;s local storage (IndexedDB).
                  </p>
                  <p className="text-[#C4B5FD]">
                    We do not collect, upload, or share your personal listening history or local music files with external servers. For support, contact gamesiteonlinetz@gmail.com.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 text-xs sm:text-sm text-[#E9D5FF] leading-relaxed">
                  <p>
                    FALIZ MUSIC is developed by Fahad Mohamed (GameSiteOnline) for personal, offline audio playback and local music library organization.
                  </p>
                  <p className="text-[#C4B5FD]">
                    You retain full ownership and responsibility for the local audio files you import into the player. External social links open official GameSiteOnline / developer channels.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Root Settings List organized into PLAYBACK, AUDIO, LIBRARY, APPEARANCE, ABOUT
  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="Settings"
        backLabel="Back to Home"
        onBack={() => onNavigate?.('home')}
      />

      {/* PLAYBACK */}
      <section className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#C4B5FD] px-1">
          Playback
        </h2>
        <div className="space-y-2">
          <SettingsRow
            icon={Play}
            title="Playback Preferences"
            subtitle={`Speed ${preferences.playbackSpeed.toFixed(2)}x · Shuffle · Repeat · Gapless`}
            onClick={() => setSubPage('playback')}
          />
          <SettingsRow
            icon={Clock}
            title="Sleep Timer"
            subtitle={
              sleepRemainingSeconds !== null
                ? `Active · ${formatDuration(sleepRemainingSeconds)} remaining`
                : 'Auto-pause after 15–90 min or custom timer'
            }
            onClick={() => setSubPage('sleep')}
          />
        </div>
      </section>

      {/* AUDIO */}
      <section className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#C4B5FD] px-1">
          Audio
        </h2>
        <SettingsRow
          icon={Sliders}
          title="Equalizer"
          subtitle={
            eqSettings.enabled
              ? `${eqSettings.preset} preset · Bass ${eqSettings.bassBoost}%`
              : 'Bypassed · Tap to enhance your sound'
          }
          onClick={() => setSubPage('equalizer')}
        />
      </section>

      {/* LIBRARY */}
      <section className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#C4B5FD] px-1">
          Library
        </h2>
        <div className="space-y-2">
          <SettingsRow
            icon={Search}
            title="Scan Music"
            subtitle="Import local audio files & folders"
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

      {/* APPEARANCE */}
      <section className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#C4B5FD] px-1">
          Appearance
        </h2>
        <div className="space-y-2">
          <SettingsRow
            icon={Palette}
            title="Theme & Backdrop"
            subtitle="Purple Gradient · Accent lighting & artwork halo"
            onClick={() => setSubPage('appearance')}
          />
          <SettingsRow
            icon={User}
            title="Listener Profile"
            subtitle={`${preferences.profileName} · Avatar & display name`}
            onClick={() =>
              onOpenProfileModal ? onOpenProfileModal() : setSubPage('appearance')
            }
          />
        </div>
      </section>

      {/* ABOUT & SOCIAL MEDIA */}
      <section className="space-y-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#C4B5FD] px-1">
          About
        </h2>
        <SettingsRow
          icon={Info}
          title="About FALIZ MUSIC"
          subtitle="Version 1.0.0 · Share, Privacy Policy & Terms"
          onClick={() => setSubPage('about')}
        />

        <div className="rounded-[20px] glass-surface p-4 space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <p className="text-xs font-semibold text-white">Follow FALIZ MUSIC</p>
            <span className="text-[11px] text-[#C4B5FD]">GameSiteOnline</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {SOCIAL_LINKS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                target={item.external ? '_blank' : undefined}
                rel={item.external ? 'noopener noreferrer' : undefined}
                title={`${item.label} (${item.handle})`}
                className="rounded-2xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 py-2.5 px-2 flex flex-col items-center justify-center gap-1.5 text-center transition-colors"
              >
                <img
                  src={item.iconSrc}
                  alt={item.label}
                  className="w-7 h-7 rounded-lg object-contain shrink-0"
                />
                <span className="text-[10px] font-medium text-[#E9D5FF] leading-tight">
                  {item.label}
                </span>
              </a>
            ))}
          </div>
        </div>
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
    className="w-full rounded-[20px] glass-surface px-4 py-3.5 flex items-center gap-4 text-left hover:bg-white/[0.11] transition-colors min-h-[64px]"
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
