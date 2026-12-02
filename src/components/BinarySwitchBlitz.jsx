import { useState, useEffect, useRef, useCallback } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Trophy,
  Flame,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Zap,
  Radio,
  Eye,
  EyeOff,
  Eraser,
} from "lucide-react";
import {
  BIT_WEIGHTS,
  SWITCH_KEYS,
  generateBlitzRound,
  getBlitzWave,
} from "../utils/blitz";

const STORAGE_KEY = "ip-concepting-blitz-v1";
const MAX_LIVES = 3;
const ZERO_BITS = [0, 0, 0, 0, 0, 0, 0, 0];

function loadBestStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { highScore: 0, bestCombo: 0 };
    const parsed = JSON.parse(raw);
    return {
      highScore: Number(parsed.highScore) || 0,
      bestCombo: Number(parsed.bestCombo) || 0,
    };
  } catch {
    return { highScore: 0, bestCombo: 0 };
  }
}

export default function BinarySwitchBlitz({ onNotify }) {
  const [phase, setPhase] = useState("idle"); // 'idle' | 'playing' | 'paused' | 'gameover'
  const [blindMode, setBlindMode] = useState(false);

  const [score, setScore] = useState(0);
  const [cleared, setCleared] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [bestStats, setBestStats] = useState(loadBestStats);
  const [isNewRecord, setIsNewRecord] = useState(false);

  const [round, setRound] = useState(() => generateBlitzRound(1, null));
  const [bits, setBits] = useState(ZERO_BITS);
  const [progress, setProgress] = useState(0); // 0..1
  const [feedback, setFeedback] = useState(null); // { ok, message, expectedBits }
  const [missedLog, setMissedLog] = useState([]);

  const rafRef = useRef(null);
  const roundStartRef = useRef(0);
  const elapsedBeforePauseRef = useRef(0);
  const progressRef = useRef(0);
  const feedbackTimerRef = useRef(null);
  const timeoutHandlerRef = useRef(null);

  const level = Math.floor(cleared / 5) + 1;
  const wave = getBlitzWave(level);
  const multiplier = 1 + Math.min(3, Math.floor(combo / 3));
  const currentSum = bits.reduce(
    (acc, b, idx) => acc + (b ? BIT_WEIGHTS[idx] : 0),
    0,
  );
  const delta = round.target - currentSum;

  const persistBest = useCallback((nextScore, nextCombo) => {
    setBestStats((prev) => {
      const updated = {
        highScore: Math.max(prev.highScore, nextScore),
        bestCombo: Math.max(prev.bestCombo, nextCombo),
      };
      if (nextScore > prev.highScore) {
        setIsNewRecord(true);
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Abaikan jika storage diblokir browser
      }
      return updated;
    });
  }, []);

  const clearTimers = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const spawnNextRound = useCallback((nextLevel, prevTarget) => {
    setRound(generateBlitzRound(nextLevel, prevTarget));
    setBits(ZERO_BITS);
    setProgress(0);
    progressRef.current = 0;
    setFeedback(null);
    elapsedBeforePauseRef.current = 0;
    roundStartRef.current = performance.now();
  }, []);

  const startNewGame = useCallback(() => {
    clearTimers();
    setScore(0);
    setCleared(0);
    setCombo(0);
    setMaxCombo(0);
    setLives(MAX_LIVES);
    setIsNewRecord(false);
    setMissedLog([]);
    setFeedback(null);
    setBits(ZERO_BITS);
    setRound(generateBlitzRound(1, null));
    setProgress(0);
    progressRef.current = 0;
    elapsedBeforePauseRef.current = 0;
    roundStartRef.current = performance.now();
    setPhase("playing");
  }, []);

  const handleTimeout = useCallback(() => {
    if (phase !== "playing" || feedback) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const nextLives = lives - 1;
    setLives(nextLives);
    setCombo(0);

    setMissedLog((prev) => [
      {
        target: round.target,
        userSum: currentSum,
        userBinary: bits.join(""),
        expectedBinary: round.binary,
        expectedFormula: round.formula,
      },
      ...prev.slice(0, 7),
    ]);

    setFeedback({
      ok: false,
      expectedBits: round.bits,
      message: `TIMEOUT! ${round.target} = ${round.binary} (${round.formula})`,
    });

    feedbackTimerRef.current = setTimeout(() => {
      if (nextLives <= 0) {
        setPhase("gameover");
        setFeedback(null);
        onNotify?.(`BLITZ SELESAI · SKOR AKHIR: ${score.toLocaleString()}`);
      } else {
        spawnNextRound(level, round.target);
      }
    }, 1700);
  }, [
    phase,
    feedback,
    lives,
    round,
    currentSum,
    bits,
    score,
    level,
    spawnNextRound,
    onNotify,
  ]);

  timeoutHandlerRef.current = handleTimeout;

  // 60fps timer loop
  useEffect(() => {
    if (phase !== "playing" || feedback) return;

    roundStartRef.current = performance.now() - elapsedBeforePauseRef.current;

    const tick = (now) => {
      const elapsed = now - roundStartRef.current;
      const ratio = Math.min(1, elapsed / round.durationMs);
      progressRef.current = ratio;
      setProgress(ratio);

      if (ratio >= 1) {
        timeoutHandlerRef.current?.();
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [phase, feedback, round]);

  const toggleBit = useCallback(
    (idx) => {
      if (phase !== "playing" || feedback) return;

      const nextBits = [...bits];
      nextBits[idx] = nextBits[idx] === 1 ? 0 : 1;
      setBits(nextBits);

      const nextSum = nextBits.reduce(
        (acc, b, i) => acc + (b ? BIT_WEIGHTS[i] : 0),
        0,
      );

      // Auto-lock seketika begitu total bit cocok dengan target
      if (nextSum === round.target) {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);

        const remainingRatio = Math.max(0, 1 - progressRef.current);
        const speedBonus = Math.round(remainingRatio * 100);
        const modeBonus = blindMode ? 1.5 : 1;
        const gained = Math.round((100 + speedBonus) * multiplier * modeBonus);

        const nextScore = score + gained;
        const nextCleared = cleared + 1;
        const nextCombo = combo + 1;
        const nextMaxCombo = Math.max(maxCombo, nextCombo);
        const nextLevel = Math.floor(nextCleared / 5) + 1;

        setScore(nextScore);
        setCleared(nextCleared);
        setCombo(nextCombo);
        setMaxCombo(nextMaxCombo);
        persistBest(nextScore, nextMaxCombo);

        setFeedback({
          ok: true,
          expectedBits: round.bits,
          message: `LOCKED (+${gained}) · ${round.formula} = ${round.target}`,
        });

        feedbackTimerRef.current = setTimeout(() => {
          spawnNextRound(nextLevel, round.target);
        }, 460);
      }
    },
    [
      phase,
      feedback,
      bits,
      round,
      blindMode,
      multiplier,
      score,
      cleared,
      combo,
      maxCombo,
      persistBest,
      spawnNextRound,
    ],
  );

  const handleClearBits = useCallback(() => {
    if (phase !== "playing" || feedback) return;
    setBits(ZERO_BITS);
  }, [phase, feedback]);

  const handleTogglePause = () => {
    if (phase === "playing") {
      elapsedBeforePauseRef.current = progressRef.current * round.durationMs;
      setPhase("paused");
    } else if (phase === "paused") {
      setPhase("playing");
    }
  };

  // Keyboard controls: A S D F J K L ; untuk 8 sakelar bit, Backspace/R clear, Enter/Space start
  useEffect(() => {
    const handleKey = (e) => {
      const tag = e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.target.isContentEditable)
        return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key.toLowerCase();

      if (phase === "playing" && !feedback) {
        const keyMap = ["a", "s", "d", "f", "j", "k", "l", ";"];
        const bitIndex = keyMap.indexOf(k);
        if (bitIndex !== -1) {
          e.preventDefault();
          toggleBit(bitIndex);
          return;
        }
        if (k === "backspace" || k === "r") {
          e.preventDefault();
          handleClearBits();
        }
      } else if (
        (phase === "idle" || phase === "gameover") &&
        (k === "enter" || k === " ")
      ) {
        e.preventDefault();
        startNewGame();
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [phase, feedback, toggleBit, handleClearBits, startNewGame]);

  const remainingSeconds = Math.max(
    0,
    ((1 - progress) * round.durationMs) / 1000,
  ).toFixed(1);
  const remainingPercent = Math.max(0, (1 - progress) * 100);

  return (
    <div className="space-y-5">
      {/* SECTION 01: TELEMETRY SCOREBOARD (1PX HAIRLINE GRID) */}
      <section className="rounded-md border border-[#2B2B31] bg-[#2B2B31] overflow-hidden grid grid-cols-2 lg:grid-cols-5 gap-px">
        <div className="bg-[#18181B] p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73]">
            SCORE
          </p>
          <p className="font-mono text-2xl font-bold text-[#ECE8E1] mt-1">
            {score.toLocaleString()}
          </p>
        </div>

        <div className="bg-[#18181B] p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73]">
            LEVEL // WAVE
          </p>
          <p className="font-mono text-2xl font-bold text-[#F95700] mt-1">
            LV.{String(level).padStart(2, "0")}
          </p>
          <p className="font-mono text-[9px] text-[#8E8E96] truncate mt-0.5">
            {wave.label}
          </p>
        </div>

        <div className="bg-[#18181B] p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73] flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[#F95700]" />
            <span>COMBO</span>
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <p className="font-mono text-2xl font-bold text-[#FCD34D]">
              {combo}
            </p>
            <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-xs bg-[#231D11] border border-[#6B4E16] text-[#FCD34D]">
              x{multiplier}
            </span>
          </div>
        </div>

        <div className="bg-[#18181B] p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73] flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-[#EF4444]" />
            <span>BUFFER INTEGRITY</span>
          </p>
          <div className="flex items-center gap-1.5 mt-2.5">
            {Array.from({ length: MAX_LIVES }, (_, idx) => (
              <div
                key={idx}
                className={`h-3.5 flex-1 rounded-xs border transition ${
                  idx < lives
                    ? "bg-[#22C55E] border-[#4ADE80]"
                    : "bg-[#0B0B0D] border-[#27272C]"
                }`}
              />
            ))}
          </div>
          <p className="font-mono text-[10px] text-[#6C6C73] mt-1.5">
            {lives} / {MAX_LIVES} SLOTS OK
          </p>
        </div>

        <div className="col-span-2 lg:col-span-1 bg-[#141417] p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73] flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-[#F95700]" />
            <span>HIGH SCORE</span>
          </p>
          <p className="font-mono text-2xl font-bold text-[#ECE8E1] mt-1">
            {bestStats.highScore.toLocaleString()}
          </p>
          <p className="font-mono text-[10px] text-[#6C6C73] mt-0.5">
            BEST COMBO: {bestStats.bestCombo}
          </p>
        </div>
      </section>

      {/* SECTION 02: 8-BIT HARDWARE SWITCH CONSOLE */}
      <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
        {/* Console Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F95700] text-[#111113]">
              SWITCH BLITZ
            </span>
            <Radio
              className={`w-3.5 h-3.5 ${
                phase === "playing"
                  ? "text-[#22C55E] animate-pulse"
                  : "text-[#6C6C73]"
              }`}
            />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
              8-BIT REFLEX CONSOLE // AUTO-LOCK
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(phase === "playing" || phase === "paused") && (
              <>
                <button
                  onClick={handleClearBits}
                  disabled={
                    phase !== "playing" || Boolean(feedback) || currentSum === 0
                  }
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#D4D0C8] hover:text-[#ECE8E1] bg-[#111113] border border-[#2B2B31] hover:border-[#F95700] px-2.5 py-1 rounded-sm disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
                  title="Reset semua sakelar ke 0 (Backspace / R)"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>CLR [R]</span>
                </button>

                <button
                  onClick={handleTogglePause}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase px-3 py-1 rounded-sm bg-[#111113] border border-[#2B2B31] hover:border-[#F95700] text-[#ECE8E1] transition cursor-pointer"
                >
                  {phase === "paused" ? (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current text-[#F95700]" />
                      <span>RESUME</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      <span>PAUSE</span>
                    </>
                  )}
                </button>

                <button
                  onClick={startNewGame}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#8E8E96] hover:text-[#ECE8E1] bg-[#111113] border border-[#2B2B31] hover:border-[#F95700] px-2.5 py-1 rounded-sm transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>RESTART</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* IDLE BRIEFING */}
        {phase === "idle" && (
          <div className="p-6 sm:p-10 bg-[#0B0B0D] text-center space-y-6">
            <div className="max-w-xl mx-auto space-y-3">
              <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-sm bg-[#18181B] border border-[#2B2B31] text-[#F95700]">
                <Zap className="w-3.5 h-3.5" />
                <span>8-BIT OCTET REFLEX GAME</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#ECE8E1]">
                Binary Switch Blitz
              </h2>
              <p className="text-xs sm:text-sm text-[#9B9BA3] leading-relaxed">
                Tekan sakelar bit fisik (
                <strong className="font-mono text-[#ECE8E1]">
                  128 · 64 · 32 · 16 · 8 · 4 · 2 · 1
                </strong>
                ) untuk membentuk angka desimal target secepat mungkin sebelum
                waktu habis. Begitu totalnya pas, sistem langsung{" "}
                <strong className="text-[#F95700]">auto-lock</strong> ke soal
                berikutnya.
              </p>
            </div>

            <div className="max-w-lg mx-auto grid grid-cols-3 gap-px bg-[#2B2B31] border border-[#2B2B31] rounded-sm overflow-hidden font-mono text-[11px]">
              <div className="bg-[#141417] p-3">
                <p className="text-[#F95700] font-bold">LV 1–2</p>
                <p className="text-[#8E8E96] mt-0.5">Mask &amp; Powers</p>
              </div>
              <div className="bg-[#141417] p-3">
                <p className="text-[#F95700] font-bold">LV 3–4</p>
                <p className="text-[#8E8E96] mt-0.5">2–3 Bit Combos</p>
              </div>
              <div className="bg-[#141417] p-3">
                <p className="text-[#F95700] font-bold">LV 5+</p>
                <p className="text-[#8E8E96] mt-0.5">Full 1–254 Blitz</p>
              </div>
            </div>

            {/* Blind Mode Toggle */}
            <div className="flex justify-center">
              <button
                onClick={() => setBlindMode((prev) => !prev)}
                className={`inline-flex items-center gap-2 font-mono text-xs px-4 py-2 rounded-sm border transition cursor-pointer ${
                  blindMode
                    ? "bg-[#231D11] border-[#F95700] text-[#FCD34D]"
                    : "bg-[#141417] border-[#2B2B31] text-[#8E8E96] hover:text-[#ECE8E1]"
                }`}
              >
                {blindMode ? (
                  <EyeOff className="w-3.5 h-3.5 text-[#F95700]" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                <span>
                  BLIND SUM MODE:{" "}
                  <strong>{blindMode ? "ON (SKOR x1.5)" : "OFF"}</strong>
                </span>
              </button>
            </div>

            <div className="flex flex-col items-center gap-3">
              <button
                onClick={startNewGame}
                className="inline-flex items-center gap-2.5 font-mono text-xs font-bold uppercase tracking-wider px-6 py-3.5 rounded-sm bg-[#F95700] hover:bg-[#FF6B1A] text-[#111113] border border-[#FF8C4D] border-b-2 border-b-[#9A3400] active:translate-y-px transition cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>MULAI BLITZ [ENTER]</span>
              </button>
              <p className="font-mono text-[10px] text-[#6C6C73]">
                KEYBOARD: [A S D F] = 128..16 · [J K L ;] = 8..1 · [R /
                BACKSPACE] = CLEAR
              </p>
            </div>
          </div>
        )}

        {/* ACTIVE GAMEPLAY */}
        {(phase === "playing" || phase === "paused") && (
          <div className="p-4 sm:p-5 space-y-5">
            {/* Recessed Target Readout & Countdown Bar */}
            <div
              className={`relative rounded-sm border p-5 bg-[#0B0B0D] overflow-hidden transition ${
                feedback
                  ? feedback.ok
                    ? "border-[#22C55E]"
                    : "border-[#EF4444]"
                  : progress > 0.78
                    ? "border-[#EF4444]/80"
                    : "border-[#2B2B31]"
              }`}
            >
              <div className="pointer-events-none absolute inset-0 bg-hw-grid opacity-70" />

              <div className="relative z-10 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                  {/* Target Info */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-mono text-[10px]">
                      <span className="px-1.5 py-0.5 rounded-xs bg-[#18181B] border border-[#2B2B31] text-[#8E8E96]">
                        TARGET #{cleared + 1}
                      </span>
                      {blindMode && (
                        <span className="px-1.5 py-0.5 rounded-xs bg-[#231D11] border border-[#6B4E16] text-[#FCD34D] font-bold">
                          BLIND x1.5
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-[#6C6C73] uppercase">
                      BENTUK NILAI DESIMAL INI:
                    </p>
                  </div>

                  {/* Huge Target Decimal */}
                  <div className="text-center">
                    <p className="font-mono text-5xl sm:text-6xl font-bold text-[#ECE8E1] tracking-tight leading-none">
                      {round.target}
                    </p>
                  </div>

                  {/* Live Sum / Timer */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 font-mono">
                    <div className="text-left sm:text-right">
                      <p className="text-[10px] uppercase text-[#6C6C73]">
                        SISA WAKTU
                      </p>
                      <p
                        className={`text-2xl font-bold ${
                          progress > 0.75 ? "text-[#EF4444]" : "text-[#F95700]"
                        }`}
                      >
                        {remainingSeconds}s
                      </p>
                    </div>

                    {!blindMode ? (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-[#8E8E96]">
                          SUM:{" "}
                          <strong className="text-[#ECE8E1]">
                            {currentSum}
                          </strong>
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-xs text-[10px] font-bold ${
                            delta === 0
                              ? "bg-[#13261A] text-[#4ADE80]"
                              : delta > 0
                                ? "bg-[#18181B] text-[#FCD34D] border border-[#2B2B31]"
                                : "bg-[#291314] text-[#FCA5A5] border border-[#EF4444]/40"
                          }`}
                        >
                          {delta === 0
                            ? "PAS!"
                            : delta > 0
                              ? `+${delta}`
                              : `${delta}`}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[10px] text-[#6C6C73] uppercase">
                        SUM TERSEMBUNYI
                      </span>
                    )}
                  </div>
                </div>

                {/* Shrinking Countdown Bar */}
                <div className="space-y-1.5">
                  <div className="h-3 w-full rounded-xs bg-[#141417] border border-[#27272C] overflow-hidden">
                    <div
                      style={{ width: `${remainingPercent}%` }}
                      className={`h-full transition-none ${
                        feedback
                          ? feedback.ok
                            ? "bg-[#22C55E]"
                            : "bg-[#EF4444]"
                          : progress > 0.75
                            ? "bg-[#EF4444]"
                            : "bg-[#F95700]"
                      }`}
                    />
                  </div>
                  <div className="flex items-center justify-between font-mono text-[10px] text-[#6C6C73]">
                    <span>BIT STREAM: {bits.join("")}</span>
                    <span>AUTO-LOCK SAAT TOTAL COCOK</span>
                  </div>
                </div>
              </div>

              {/* Pause Overlay */}
              {phase === "paused" && (
                <div className="absolute inset-0 z-20 bg-[#0B0B0D]/90 backdrop-blur-xs flex flex-col items-center justify-center gap-3">
                  <p className="font-mono text-sm font-bold uppercase tracking-widest text-[#ECE8E1]">
                    BLITZ DIJEDA
                  </p>
                  <button
                    onClick={handleTogglePause}
                    className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase px-4 py-2 rounded-sm bg-[#F95700] text-[#111113] cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>LANJUTKAN</span>
                  </button>
                </div>
              )}
            </div>

            {/* Live Feedback Strip */}
            <div
              className={`rounded-sm border px-4 py-2.5 font-mono text-xs flex items-center gap-2.5 min-h-[42px] transition ${
                !feedback
                  ? "bg-[#141417] border-[#27272C] text-[#8E8E96]"
                  : feedback.ok
                    ? "bg-[#13261A] border-[#22C55E]/60 text-[#86EFAC]"
                    : "bg-[#291314] border-[#EF4444]/60 text-[#FCA5A5]"
              }`}
            >
              {!feedback ? (
                <>
                  <span className="w-2 h-2 bg-[#F95700] shrink-0" />
                  <span>
                    Klik sakelar atau tekan{" "}
                    <strong className="text-[#ECE8E1]">
                      A S D F · J K L ;
                    </strong>{" "}
                    untuk menyalakan bit. Tekan{" "}
                    <strong className="text-[#ECE8E1]">R</strong> untuk reset ke
                    0.
                  </span>
                </>
              ) : feedback.ok ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                  <span className="font-semibold">{feedback.message}</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
                  <span className="font-semibold">{feedback.message}</span>
                </>
              )}
            </div>

            {/* 8 TACTILE HARDWARE BIT SWITCHES */}
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {BIT_WEIGHTS.map((weight, idx) => {
                const isOn = bits[idx] === 1;
                const isExpectedOn =
                  feedback && feedback.expectedBits?.[idx] === 1;

                let switchStyle = isOn
                  ? "bg-[#F95700] text-[#111113] border-[#FF8C4D] border-b-[#9A3400]"
                  : "bg-[#111113] text-[#D4D0C8] border-[#2B2B31] border-b-[#070709] hover:border-[#52525B]";

                if (feedback) {
                  if (feedback.ok && isOn) {
                    switchStyle =
                      "bg-[#22C55E] text-[#0A180F] border-[#86EFAC] border-b-[#15803D]";
                  } else if (!feedback.ok && isExpectedOn) {
                    switchStyle =
                      "bg-[#13261A] text-[#86EFAC] border-[#22C55E] border-b-[#14532D]";
                  } else if (!feedback.ok && isOn && !isExpectedOn) {
                    switchStyle =
                      "bg-[#291314] text-[#FCA5A5] border-[#EF4444] border-b-[#7F1D1D]";
                  } else {
                    switchStyle =
                      "bg-[#0B0B0D] text-[#45454C] border-[#232328] border-b-[#070709] opacity-55";
                  }
                }

                return (
                  <button
                    key={weight}
                    disabled={phase !== "playing" || Boolean(feedback)}
                    onClick={() => toggleBit(idx)}
                    className={`rounded-sm border border-b-[3px] px-2 py-3 sm:py-4 font-mono flex flex-col items-center justify-between gap-2.5 transition cursor-pointer disabled:cursor-default active:translate-y-px select-none ${switchStyle}`}
                  >
                    {/* Top row: Key hint + LED */}
                    <div className="w-full flex items-center justify-between px-1">
                      <kbd
                        className={`text-[9px] font-bold px-1 py-0.5 rounded-xs ${
                          isOn && !feedback
                            ? "bg-[#111113]/20 text-[#111113]"
                            : "bg-[#0B0B0D] border border-[#27272C] text-[#6C6C73]"
                        }`}
                      >
                        {SWITCH_KEYS[idx]}
                      </kbd>
                      <span
                        className={`w-2 h-2 rounded-none ${
                          isOn ? "bg-[#ECE8E1]" : "bg-[#27272C]"
                        }`}
                      />
                    </div>

                    {/* Bit Weight */}
                    <span className="text-base sm:text-lg font-bold tracking-tight">
                      {weight}
                    </span>

                    {/* Bit State (1 / 0) */}
                    <span
                      className={`w-full text-center py-0.5 rounded-xs text-xs font-bold ${
                        isOn && !feedback
                          ? "bg-[#111113]/20 text-[#111113]"
                          : "bg-[#0B0B0D]/70 text-[#6C6C73]"
                      }`}
                    >
                      {isOn ? "1" : "0"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* GAME OVER SUMMARY & DIAGNOSTIC LOG */}
        {phase === "gameover" && (
          <div className="p-6 sm:p-8 bg-[#0B0B0D] space-y-6">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-sm bg-[#291314] border border-[#EF4444]/50 text-[#FCA5A5]">
                  BUFFER DEPLETED // BLITZ ENDED
                </span>
                {isNewRecord && (
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-sm bg-[#F95700] text-[#111113]">
                    NEW HIGH SCORE!
                  </span>
                )}
              </div>

              <p className="font-mono text-4xl sm:text-5xl font-bold text-[#F95700] pt-1">
                {score.toLocaleString()}
              </p>
              <p className="font-mono text-xs text-[#8E8E96]">
                {cleared} OKTET TERKUNCI · LEVEL TERCAPAI: LV.{level} · MAX
                COMBO: {maxCombo}
                {blindMode ? " · BLIND MODE" : ""}
              </p>
            </div>

            {missedLog.length > 0 && (
              <div className="rounded-sm bg-[#141417] border border-[#2B2B31] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#27272C] bg-[#18181B] font-mono text-[10px] font-bold uppercase tracking-wider text-[#FCD34D]">
                  DIAGNOSTIC LOG // TARGET YANG TERLEWAT ({missedLog.length})
                </div>
                <div className="divide-y divide-[#232328] font-mono text-xs">
                  {missedLog.map((item, idx) => (
                    <div key={idx} className="p-3.5 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#ECE8E1]">
                          TARGET: {item.target}
                        </span>
                        <span className="text-[#4ADE80] font-bold tracking-wider">
                          {item.expectedBinary}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#8E8E96]">
                        Kombinasi benar:{" "}
                        <strong className="text-[#D4D0C8]">
                          {item.expectedFormula}
                        </strong>{" "}
                        = {item.target}
                      </p>
                      <p className="text-[11px] text-[#FCA5A5]">
                        Posisi sakelar terakhir kamu: {item.userBinary} (total{" "}
                        {item.userSum})
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => setBlindMode((prev) => !prev)}
                className={`inline-flex items-center gap-2 font-mono text-xs px-4 py-3 rounded-sm border transition cursor-pointer ${
                  blindMode
                    ? "bg-[#231D11] border-[#F95700] text-[#FCD34D]"
                    : "bg-[#141417] border-[#2B2B31] text-[#8E8E96] hover:text-[#ECE8E1]"
                }`}
              >
                {blindMode ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                <span>BLIND: {blindMode ? "ON" : "OFF"}</span>
              </button>

              <button
                onClick={startNewGame}
                className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-sm bg-[#F95700] hover:bg-[#FF6B1A] text-[#111113] border border-[#FF8C4D] border-b-2 border-b-[#9A3400] active:translate-y-px transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>MAIN LAGI [ENTER]</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
