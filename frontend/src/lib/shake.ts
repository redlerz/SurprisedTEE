/** Shake detection from accelerometer samples (m/s², gravity included). Pure, so it is unit-tested. */
export type ShakeOptions = {
  /** Total acceleration, in g, that counts as one jolt. Resting is about 1 g. */
  thresholdG?: number;
  /** Jolts needed inside the window. */
  hits?: number;
  windowMs?: number;
  /** Two jolts closer than this are the same jolt. */
  minGapMs?: number;
  /** Quiet time after a detected shake. */
  cooldownMs?: number;
};

export const STANDARD_GRAVITY = 9.81;

export type ShakeDetector = { push: (x: number, y: number, z: number, now: number) => boolean; reset: () => void };

export function createShakeDetector(options: ShakeOptions = {}): ShakeDetector {
  const thresholdG = options.thresholdG ?? 2.2;
  const hits = options.hits ?? 3;
  const windowMs = options.windowMs ?? 900;
  const minGapMs = options.minGapMs ?? 100;
  const cooldownMs = options.cooldownMs ?? 2000;
  let jolts: number[] = [];
  let lastShake = -Infinity;
  return {
    push(x, y, z, now) {
      if (now - lastShake < cooldownMs) return false;
      const g = Math.sqrt(x * x + y * y + z * z) / STANDARD_GRAVITY;
      if (!Number.isFinite(g) || g < thresholdG) return false;
      jolts = jolts.filter((time) => now - time <= windowMs);
      const previous = jolts[jolts.length - 1];
      if (previous !== undefined && now - previous < minGapMs) return false;
      jolts.push(now);
      if (jolts.length >= hits) {
        jolts = [];
        lastShake = now;
        return true;
      }
      return false;
    },
    reset() {
      jolts = [];
      lastShake = -Infinity;
    },
  };
}
