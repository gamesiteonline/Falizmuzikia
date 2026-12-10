import type { LyricLine } from '../types/music';

export interface ParsedAudioMetadata {
  title: string;
  artist: string;
  album: string;
  genre: string;
  trackNumber: number;
  artworkDataUrl: string | null;
  embeddedLyrics: string | null;
  duration: number;
}

const SUPPORTED_AUDIO_EXTENSIONS = new Set([
  'mp3',
  'flac',
  'wav',
  'aac',
  'm4a',
  'ogg',
  'opus',
  'webm',
]);

export function isSupportedAudioFile(fileName: string): boolean {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  return SUPPORTED_AUDIO_EXTENSIONS.has(ext);
}

export function getFileExtension(fileName: string): string {
  return fileName.split('.').pop()?.toLowerCase() ?? 'audio';
}

function cleanText(value: string | undefined | null): string {
  if (!value) return '';
  return value.replace(/\0/g, '').trim();
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function decodeTextBytes(bytes: Uint8Array, encodingByte: number): string {
  if (bytes.length === 0) return '';
  try {
    if (encodingByte === 0) {
      return new TextDecoder('iso-8859-1').decode(bytes);
    }
    if (encodingByte === 1) {
      return new TextDecoder('utf-16').decode(bytes);
    }
    if (encodingByte === 2) {
      return new TextDecoder('utf-16be').decode(bytes);
    }
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }
}

function readSynchsafeInt(view: DataView, offset: number): number {
  return (
    ((view.getUint8(offset) & 0x7f) << 21) |
    ((view.getUint8(offset + 1) & 0x7f) << 14) |
    ((view.getUint8(offset + 2) & 0x7f) << 7) |
    (view.getUint8(offset + 3) & 0x7f)
  );
}

function parseId3v2(buffer: ArrayBuffer): Partial<ParsedAudioMetadata> {
  const result: Partial<ParsedAudioMetadata> = {};
  if (buffer.byteLength < 10) return result;

  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  if (bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
    return result;
  }

  const versionMajor = bytes[3];
  if (versionMajor < 2 || versionMajor > 4) return result;

  const tagSize = readSynchsafeInt(view, 6);
  const end = Math.min(buffer.byteLength, 10 + tagSize);
  let offset = 10;

  // Skip extended header if present (bit 6 of flags)
  if ((bytes[5] & 0x40) !== 0 && offset + 4 <= end) {
    const extSize =
      versionMajor === 4
        ? readSynchsafeInt(view, offset)
        : view.getUint32(offset);
    offset += Math.max(4, extSize);
  }

  while (offset + (versionMajor === 2 ? 6 : 10) <= end) {
    let frameId = '';
    let frameSize = 0;

    if (versionMajor === 2) {
      frameId = String.fromCharCode(
        bytes[offset],
        bytes[offset + 1],
        bytes[offset + 2],
      );
      frameSize =
        (bytes[offset + 3] << 16) |
        (bytes[offset + 4] << 8) |
        bytes[offset + 5];
      offset += 6;
    } else {
      frameId = String.fromCharCode(
        bytes[offset],
        bytes[offset + 1],
        bytes[offset + 2],
        bytes[offset + 3],
      );
      frameSize =
        versionMajor === 4
          ? readSynchsafeInt(view, offset + 4)
          : view.getUint32(offset + 4);
      offset += 10;
    }

    if (!frameId || frameId.charCodeAt(0) === 0 || frameSize <= 0) {
      break;
    }
    if (offset + frameSize > end) break;

    const frameData = bytes.subarray(offset, offset + frameSize);
    offset += frameSize;

    if (frameId === 'TIT2' || frameId === 'TT2') {
      result.title = cleanText(decodeTextBytes(frameData.subarray(1), frameData[0]));
    } else if (frameId === 'TPE1' || frameId === 'TP1') {
      result.artist = cleanText(decodeTextBytes(frameData.subarray(1), frameData[0]));
    } else if (frameId === 'TALB' || frameId === 'TAL') {
      result.album = cleanText(decodeTextBytes(frameData.subarray(1), frameData[0]));
    } else if (frameId === 'TCON' || frameId === 'TCO') {
      const rawGenre = cleanText(decodeTextBytes(frameData.subarray(1), frameData[0]));
      result.genre = rawGenre.replace(/^\(\d+\)/, '').trim() || rawGenre;
    } else if (frameId === 'TRCK' || frameId === 'TRK') {
      const rawTrack = cleanText(decodeTextBytes(frameData.subarray(1), frameData[0]));
      const parsed = parseInt(rawTrack.split('/')[0], 10);
      if (!Number.isNaN(parsed) && parsed > 0) {
        result.trackNumber = parsed;
      }
    } else if (frameId === 'USLT' && frameData.length > 4) {
      const encoding = frameData[0];
      // Skip 3-byte language + null-terminated content descriptor
      let pos = 4;
      const isUtf16 = encoding === 1 || encoding === 2;
      if (isUtf16) {
        while (pos + 1 < frameData.length && !(frameData[pos] === 0 && frameData[pos + 1] === 0)) {
          pos += 2;
        }
        pos += 2;
      } else {
        while (pos < frameData.length && frameData[pos] !== 0) {
          pos += 1;
        }
        pos += 1;
      }
      if (pos < frameData.length) {
        const lyrics = cleanText(decodeTextBytes(frameData.subarray(pos), encoding));
        if (lyrics) result.embeddedLyrics = lyrics;
      }
    } else if ((frameId === 'APIC' || frameId === 'PIC') && !result.artworkDataUrl && frameData.length > 8) {
      const encoding = frameData[0];
      let pos = 1;
      let mime = 'image/jpeg';

      if (frameId === 'APIC') {
        const mimeStart = pos;
        while (pos < frameData.length && frameData[pos] !== 0) pos += 1;
        mime = new TextDecoder('ascii').decode(frameData.subarray(mimeStart, pos)) || 'image/jpeg';
        pos += 1; // null terminator
      } else {
        const fmt = new TextDecoder('ascii').decode(frameData.subarray(pos, pos + 3)).toLowerCase();
        mime = fmt === 'png' ? 'image/png' : 'image/jpeg';
        pos += 3;
      }

      pos += 1; // picture type byte

      // skip description
      if (encoding === 1 || encoding === 2) {
        while (pos + 1 < frameData.length && !(frameData[pos] === 0 && frameData[pos + 1] === 0)) {
          pos += 2;
        }
        pos += 2;
      } else {
        while (pos < frameData.length && frameData[pos] !== 0) pos += 1;
        pos += 1;
      }

      if (pos < frameData.length) {
        const imgBytes = frameData.subarray(pos);
        if (imgBytes.length > 16) {
          result.artworkDataUrl = `data:${mime};base64,${uint8ToBase64(imgBytes)}`;
        }
      }
    }
  }

  return result;
}

function parseFlacMetadata(buffer: ArrayBuffer): Partial<ParsedAudioMetadata> {
  const result: Partial<ParsedAudioMetadata> = {};
  if (buffer.byteLength < 8) return result;
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  // "fLaC"
  if (bytes[0] !== 0x66 || bytes[1] !== 0x4c || bytes[2] !== 0x61 || bytes[3] !== 0x43) {
    return result;
  }

  let offset = 4;
  let isLast = false;

  while (!isLast && offset + 4 <= bytes.length) {
    const header = bytes[offset];
    isLast = (header & 0x80) !== 0;
    const blockType = header & 0x7f;
    const blockLength =
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3];
    offset += 4;

    if (offset + blockLength > bytes.length) break;

    if (blockType === 4) {
      // VORBIS_COMMENT
      let pos = offset;
      if (pos + 4 <= offset + blockLength) {
        const vendorLen = view.getUint32(pos, true);
        pos += 4 + vendorLen;
        if (pos + 4 <= offset + blockLength) {
          const commentCount = view.getUint32(pos, true);
          pos += 4;
          for (let i = 0; i < commentCount && pos + 4 <= offset + blockLength; i++) {
            const len = view.getUint32(pos, true);
            pos += 4;
            if (pos + len > offset + blockLength) break;
            const entry = new TextDecoder('utf-8').decode(bytes.subarray(pos, pos + len));
            pos += len;
            const eqIdx = entry.indexOf('=');
            if (eqIdx > 0) {
              const key = entry.slice(0, eqIdx).toUpperCase();
              const val = cleanText(entry.slice(eqIdx + 1));
              if (key === 'TITLE') result.title = val;
              else if (key === 'ARTIST') result.artist = val;
              else if (key === 'ALBUM') result.album = val;
              else if (key === 'GENRE') result.genre = val;
              else if (key === 'TRACKNUMBER') {
                const n = parseInt(val.split('/')[0], 10);
                if (!Number.isNaN(n)) result.trackNumber = n;
              } else if (key === 'LYRICS' || key === 'UNSYNCEDLYRICS') {
                result.embeddedLyrics = val;
              }
            }
          }
        }
      }
    } else if (blockType === 6 && !result.artworkDataUrl) {
      // PICTURE
      let pos = offset;
      if (pos + 32 <= offset + blockLength) {
        pos += 4; // picture type
        const mimeLen = view.getUint32(pos, false);
        pos += 4;
        const mime = new TextDecoder('ascii').decode(bytes.subarray(pos, pos + mimeLen)) || 'image/jpeg';
        pos += mimeLen;
        const descLen = view.getUint32(pos, false);
        pos += 4 + descLen + 16; // skip width, height, depth, indexed colors
        if (pos + 4 <= offset + blockLength) {
          const dataLen = view.getUint32(pos, false);
          pos += 4;
          if (pos + dataLen <= offset + blockLength && dataLen > 16) {
            result.artworkDataUrl = `data:${mime};base64,${uint8ToBase64(bytes.subarray(pos, pos + dataLen))}`;
          }
        }
      }
    }

    offset += blockLength;
  }

  return result;
}

