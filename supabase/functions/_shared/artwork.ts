/** Print area for a front graphic: 12 × 16 inches. */
export const PRINT_WIDTH_IN = 12;
export const PRINT_HEIGHT_IN = 16;
/** Resolution a placed photo is printed at when it is too small to fill the area. */
export const MIN_DPI = 150;
/** An image that fills the area at this resolution or better is sent as it is (about 7% under MIN_DPI is fine). */
export const FILL_DPI = 140;
/** Below this many pixels on the short side an image is too small to print at all. */
export const MIN_SHORT_SIDE_PX = 300;
export const MAX_ARTWORK_BYTES = 15 * 1024 * 1024;
/** The print file canvas used for wrapped photos and template SVGs: 300 DPI on 12 × 16 in. */
export const CANVAS_W = 3600;
export const CANVAS_H = 4800;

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

export type ArtworkPlacement = {
  /** fill: sent as it is and scaled to the area. centered: wrapped in a print file and printed smaller. */
  mode: 'fill' | 'centered';
  dpi: number;
  printWidthIn: number;
  printHeightIn: number;
  /** Size of the printed image as a share of the print area, for the live preview. */
  widthFrac: number;
  heightFrac: number;
};

const round2 = (value: number): number => Math.round(value * 100) / 100;

/**
 * Where a photo of this size prints. Large photos fill the area as before. A small one keeps at
 * least MIN_DPI: it prints smaller, centered, and is never stretched to fill the area.
 */
export function imagePlacement(width: number, height: number): ArtworkPlacement {
  const fitDpi = Math.max(width / PRINT_WIDTH_IN, height / PRINT_HEIGHT_IN);
  const mode = fitDpi >= FILL_DPI ? 'fill' : 'centered';
  const dpi = mode === 'fill' ? fitDpi : MIN_DPI;
  const printWidthIn = round2(width / dpi);
  const printHeightIn = round2(height / dpi);
  return {
    mode,
    dpi: Math.round(dpi),
    printWidthIn,
    printHeightIn,
    widthFrac: Math.min(1, printWidthIn / PRINT_WIDTH_IN),
    heightFrac: Math.min(1, printHeightIn / PRINT_HEIGHT_IN),
  };
}

export const inchesToCm = (inches: number): number => Math.round(inches * 2.54 * 10) / 10;

