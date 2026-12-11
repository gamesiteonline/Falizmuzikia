export interface ArtworkPalette {
  primary: string;
  secondary: string;
}

const DEFAULT_PALETTE: ArtworkPalette = {
  primary: 'rgba(168, 85, 247, 0.45)',
  secondary: 'rgba(59, 130, 246, 0.4)',
};

const paletteCache = new Map<string, ArtworkPalette>();

export async function extractArtworkPalette(src: string | null): Promise<ArtworkPalette> {
  if (!src) return DEFAULT_PALETTE;
  const cached = paletteCache.get(src);
  if (cached) return cached;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(DEFAULT_PALETTE);
          return;
        }
        ctx.drawImage(img, 0, 0, 16, 16);
        const { data } = ctx.getImageData(0, 0, 16, 16);

        let r1 = 0;
        let g1 = 0;
        let b1 = 0;
        let c1 = 0;
        let r2 = 0;
        let g2 = 0;
        let b2 = 0;
        let c2 = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;

          if (i < data.length / 2) {
            const weight = sat > 0.25 ? 2 : 1;
            r1 += r * weight;
            g1 += g * weight;
            b1 += b * weight;
            c1 += weight;
          } else {
            const weight = sat > 0.25 ? 2 : 1;
            r2 += r * weight;
            g2 += g * weight;
            b2 += b * weight;
            c2 += weight;
          }
        }

        const primary =
          c1 > 0
            ? `rgba(${Math.round(r1 / c1)}, ${Math.round(g1 / c1)}, ${Math.round(b1 / c1)}, 0.48)`
            : DEFAULT_PALETTE.primary;
        const secondary =
          c2 > 0
            ? `rgba(${Math.round(r2 / c2)}, ${Math.round(g2 / c2)}, ${Math.round(b2 / c2)}, 0.42)`
            : DEFAULT_PALETTE.secondary;

        const palette = { primary, secondary };
        paletteCache.set(src, palette);
        resolve(palette);
      } catch {
        resolve(DEFAULT_PALETTE);
      }
    };
    img.onerror = () => resolve(DEFAULT_PALETTE);
    img.src = src;
  });
}
