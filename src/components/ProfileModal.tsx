import React, { useEffect, useRef, useState } from 'react';
import { Camera, User, X } from 'lucide-react';
import { useMusic } from '../context/MusicContext';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ open, onClose }) => {
  const { preferences, updatePreferences } = useMusic();
  const [nameDraft, setNameDraft] = useState(preferences.profileName);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setNameDraft(preferences.profileName);
    }
  }, [open, preferences.profileName]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim() || 'Music Lover';
    updatePreferences({ profileName: cleaned });
    onClose();
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updatePreferences({ profileAvatarDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl glass-surface-elevated p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">Listener Profile</h3>
          <button
            type="button"
            aria-label="Close profile dialog"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full glass-circle-btn text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            {preferences.profileAvatarDataUrl ? (
              <img
                src={preferences.profileAvatarDataUrl}
                alt={`${preferences.profileName} avatar`}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-full object-cover border-2 border-[#D8B4FE]/40"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#A855F7] to-[#EC4899] flex items-center justify-center text-white text-2xl font-bold border-2 border-[#D8B4FE]/40">
                {preferences.profileName.charAt(0).toUpperCase() || <User className="w-8 h-8" />}
              </div>
            )}
            <button
              type="button"
              aria-label="Change profile avatar"
              onClick={() => avatarInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full faliz-glow-btn text-white flex items-center justify-center border border-white/30"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>
          {preferences.profileAvatarDataUrl && (
            <button
              type="button"
              onClick={() => updatePreferences({ profileAvatarDataUrl: null })}
              className="text-xs text-[#C4B5FD] hover:text-white transition-colors"
            >
              Reset avatar photo
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="profile-name-input" className="text-xs font-medium text-[#E9D5FF]">
              Profile Username
            </label>
            <input
              id="profile-name-input"
              type="text"
              maxLength={32}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="Enter your name..."
              className="w-full h-11 px-4 rounded-full glass-input text-sm text-white placeholder:text-[#C4B5FD]/50"
              autoFocus
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full glass-surface text-xs font-medium text-[#E9D5FF] hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full faliz-glow-btn text-xs font-semibold text-white"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
