import { BIT_WEIGHTS, calculateDecimalToBinary } from "./binary";

export { BIT_WEIGHTS };

export const SWITCH_KEYS = ["A", "S", "D", "F", "J", "K", "L", ";"];

const WAVE_1_POOL = [
  16, 32, 48, 64, 96, 128, 160, 192, 224, 240, 248, 252, 254, 255,
];

function countActiveBits(num) {
  let n = num;
  let count = 0;
  while (n > 0) {
    count += n & 1;
    n >>= 1;
  }
  return count;
}

const WAVE_2_POOL = Array.from({ length: 254 }, (_, i) => i + 1).filter((n) => {
  const c = countActiveBits(n);
  return c === 2 || c === 3;
});

const WAVE_3_POOL = Array.from({ length: 254 }, (_, i) => i + 1).filter(
  (n) => countActiveBits(n) >= 3,
);

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getBlitzDurationMs(level) {
  if (level <= 1) return 11500;
  if (level === 2) return 10000;
  if (level === 3) return 9000;
  if (level === 4) return 8000;
  return Math.max(5200, 7500 - (level - 5) * 350);
}

export function getBlitzWave(level) {
  if (level <= 2) return { code: "WAVE-1", label: "MASK & POWERS" };
  if (level <= 4) return { code: "WAVE-2", label: "2–3 BIT COMBOS" };
  return { code: "WAVE-3", label: "FULL OCTET BLITZ" };
}

export function generateBlitzRound(level = 1, prevTarget = null) {
  const pool =
    level <= 2 ? WAVE_1_POOL : level <= 4 ? WAVE_2_POOL : WAVE_3_POOL;

  let target = pickRandom(pool);
  let guard = 0;
  while (target === prevTarget && guard < 10) {
    target = pickRandom(pool);
    guard += 1;
  }

  const calc = calculateDecimalToBinary(target);

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    target,
    binary: calc.binary,
    bits: calc.bits,
    activeValues: calc.activeValues,
    formula: calc.formula,
    durationMs: getBlitzDurationMs(level),
  };
}
