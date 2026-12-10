import React, { useRef, useState } from 'react';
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

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim() || 'Listener';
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
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl glass-surface-elevated p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">Listener Profile</h3>
          <button
            type="button"
            aria-label="Close profile dialog"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-white/70 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            {preferences.profileAvatarDataUrl ? (
              <img
                src={preferences.profileAvatarDataUrl}
                alt={`${preferences.profileName} avatar`}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-full object-cover border-2 border-white/25"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#A855F7] to-[#6366F1] flex items-center justify-center text-white text-2xl font-bold border-2 border-white/25">
                {preferences.profileName.charAt(0).toUpperCase() || <User className="w-8 h-8" />}
              </div>
            )}
            <button
              type="button"
              aria-label="Change profile avatar"
              onClick={() => avatarInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#A855F7] text-white flex items-center justify-center border border-white/30 shadow-lg"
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
              className="text-xs text-white/60 hover:text-white"
            >
              Reset avatar photo
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="profile-name-input" className="text-xs font-medium text-white/80">
              Profile Username
            </label>
            <input
              id="profile-name-input"
              type="text"
              maxLength={32}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="Enter your name..."
              className="w-full h-11 px-3.5 rounded-xl glass-input text-sm text-white placeholder:text-white/40"
              autoFocus
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl glass-surface text-xs font-medium text-white/80 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#A855F7] hover:bg-[#9333EA] text-xs font-semibold text-white transition-colors"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