function readAudioDuration(file: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const cleanup = () => {
      audio.src = '';
      URL.revokeObjectURL(url);
    };
    const timeout = window.setTimeout(() => {
      cleanup();
      resolve(0);
    }, 3500);

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timeout);
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      cleanup();
      resolve(dur);
    };
    audio.onerror = () => {
      window.clearTimeout(timeout);
      cleanup();
      resolve(0);
    };
    audio.src = url;
  });
}

function deriveTitleFromFilename(fileName: string): {
  title: string;
  artist: string;
} {
  const withoutExt = fileName.replace(/\.[^/.]+$/, '');
  const cleaned = withoutExt.replace(/^\d+[\s._-]+/, '').trim() || withoutExt;
  const parts = cleaned.split(/\s+-\s+/);
  if (parts.length >= 2) {
    return {
      artist: parts[0].trim(),
      title: parts.slice(1).join(' - ').trim(),
    };
  }
  return {
    artist: 'Unknown Artist',
    title: cleaned,
  };
}

export async function extractAudioMetadata(file: File): Promise<ParsedAudioMetadata> {
  const fallback = deriveTitleFromFilename(file.name);
  const ext = getFileExtension(file.name);

  let parsed: Partial<ParsedAudioMetadata> = {};
  try {
    // Read up to 2MB from the header for tags + embedded cover art without loading huge FLACs completely
    const headerSlice = file.slice(0, Math.min(file.size, 2 * 1024 * 1024));
    const buffer = await headerSlice.arrayBuffer();
    if (ext === 'mp3') {
      parsed = parseId3v2(buffer);
    } else if (ext === 'flac') {
      parsed = parseFlacMetadata(buffer);
    }
  } catch {
    // Fallback cleanly to filename metadata
  }

  const duration = await readAudioDuration(file);

  return {
    title: parsed.title || fallback.title,
    artist: parsed.artist || fallback.artist,
    album: parsed.album || 'Local Collection',
    genre: parsed.genre || 'Unclassified',
    trackNumber: parsed.trackNumber || 0,
    artworkDataUrl: parsed.artworkDataUrl || null,
    embeddedLyrics: parsed.embeddedLyrics || null,
    duration,
  };
}

export function parseLrcContent(raw: string): LyricLine[] {
  const lines = raw.split(/\r?\n/);
  const parsed: LyricLine[] = [];
  const timeRegex = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

  for (const line of lines) {
    const matches = [...line.matchAll(timeRegex)];
    if (matches.length === 0) continue;

    const text = line.replace(timeRegex, '').trim();
    if (!text) continue;

    for (const match of matches) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      const fracRaw = match[3] ?? '0';
      const ms =
        fracRaw.length === 3
          ? parseInt(fracRaw, 10)
          : fracRaw.length === 2
            ? parseInt(fracRaw, 10) * 10
            : parseInt(fracRaw, 10) * 100;

      const timeMs = (minutes * 60 + seconds) * 1000 + ms;
      parsed.push({ timeMs, text });
    }
  }

  return parsed.sort((a, b) => a.timeMs - b.timeMs);
}