export const SMALL_IMAGE_WARNING = 'Small image:';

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
  if (Math.min(width, height) < MIN_SHORT_SIDE_PX) {
    errors.push(
      'This image is ' + width + '×' + height + 'px, too small to print well. The short side needs at least ' + MIN_SHORT_SIDE_PX + 'px.',
    );
  } else {
    const placement = imagePlacement(width, height);
    if (placement.mode === 'centered') {
      warnings.push(
        SMALL_IMAGE_WARNING + ' it prints smaller, about ' + inchesToCm(placement.printWidthIn) + '×' + inchesToCm(placement.printHeightIn) + ' cm, to stay sharp.',
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/**
 * Base64 without btoa or Buffer, so it behaves the same in the app and in tests. Works in chunks
 * of 48 KB so a large photo does not become millions of tiny strings.
 */
export function toBase64(bytes: Uint8Array): string {
  const chunks: string[] = [];
  const CHUNK = 3 * 16384;
  for (let start = 0; start < bytes.length; start += CHUNK) {
    const end = Math.min(bytes.length, start + CHUNK);
    const codes: number[] = [];
    for (let i = start; i < end; i += 3) {
      const a = bytes[i];
      const has1 = i + 1 < end;
      const has2 = i + 2 < end;
      const n = (a << 16) | ((has1 ? bytes[i + 1] : 0) << 8) | (has2 ? bytes[i + 2] : 0);
      codes.push(
        BASE64.charCodeAt((n >> 18) & 63),
        BASE64.charCodeAt((n >> 12) & 63),
        has1 ? BASE64.charCodeAt((n >> 6) & 63) : 61,
        has2 ? BASE64.charCodeAt(n & 63) : 61,
      );
    }
    let text = '';
    for (let k = 0; k < codes.length; k += 8192) text += String.fromCharCode(...codes.slice(k, k + 8192));
    chunks.push(text);
  }
  return chunks.join('');
}

/** Size of the wrapped print file for a photo of this many bytes, without building it. */
export function wrappedSvgBytes(byteSize: number): number {
  return Math.ceil(byteSize / 3) * 4 + 1024;
}

export type PrintTransform = { scale: number; rotation: number; x: number; y: number };

const num = (value: number): string => String(Math.round(value * 1000) / 1000);

/**
 * Print file for an edited photo: the 3600 × 4800 canvas (12 × 16 in at 300 per inch) with the photo
 * centered on its own middle, then scaled (print units per image pixel), rotated (degrees clockwise)
 * and moved (x, y from the canvas centre). The app preview applies the same numbers.
 */
export function transformedImageSvg(options: {
  bytes: Uint8Array;
  mime: 'image/png' | 'image/jpeg';
  width: number;
  height: number;
  transform: PrintTransform;
}): string {
  const t = options.transform;
  const href = 'data:' + options.mime + ';base64,' + toBase64(options.bytes);
  const group = 'translate(' + num(CANVAS_W / 2 + t.x) + ' ' + num(CANVAS_H / 2 + t.y) + ') rotate(' + num(t.rotation) + ') scale(' + num(t.scale) + ')';
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + CANVAS_W + '" height="' + CANVAS_H + '" viewBox="0 0 ' + CANVAS_W + ' ' + CANVAS_H + '">',
    '  <rect width="100%" height="100%" fill="none"/>',
    '  <g transform="' + group + '">',
    '    <image x="' + num(-options.width / 2) + '" y="' + num(-options.height / 2) + '" width="' + options.width + '" height="' + options.height + '" preserveAspectRatio="none" xlink:href="' + href + '"/>',
    '  </g>',
    '</svg>',
  ].join('\n');
}

/**
 * Print file for a small photo: the same 3600 × 4800 canvas as the words templates, with the photo
 * centered at its placement size. The server and Gelato see an ordinary SVG print file.
 */
export function centeredImageSvg(options: { bytes: Uint8Array; mime: 'image/png' | 'image/jpeg'; width: number; height: number }): string {
  const placement = imagePlacement(options.width, options.height);
  const w = Math.round(placement.printWidthIn * 300);
  const h = Math.round(placement.printHeightIn * 300);
  const x = Math.round((CANVAS_W - w) / 2);
  const y = Math.round((CANVAS_H - h) / 2);
  const href = 'data:' + options.mime + ';base64,' + toBase64(options.bytes);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + CANVAS_W + '" height="' + CANVAS_H + '" viewBox="0 0 ' + CANVAS_W + ' ' + CANVAS_H + '">',
    '  <rect width="100%" height="100%" fill="none"/>',
    '  <image x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" preserveAspectRatio="xMidYMid meet" xlink:href="' + href + '"/>',
    '</svg>',
  ].join('\n');
}

import { WORDS_LAYOUT, layoutSubtitle, layoutWords } from './textLayout.ts';

export type TemplateId = 'big-word' | 'two-line' | 'chest';

export function templateSvg(options: {
  template: TemplateId;
  text: string;
  subtitle?: string;
  ink: string;
}): string {
  // Lay out the raw text, then escape each line for XML.
  const text = options.text.trim().slice(0, 40);
  const subtitle = (options.subtitle ?? '').trim().slice(0, 48);
  const ink = /^#[0-9A-Fa-f]{6}$/.test(options.ink) ? options.ink : '#111111';
  // Same layout as the live preview: break only at spaces, shrink to fit. See textLayout.ts.
  const spec = WORDS_LAYOUT[options.template];
  const baseSize = options.template === 'chest' ? 120 : options.template === 'two-line' ? 220 : 280;
  const maxWidth = spec.maxWidth * baseSize;
  const layout = layoutWords(text, { ...spec, baseSize, maxWidth });
  const size = layout.fontSize;
  const step = size * layout.lineHeight;
  const lines = layout.lines.length ? layout.lines : [''];
  // Anchor the block where the single line used to sit.
  const firstBaseline = options.template === 'chest' ? 700 : 2300 - ((lines.length - 1) * step) / 2;
  const titleSvg = lines
    .map(
      (line, i) =>
        '<text x="1800" y="' + Math.round(firstBaseline + i * step) + '" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="' + size.toFixed(1) + '" font-weight="700" fill="' + ink + '">' + escapeXml(line) + '</text>',
    )
    .join('\n  ');
  const sub = layoutSubtitle(subtitle, maxWidth, 120);
  const subtitleSvg =
    options.template === 'two-line' && sub.text
      ? '<text x="1800" y="' + Math.round(2700 + Math.max(0, lines.length - 1) * step * 0.5) + '" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="' + sub.fontSize.toFixed(1) + '" fill="' + ink + '">' + escapeXml(sub.text) + '</text>'
      : '';
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + CANVAS_W + '" height="' + CANVAS_H + '" viewBox="0 0 ' + CANVAS_W + ' ' + CANVAS_H + '">',
    '  <rect width="100%" height="100%" fill="none"/>',
    '  ' + titleSvg,
    '  ' + subtitleSvg,
    '</svg>',
  ].join('\n');
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
