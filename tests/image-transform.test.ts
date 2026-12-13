import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  canvasPoint,
  clampTransform,
  defaultTransform,
  effectiveDpi,
  isDefaultTransform,
  maxScale,
  previewToCanvas,
  previewTransform,
  printQuality,
  printSizeCm,
  rotateQuarter,
  rotatedBox,
} from '../frontend/src/lib/imageTransform.ts';
import { transformedImageSvg, wrappedSvgBytes, toBase64, MAX_ARTWORK_BYTES } from '../supabase/functions/_shared/artwork.ts';

const close = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, a + ' vs ' + b);

/** Applies an SVG "translate(a b) rotate(r) scale(s)" to a point, like a renderer would. */
function applySvg(transform: string, px: number, py: number) {
  const m = /translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\) scale\(([-\d.]+)\)/.exec(transform)!;
  const [tx, ty, r, s] = m.slice(1).map(Number);
  const rad = (r * Math.PI) / 180;
  const x = px * s;
  const y = py * s;
  return { x: tx + x * Math.cos(rad) - y * Math.sin(rad), y: ty + x * Math.sin(rad) + y * Math.cos(rad) };
}

/** Applies the preview's RN transform list (translate, rotate, scale about the view centre). */
function applyPreview(list: ReturnType<typeof previewTransform>, cx: number, cy: number, px: number, py: number) {
  const tx = (list[0] as { translateX: number }).translateX;
  const ty = (list[1] as { translateY: number }).translateY;
  const r = parseFloat((list[2] as { rotate: string }).rotate);
  const s = (list[3] as { scale: number }).scale;
  const rad = (r * Math.PI) / 180;
  const x = (px - cx) * s;
  const y = (py - cy) * s;
  return { x: cx + tx + x * Math.cos(rad) - y * Math.sin(rad), y: cy + ty + x * Math.sin(rad) + y * Math.cos(rad) };
}

describe('photo placement defaults', () => {
  it('starts at the imagePlacement size, centered and upright', () => {
    const small = defaultTransform(750, 1335);
    assert.deepEqual(small, { scale: 2, rotation: 0, x: 0, y: 0 });
    close(effectiveDpi(small), 150);
    assert.deepEqual(printSizeCm(small, 750, 1335), { w: 12.7, h: 22.6 });
    const big = defaultTransform(1800, 2400);
    close(big.scale, 2);
    assert.ok(isDefaultTransform(big, 1800, 2400));
    assert.ok(isDefaultTransform({ ...small, rotation: 360 }, 750, 1335));
    assert.ok(!isDefaultTransform({ ...small, rotation: 90 }, 750, 1335));
    assert.ok(!isDefaultTransform({ ...small, x: 10 }, 750, 1335));
    assert.ok(!isDefaultTransform({ ...small, scale: 2.5 }, 750, 1335));
  });
});

describe('clamping keeps the whole photo inside the 12 x 16 in area', () => {
  it('limits the scale to what fits for the rotation', () => {
    close(maxScale(750, 1335, 0), Math.min(3600 / 750, 4800 / 1335));
    close(maxScale(750, 1335, 90), Math.min(3600 / 1335, 4800 / 750));
    const huge = clampTransform({ scale: 50, rotation: 0, x: 0, y: 0 }, 750, 1335);
    close(huge.scale, 4800 / 1335);
    const tiny = clampTransform({ scale: 0.001, rotation: 0, x: 0, y: 0 }, 750, 1335);
    close(tiny.scale, maxScale(750, 1335, 0) * 0.15);
  });

  it('limits the offset so no corner leaves the canvas, at any angle', () => {
    for (const rotation of [0, 17, 45, 90, 133, 180, 271, -30]) {
      for (const scale of [0.5, 1.5, 2, 3, 9]) {
        const t = clampTransform({ scale, rotation, x: 99999, y: -99999 }, 750, 1335);
        for (const [u, v] of [[0, 0], [750, 0], [0, 1335], [750, 1335]]) {
          const p = canvasPoint(t, 750, 1335, u, v);
          assert.ok(p.x >= -1e-6 && p.x <= 3600 + 1e-6 && p.y >= -1e-6 && p.y <= 4800 + 1e-6, rotation + '/' + scale + ' ' + JSON.stringify(p));
        }
        const box = rotatedBox(750, 1335, t.scale, rotation);
        close(Math.abs(t.x), Math.max(0, (3600 - box.w) / 2));
      }
    }
  });

  it('leaves a placement that already fits untouched', () => {
    const t = { scale: 2, rotation: 10, x: 120, y: -300 };
    assert.deepEqual(clampTransform(t, 750, 1335), t);
  });

  it('a quarter turn snaps to 90 and shrinks a photo that would no longer fit', () => {
    const full = { scale: 4800 / 1335, rotation: 0, x: 0, y: 0 };
    const turned = rotateQuarter(full, 750, 1335);
    assert.equal(turned.rotation, 90);
    close(turned.scale, maxScale(750, 1335, 90));
    assert.equal(rotateQuarter({ ...full, scale: 1, rotation: 37 }, 750, 1335).rotation, 90);
  });
});

