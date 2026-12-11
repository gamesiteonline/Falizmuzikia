/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Clock, Home, Library, ListMusic, Settings, X } from 'lucide-react';
import { CollectionDetailView } from './components/CollectionDetailView';
import { HomeScreen } from './components/HomeScreen';
import { LibraryScreen } from './components/LibraryScreen';
import { MiniPlayer } from './components/MiniPlayer';
import { NowPlayingModal } from './components/NowPlayingModal';
import { PlaylistPickerModal } from './components/PlaylistPickerModal';
import { PlaylistsScreen } from './components/PlaylistsScreen';
import { ProfileModal } from './components/ProfileModal';
import { SettingsScreen } from './components/SettingsScreen';
import { TrackInfoModal } from './components/TrackInfoModal';
import { LiquidBottomNav } from './components/ui/LiquidBottomNav';
import { MusicProvider, useMusic } from './context/MusicContext';
import type {
  DetailViewState,
  LibraryCategory,
  NavTab,
  SettingsSubPage,
  Track,
} from './types/music';
import { APP_ICON_ART, formatDuration } from './utils/formatters';

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'playlists', label: 'Playlists', icon: ListMusic },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const FalizMusicShell: React.FC = () => {
  const {
    currentTrack,
    preferences,
    sleepRemainingSeconds,
    statusMessage,
    clearStatusMessage,
  } = useMusic();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [detailView, setDetailView] = useState<DetailViewState>(null);
  const [focusSearchTrigger, setFocusSearchTrigger] = useState(0);
  const [libraryInitialCategory, setLibraryInitialCategory] = useState<LibraryCategory | undefined>(
    undefined,
  );
  const [settingsSection, setSettingsSection] = useState<SettingsSubPage>('root');
  const [settingsTrigger, setSettingsTrigger] = useState(0);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [playlistModalTrack, setPlaylistModalTrack] = useState<Track | null>(null);
  const [inspectTrack, setInspectTrack] = useState<Track | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  useEffect(() => {
    if (!statusMessage) return;
    const id = window.setTimeout(() => clearStatusMessage(), 4500);
    return () => window.clearTimeout(id);
  }, [statusMessage, clearStatusMessage]);

  const handleNavigate = (
    tab: NavTab,
    options?: {
      focusSearch?: boolean;
      playlistId?: string;
      category?: LibraryCategory;
      settingsSection?: SettingsSubPage;
    },
  ) => {
    setDetailView(null);
    setActiveTab(tab);
    if (options?.focusSearch) {
      setFocusSearchTrigger((c) => c + 1);
    }
    if (options?.category) {
      setLibraryInitialCategory(options.category);
    } else if (tab === 'library') {
      setLibraryInitialCategory('all');
    }
    if (options?.playlistId) {
      setSelectedPlaylistId(options.playlistId);
    }
    if (tab === 'settings') {
      setSettingsSection(options?.settingsSection ?? 'root');
      setSettingsTrigger((c) => c + 1);
    }
  };

  const bgClass =
    preferences.backdropMode === 'soft_lavender'
      ? 'faliz-ambient-soft'
      : 'faliz-ambient-bg';

  const stageKey = detailView
    ? `detail-${detailView.type}-${'name' in detailView ? detailView.name : detailView.id}`
    : `tab-${activeTab}`;

  return (
    <div
      className={`min-h-screen ${bgClass} text-white flex flex-col lg:flex-row relative overflow-x-clip`}
    >
      {/* Desktop Left Glass Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen p-5 border-r border-white/15 bg-[#120A33]/65 backdrop-blur-2xl z-20">
        <div className="flex items-center gap-3 px-2 py-2 mb-6">
          <img
            src={APP_ICON_ART}
            alt="FALIZ MUSIC icon"
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-xl object-cover border border-[#C084FC]/50 shrink-0 shadow-md shadow-[#A855F7]/25"
          />
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            FALIZ MUSIC
          </span>
        </div>

        <nav className="flex-1 space-y-1.5" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id && !detailView;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`relative w-full flex items-center gap-3 px-4 py-3 rounded-full text-sm font-medium transition-colors whitespace-nowrap min-h-[44px] ${
                  active ? 'text-white' : 'text-[#E9D5FF] hover:text-white hover:bg-white/10'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="desktop-nav-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full faliz-glow-btn -z-0"
                  />
                )}
                <Icon className="w-5 h-5 shrink-0 relative z-10" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => setProfileModalOpen(true)}
          className="mt-4 rounded-2xl glass-surface p-3 flex items-center gap-3 text-left hover:bg-white/15 transition-colors"
        >
          {preferences.profileAvatarDataUrl ? (
            <img
              src={preferences.profileAvatarDataUrl}
              alt={preferences.profileName}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-white/25 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#A855F7] to-[#EC4899] flex items-center justify-center text-white text-sm font-bold shrink-0">
              {preferences.profileName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{preferences.profileName}</p>
            <p className="text-[11px] text-[#C4B5FD]">Edit Profile</p>
          </div>
        </button>

        {sleepRemainingSeconds !== null && (
          <button
            type="button"
            onClick={() => handleNavigate('settings', { settingsSection: 'sleep' })}
            className="mt-3 rounded-2xl glass-surface p-3 flex items-center justify-between text-xs hover:bg-white/15 transition-colors"
          >
            <span className="inline-flex items-center gap-2 text-[#E9D5FF]">
              <Clock className="w-4 h-4 text-[#EC4899]" />
              <span>Sleep timer</span>
            </span>
            <span className="font-mono-tabular text-white font-semibold">
              {formatDuration(sleepRemainingSeconds)}
            </span>
          </button>
        )}
      </aside>

      {/* Main Content Stage */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <main
          className={`flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-4 ${
            currentTrack ? 'pb-44 lg:pb-28' : 'pb-28 lg:pb-12'
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={stageKey}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {detailView ? (
                <CollectionDetailView
                  detail={detailView}
                  onBack={() => setDetailView(null)}
                  onOpenDetail={(next) => setDetailView(next)}
                  onOpenPlaylistModal={setPlaylistModalTrack}
                  onInspectTrack={setInspectTrack}
                />
              ) : (
                <>
                  {activeTab === 'home' && (
                    <HomeScreen
                      onNavigate={handleNavigate}
                      onOpenDetail={(next) => setDetailView(next)}
                      onOpenProfileModal={() => setProfileModalOpen(true)}
                    />
                  )}
                  {activeTab === 'library' && (
                    <LibraryScreen
                      focusSearchTrigger={focusSearchTrigger}
                      initialCategory={libraryInitialCategory}
                      onNavigate={handleNavigate}
                      onOpenDetail={(next) => setDetailView(next)}
                      onOpenPlaylistModal={setPlaylistModalTrack}
                      onInspectTrack={setInspectTrack}
                    />
                  )}
                  {activeTab === 'playlists' && (
                    <PlaylistsScreen
                      initialSelectedPlaylistId={selectedPlaylistId}
                      onNavigate={handleNavigate}
                    />
                  )}
                  {activeTab === 'settings' && (
                    <SettingsScreen
                      initialSection={settingsSection}
                      sectionTrigger={settingsTrigger}
                      onNavigate={handleNavigate}
                      onOpenProfileModal={() => setProfileModalOpen(true)}
                    />
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Desktop Floating Mini Player */}
        {currentTrack && (
          <div className="hidden lg:block fixed bottom-5 left-72 right-8 max-w-3xl mx-auto z-30">
            <MiniPlayer />
          </div>
        )}
      </div>

      {/* Mobile Persistent Mini-Player + 4-Destination Floating Translucent Bottom Nav */}
      <div className="lg:hidden fixed bottom-3 left-3.5 right-3.5 z-30 flex flex-col items-center gap-2 pointer-events-none">
        {currentTrack && (
          <div className="w-full max-w-md pointer-events-auto">
            <MiniPlayer />
          </div>
        )}

        <LiquidBottomNav
          items={NAV_ITEMS}
          activeTab={activeTab}
          onSelect={handleNavigate}
        />
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {statusMessage && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="fixed top-4 right-4 z-50 max-w-sm rounded-2xl glass-surface-elevated px-4 py-3 flex items-center gap-3 text-xs text-white"
          >
            <span className="flex-1">{statusMessage}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={clearStatusMessage}
              className="text-[#C4B5FD] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals */}
      <NowPlayingModal
        onOpenPlaylistModal={setPlaylistModalTrack}
        onInspectTrack={setInspectTrack}
        onOpenDetail={(next) => setDetailView(next)}
        onNavigate={handleNavigate}
      />
      <PlaylistPickerModal
        track={playlistModalTrack}
        onClose={() => setPlaylistModalTrack(null)}
      />
      <TrackInfoModal
        track={inspectTrack}
        onClose={() => setInspectTrack(null)}
      />
      <ProfileModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <MusicProvider>
        <FalizMusicShell />
      </MusicProvider>
    </MotionConfig>
  );
}
