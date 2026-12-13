import { imagePlacement } from '../../../supabase/functions/_shared/artwork.ts';

/**
 * Placement of a photo on the print canvas, in print units: the 3600 × 4800 canvas is 12 × 16 in at
 * 300 units per inch. The preview multiplies these by its own pixels-per-unit, so the preview and the
 * print SVG use the same numbers.
 *
 * The functions marked 'worklet' also run on the UI thread during gestures, so they only use
 * numbers declared here (no imported values).
 */
export type ImageTransform = {
  /** Print units per image pixel. 2 = 150 DPI, 3 = 100 DPI. */
  scale: number;
  /** Clockwise degrees, any value. */
  rotation: number;
  /** Offset of the photo centre from the canvas centre, in print units. */
  x: number;
  y: number;
};

export const CANVAS_W = 3600;
export const CANVAS_H = 4800;
export const UNITS_PER_INCH = 300;
/** Smallest allowed size, as a share of the largest size that fits. */
export const MIN_SCALE_SHARE = 0.15;

export type PrintQuality = 'sharp' | 'ok' | 'soft';

/** Where a freshly picked photo sits: imagePlacement's size, centered, upright. */
export function defaultTransform(width: number, height: number): ImageTransform {
  const placement = imagePlacement(width, height);
  return { scale: (placement.printWidthIn * UNITS_PER_INCH) / width, rotation: 0, x: 0, y: 0 };
}

/** Width and height of the rotated photo's bounding box, in print units. */
export function rotatedBox(width: number, height: number, scale: number, rotation: number): { w: number; h: number } {
  'worklet';
  const rad = (rotation * Math.PI) / 180;
  const c = Math.abs(Math.cos(rad));
  const s = Math.abs(Math.sin(rad));
  return { w: scale * (width * c + height * s), h: scale * (width * s + height * c) };
}

/** Largest scale at which the rotated photo still fits inside the 12 × 16 in area. */
export function maxScale(width: number, height: number, rotation: number): number {
  'worklet';
  const unit = rotatedBox(width, height, 1, rotation);
  return Math.min(3600 / unit.w, 4800 / unit.h);
}

/** Keeps the whole rotated photo inside the print area: limits the scale, then the offset. */
export function clampTransform(t: ImageTransform, width: number, height: number): ImageTransform {
  'worklet';
  const max = maxScale(width, height, t.rotation);
  const min = max * 0.15;
  const scale = Math.min(max, Math.max(min, t.scale));
  const box = rotatedBox(width, height, scale, t.rotation);
  const limitX = Math.max(0, (3600 - box.w) / 2);
  const limitY = Math.max(0, (4800 - box.h) / 2);
  return {
    scale,
    rotation: t.rotation,
    x: Math.min(limitX, Math.max(-limitX, t.x)),
    y: Math.min(limitY, Math.max(-limitY, t.y)),
  };
}

/** Resolution the photo prints at: image pixels per printed inch. */
export function effectiveDpi(t: ImageTransform): number {
  return UNITS_PER_INCH / t.scale;
}

/** Sharp from 150 DPI, OK from 100, soft below. The order is never blocked. */
export function printQuality(dpi: number): PrintQuality {
  if (dpi >= 150 - 0.5) return 'sharp';
  if (dpi >= 100 - 0.5) return 'ok';
  return 'soft';
}

/** The photo's own printed size (before rotation), to one decimal of a centimetre. */
export function printSizeCm(t: ImageTransform, width: number, height: number): { w: number; h: number } {
  const cm = (px: number) => Math.round(((px * t.scale) / UNITS_PER_INCH) * 2.54 * 10) / 10;
  return { w: cm(width), h: cm(height) };
}

/** True when the photo is where it started (raw upload is only exact then). */
export function isDefaultTransform(t: ImageTransform, width: number, height: number): boolean {
  const d = defaultTransform(width, height);
  const turn = ((t.rotation % 360) + 360) % 360;
  return Math.abs(t.scale - d.scale) < 1e-6 * Math.max(1, d.scale) && Math.min(turn, 360 - turn) < 1e-6 && Math.abs(t.x) < 0.5 && Math.abs(t.y) < 0.5;
}

/** A quarter turn clockwise, then shrunk and moved if it no longer fits. */
export function rotateQuarter(t: ImageTransform, width: number, height: number): ImageTransform {
  return clampTransform({ ...t, rotation: Math.round((t.rotation + 90) / 90) * 90 }, width, height);
}

/** Where an image pixel (u, v) lands on the print canvas. The SVG transform does the same. */
export function canvasPoint(t: ImageTransform, width: number, height: number, u: number, v: number): { x: number; y: number } {
  const rad = (t.rotation * Math.PI) / 180;
  const dx = (u - width / 2) * t.scale;
  const dy = (v - height / 2) * t.scale;
  return {
    x: CANVAS_W / 2 + t.x + dx * Math.cos(rad) - dy * Math.sin(rad),
    y: CANVAS_H / 2 + t.y + dx * Math.sin(rad) + dy * Math.cos(rad),
  };
}

/**
 * The preview: a view of image size × unitPx, centered in the print box, with these transforms
 * (applied in order, about its centre, like the SVG's translate, rotate, scale).
 */
export function previewTransform(t: ImageTransform, unitPx: number) {
  'worklet';
  return [{ translateX: t.x * unitPx }, { translateY: t.y * unitPx }, { rotate: t.rotation + 'deg' }, { scale: t.scale }];
}

/** A pan in preview pixels as print units. */
export function previewToCanvas(deltaPx: number, unitPx: number): number {
  'worklet';
  return deltaPx / unitPx;
}