describe('print quality note', () => {
  it('sharp from 150 DPI, OK from 100, soft below, never an error', () => {
    assert.equal(printQuality(300), 'sharp');
    assert.equal(printQuality(150), 'sharp');
    assert.equal(printQuality(149.7), 'sharp');
    assert.equal(printQuality(149), 'ok');
    assert.equal(printQuality(100), 'ok');
    assert.equal(printQuality(99), 'soft');
    assert.equal(printQuality(20), 'soft');
    // 750x1335 blown up to the full 16 in height: about 83 DPI, soft but allowed.
    const max = clampTransform({ scale: 99, rotation: 0, x: 0, y: 0 }, 750, 1335);
    assert.equal(printQuality(effectiveDpi(max)), 'soft');
    assert.deepEqual(printSizeCm(max, 750, 1335), { w: 22.8, h: 40.6 });
  });
});

describe('preview to print mapping', () => {
  const W = 750;
  const H = 1335;
  const t = clampTransform({ scale: 2.6, rotation: 23, x: 310, y: -420 }, W, H);
  const svg = transformedImageSvg({ bytes: Uint8Array.from([1, 2, 3]), mime: 'image/jpeg', width: W, height: H, transform: t });
  const group = /<g transform="([^"]+)"/.exec(svg)![1];

  it('the SVG puts every image pixel where canvasPoint says', () => {
    for (const [u, v] of [[0, 0], [W, 0], [0, H], [W, H], [W / 2, H / 2], [123, 987]]) {
      const expected = canvasPoint(t, W, H, u, v);
      // The <image> is drawn from (-W/2, -H/2) inside the group.
      const got = applySvg(group, u - W / 2, v - H / 2);
      close(got.x, expected.x, 0.01);
      close(got.y, expected.y, 0.01);
    }
    assert.match(svg, /width="3600" height="4800" viewBox="0 0 3600 4800"/);
    assert.match(svg, /<image x="-375" y="-667.5" width="750" height="1335" preserveAspectRatio="none" xlink:href="data:image\/jpeg;base64,AQID"/);
  });

  it('the preview is the print scaled down: same points at preview pixels per print unit', () => {
    const boxW = 255; // any preview width
    const unitPx = boxW / 3600;
    const boxH = boxW / 0.75;
    // The preview view is image size x unitPx, centered in the box, then transformed about its centre.
    const left = (boxW - W * unitPx) / 2;
    const top = (boxH - H * unitPx) / 2;
    const list = previewTransform(t, unitPx);
    for (const [u, v] of [[0, 0], [W, H], [W, 0], [321, 45]]) {
      const p = applyPreview(list, boxW / 2, boxH / 2, left + u * unitPx, top + v * unitPx);
      const c = canvasPoint(t, W, H, u, v);
      close(p.x / unitPx, c.x, 0.01);
      close(p.y / unitPx, c.y, 0.01);
    }
    close(previewToCanvas(36, unitPx), 36 * 3600 / boxW);
  });
});

describe('wrapped file size', () => {
  it('predicts the base64 SVG size so huge files are caught before building', () => {
    const bytes = new Uint8Array(30_001).map((_, i) => i % 251);
    const svg = transformedImageSvg({ bytes, mime: 'image/png', width: 400, height: 400, transform: defaultTransform(400, 400) });
    const actual = new TextEncoder().encode(svg).byteLength;
    assert.ok(wrappedSvgBytes(bytes.length) >= actual, wrappedSvgBytes(bytes.length) + ' < ' + actual);
    assert.ok(wrappedSvgBytes(12 * 1024 * 1024) > MAX_ARTWORK_BYTES);
    assert.ok(wrappedSvgBytes(10 * 1024 * 1024) <= MAX_ARTWORK_BYTES);
  });

  it('chunked base64 matches Buffer across chunk boundaries', () => {
    for (const n of [0, 1, 2, 3, 49151, 49152, 49153, 100_000]) {
      const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 131 + 7) % 256);
      assert.equal(toBase64(bytes), Buffer.from(bytes).toString('base64'), 'len ' + n);
    }
  });
});
