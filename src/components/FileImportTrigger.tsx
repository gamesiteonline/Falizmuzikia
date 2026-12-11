import React, { useRef } from 'react';
import { FolderOpen, Music2 } from 'lucide-react';
import { useMusic } from '../context/MusicContext';

interface FileImportTriggerProps {
  compact?: boolean;
}

export const FileImportTrigger: React.FC<FileImportTriggerProps> = ({ compact = false }) => {
  const { importFiles, isScanning, scanProgress } = useMusic();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void importFiles(e.target.files);
      e.target.value = '';
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="audio/*,.mp3,.flac,.wav,.aac,.m4a,.ogg,.opus,.webm,.lrc"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        webkitdirectory=""
        onChange={handleFileChange}
        className="hidden"
      />

      <button
        type="button"
        disabled={isScanning}
        onClick={() => folderInputRef.current?.click()}
        className={`inline-flex items-center justify-center gap-2 font-semibold text-white rounded-full faliz-glow-btn whitespace-nowrap shrink-0 min-h-[44px] disabled:opacity-60 ${
          compact ? 'px-4 py-2 text-xs' : 'px-5 py-2.5 text-sm'
        }`}
      >
        <FolderOpen className="w-4 h-4" />
        <span>
          {isScanning && scanProgress
            ? `Scanning ${scanProgress.processed}/${scanProgress.total}`
            : 'Select Music Folder'}
        </span>
      </button>

      <button
        type="button"
        disabled={isScanning}
        onClick={() => fileInputRef.current?.click()}
        className={`inline-flex items-center justify-center gap-2 font-medium text-[#E9D5FF] hover:text-white rounded-full glass-surface hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 min-h-[44px] disabled:opacity-60 ${
          compact ? 'px-4 py-2 text-xs' : 'px-5 py-2.5 text-sm'
        }`}
      >
        <Music2 className="w-4 h-4" />
        <span>Import Audio Files</span>
      </button>
    </div>
  );
};
