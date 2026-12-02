/** Print area for a front graphic: 12 × 16 inches. */
export const PRINT_WIDTH_IN = 12;
export const PRINT_HEIGHT_IN = 16;
export const MIN_DPI = 150;
export const BLOCK_DPI = 100;
export const MAX_ARTWORK_BYTES = 15 * 1024 * 1024;

const MIN_WIDTH = PRINT_WIDTH_IN * MIN_DPI;
const MIN_HEIGHT = PRINT_HEIGHT_IN * MIN_DPI;
const BLOCK_WIDTH = PRINT_WIDTH_IN * BLOCK_DPI;
const BLOCK_HEIGHT = PRINT_HEIGHT_IN * BLOCK_DPI;

export type ArtworkCheckInput = {
  kind: 'png' | 'jpeg' | 'svg' | 'template';
  width?: number;
  height?: number;
  byteSize: number;
};

export type ArtworkCheck = {
  ok: boolean;
  errors: string[];
  warnings: string[];
};

export function validateArtwork(input: ArtworkCheckInput): ArtworkCheck {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!Number.isFinite(input.byteSize) || input.byteSize <= 0) {
    errors.push('The file is empty.');
  } else if (input.byteSize > MAX_ARTWORK_BYTES) {
    errors.push('Keep the file under 15 MB.');
  }

  if (input.kind === 'svg' || input.kind === 'template') {
    if (input.kind === 'svg' && input.byteSize > 0 && input.byteSize < 80) {
      errors.push('This SVG looks too small to be a print.');
    }
    return { ok: errors.length === 0, errors, warnings };
  }

  const width = input.width ?? 0;
  const height = input.height ?? 0;
  if (width < BLOCK_WIDTH || height < BLOCK_HEIGHT) {
    errors.push(
      `This image is ${width}×${height}px. The print area needs at least ${BLOCK_WIDTH}×${BLOCK_HEIGHT}px, and ${MIN_WIDTH}×${MIN_HEIGHT}px looks sharp.`,
    );
  } else if (width < MIN_WIDTH || height < MIN_HEIGHT) {
    warnings.push(
      `Usable, but soft. ${MIN_WIDTH}×${MIN_HEIGHT}px (150 DPI on a ${PRINT_WIDTH_IN}×${PRINT_HEIGHT_IN}in print) stays sharp.`,
    );
  }

  return { ok: errors.length === 0, errors, warnings };
}

export type TemplateId = 'big-word' | 'two-line' | 'chest';

export function templateSvg(options: {
  template: TemplateId;
  text: string;
  subtitle?: string;
  ink: string;
}): string {
  const text = escapeXml(options.text.trim()).slice(0, 40);
  const subtitle = escapeXml((options.subtitle ?? '').trim()).slice(0, 48);
  const ink = /^#[0-9A-Fa-f]{6}$/.test(options.ink) ? options.ink : '#111111';
  const titleSize = options.template === 'chest' ? 120 : options.template === 'two-line' ? 220 : 280;
  const titleY = options.template === 'chest' ? 700 : 2300;
  const subtitleSvg =
    options.template === 'two-line' && subtitle
      ? `<text x="1800" y="2700" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="120" fill="${ink}">${subtitle}</text>`
      : '';
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="3600" height="4800" viewBox="0 0 3600 4800">
  <rect width="100%" height="100%" fill="none"/>
  <text x="1800" y="${titleY}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${titleSize}" font-weight="700" fill="${ink}">${text}</text>
  ${subtitleSvg}
</svg>`;
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
