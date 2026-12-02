import { useState, useEffect, useRef, useCallback } from "react";
import {
  Gamepad2,
  Play,
  Pause,
  RotateCcw,
  Trophy,
  Flame,
  ShieldAlert,
  Ban,
  CheckCircle2,
  XCircle,
  Zap,
  Binary,
  Radio,
} from "lucide-react";
import { generateGatekeeperRound, getLevelTier } from "../utils/gatekeeper";
import BinarySwitchBlitz from "./BinarySwitchBlitz";

const STORAGE_KEY = "ip-concepting-gatekeeper-v1";
const MAX_LIVES = 3;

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

export default function NetworkArcade({ onNotify }) {
  const [selectedGame, setSelectedGame] = useState("gatekeeper");

  // Gatekeeper state
  const [phase, setPhase] = useState("idle"); // 'idle' | 'playing' | 'paused' | 'gameover'
  const [score, setScore] = useState(0);
  const [cleared, setCleared] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [bestStats, setBestStats] = useState(loadBestStats);
  const [isNewRecord, setIsNewRecord] = useState(false);

  const [round, setRound] = useState(() => generateGatekeeperRound(1));
  const [progress, setProgress] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [missedLog, setMissedLog] = useState([]);

  const rafRef = useRef(null);
  const roundStartRef = useRef(0);
  const elapsedBeforePauseRef = useRef(0);
  const progressRef = useRef(0);
  const feedbackTimerRef = useRef(null);

  const level = Math.floor(cleared / 5) + 1;
  const tier = getLevelTier(level);
  const multiplier = 1 + Math.min(3, Math.floor(combo / 3));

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
        // Abaikan jika storage diblokir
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

  const handleSelectGame = (nextGame) => {
    if (nextGame === selectedGame) return;
    if (selectedGame === "gatekeeper" && phase === "playing") {
      elapsedBeforePauseRef.current = progressRef.current * round.durationMs;
      setPhase("paused");
    }
    setSelectedGame(nextGame);
  };

  const spawnNextRound = useCallback((nextLevel) => {
    setRound(generateGatekeeperRound(nextLevel));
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
    setRound(generateGatekeeperRound(1));
    setProgress(0);
    progressRef.current = 0;
    elapsedBeforePauseRef.current = 0;
    roundStartRef.current = performance.now();
    setPhase("playing");
  }, []);

  const triggerOutcome = useCallback(
    (chosenIdx, timedOut = false) => {
      if (phase !== "playing" || feedback) return;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);

      const isCorrect = !timedOut && chosenIdx === round.correctPortIndex;
      const correctPort = round.ports[round.correctPortIndex];

      if (isCorrect) {
        const remainingRatio = Math.max(0, 1 - progressRef.current);
        const speedBonus = Math.round(remainingRatio * 100);
        const gained = (100 + speedBonus) * multiplier;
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
          chosenIdx,
          correctIdx: round.correctPortIndex,
          bonus: gained,
          message: round.isLpmDecision
            ? `LPM TEPAT (+${gained}) · ${correctPort.portLabel} (${correctPort.notation})`
            : `ROUTED (+${gained}) · ${correctPort.portLabel} (${correctPort.notation})`,
        });

        feedbackTimerRef.current = setTimeout(() => {
          spawnNextRound(nextLevel);
        }, 480);
      } else {
        const nextLives = lives - 1;
        setLives(nextLives);
        setCombo(0);

        const chosenLabel = timedOut
          ? "BUFFER TIMEOUT"
          : `${round.ports[chosenIdx].portLabel} (${round.ports[chosenIdx].notation})`;

        setMissedLog((prev) => [
          {
            dstIp: round.dstIp,
            chosen: chosenLabel,
            expected: `${correctPort.portLabel} (${correctPort.notation})`,
            reason: round.reason,
          },
          ...prev.slice(0, 7),
        ]);

        setFeedback({
          ok: false,
          chosenIdx,
          correctIdx: round.correctPortIndex,
          bonus: 0,
          message: timedOut
            ? `BUFFER OVERFLOW! Seharusnya ${correctPort.portLabel} — ${round.reason}`
            : `SALAH PORT! Seharusnya ${correctPort.portLabel} — ${round.reason}`,
        });

        feedbackTimerRef.current = setTimeout(() => {
          if (nextLives <= 0) {
            setPhase("gameover");
            setFeedback(null);
            onNotify?.(`GAME OVER · SKOR AKHIR: ${score.toLocaleString()}`);
          } else {
            spawnNextRound(level);
          }
        }, 1650);
      }
    },
    [
      phase,
      feedback,
      round,
      multiplier,
      score,
      cleared,
      combo,
      maxCombo,
      lives,
      level,
      persistBest,
      spawnNextRound,
      onNotify,
    ],
  );

  // Main 60fps conveyor animation loop (aktif hanya saat tab gatekeeper terpilih)
  useEffect(() => {
    if (selectedGame !== "gatekeeper" || phase !== "playing" || feedback)
      return;

    roundStartRef.current = performance.now() - elapsedBeforePauseRef.current;

    const tick = (now) => {
      const elapsed = now - roundStartRef.current;
      const ratio = Math.min(1, elapsed / round.durationMs);
      progressRef.current = ratio;
      setProgress(ratio);

      if (ratio >= 1) {
        triggerOutcome(-1, true);
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [selectedGame, phase, feedback, round, triggerOutcome]);

  const handleTogglePause = () => {
    if (phase === "playing") {
      elapsedBeforePauseRef.current = progressRef.current * round.durationMs;
      setPhase("paused");
    } else if (phase === "paused") {
      setPhase("playing");
    }
  };

  // Keyboard controls Gatekeeper: A/S/D/F
  useEffect(() => {
    if (selectedGame !== "gatekeeper") return;

    const handleKey = (e) => {
      const tag = e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.target.isContentEditable)
        return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key.toLowerCase();

      if (phase === "playing" && !feedback) {
        if (k === "a") {
          e.preventDefault();
          triggerOutcome(0);
        } else if (k === "s") {
          e.preventDefault();
          triggerOutcome(1);
        } else if (k === "d") {
          e.preventDefault();
          triggerOutcome(2);
        } else if (k === "f") {
          e.preventDefault();
          triggerOutcome(3);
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
  }, [selectedGame, phase, feedback, triggerOutcome, startNewGame]);

  const remainingSeconds = Math.max(
    0,
    ((1 - progress) * round.durationMs) / 1000,
  ).toFixed(1);

  return (
    <div className="space-y-5">
      {/* ARCADE MODE SWITCHER */}
      <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-sm bg-[#141417] border border-[#2B2B31]">
        <button
          onClick={() => handleSelectGame("gatekeeper")}
          className={`px-3.5 py-2 rounded-sm font-mono text-xs transition cursor-pointer flex items-center gap-2 border ${
            selectedGame === "gatekeeper"
              ? "bg-[#F95700] text-[#111113] border-[#F95700] font-bold"
              : "bg-[#18181B] text-[#8E8E96] border-transparent hover:border-[#34343B] hover:text-[#ECE8E1]"
          }`}
        >
          <Gamepad2 className="w-3.5 h-3.5" />
          <span>01 · Packet Gatekeeper</span>
        </button>

        <button
          onClick={() => handleSelectGame("blitz")}
          className={`px-3.5 py-2 rounded-sm font-mono text-xs transition cursor-pointer flex items-center gap-2 border ${
            selectedGame === "blitz"
              ? "bg-[#F95700] text-[#111113] border-[#F95700] font-bold"
              : "bg-[#18181B] text-[#8E8E96] border-transparent hover:border-[#34343B] hover:text-[#ECE8E1]"
          }`}
        >
          <Binary className="w-3.5 h-3.5" />
          <span>02 · Binary Switch Blitz</span>
        </button>
      </div>

      {selectedGame === "blitz" ? (
        <BinarySwitchBlitz onNotify={onNotify} />
      ) : (
        <>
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
                LEVEL // MODE
              </p>
              <p className="font-mono text-2xl font-bold text-[#F95700] mt-1">
                LV.{String(level).padStart(2, "0")}
              </p>
              <p className="font-mono text-[9px] text-[#8E8E96] truncate mt-0.5">
                {tier.label}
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

          {/* SECTION 02: RADAR CONVEYOR ARENA */}
          <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
            <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F95700] text-[#111113]">
                  GATEKEEPER
                </span>
                <Radio
                  className={`w-3.5 h-3.5 ${
                    phase === "playing"
                      ? "text-[#22C55E] animate-pulse"
                      : "text-[#6C6C73]"
                  }`}
                />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
                  ROUTING CONVEYOR // PACKET SORTER
                </span>
              </div>

              <div className="flex items-center gap-2">
                {(phase === "playing" || phase === "paused") && (
                  <>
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
                      title="Mulai Ulang"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>RESTART</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {phase === "idle" && (
              <div className="p-6 sm:p-10 bg-[#0B0B0D] text-center space-y-6">
                <div className="max-w-xl mx-auto space-y-3">
                  <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-sm bg-[#18181B] border border-[#2B2B31] text-[#F95700]">
                    <Zap className="w-3.5 h-3.5" />
                    <span>REAL-TIME ROUTING REFLEX GAME</span>
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#ECE8E1]">
                    Packet Gatekeeper
                  </h2>
                  <p className="text-xs sm:text-sm text-[#9B9BA3] leading-relaxed">
                    Paket IP datang terus-menerus menuju batas buffer. Arahkan
                    setiap paket ke port{" "}
                    <strong className="font-mono text-[#ECE8E1]">
                      ETH-1 / ETH-2 / ETH-3
                    </strong>{" "}
                    yang sesuai blok subnetnya—atau buang ke{" "}
                    <strong className="font-mono text-[#F95700]">
                      NULL0 / DROP
                    </strong>{" "}
                    jika tidak cocok rute mana pun. Mulai Level 5, berlaku
                    aturan{" "}
                    <strong className="text-[#ECE8E1]">
                      Longest Prefix Match
                    </strong>
                    .
                  </p>
                </div>

                <div className="max-w-lg mx-auto grid grid-cols-3 gap-px bg-[#2B2B31] border border-[#2B2B31] rounded-sm overflow-hidden font-mono text-[11px]">
                  <div className="bg-[#141417] p-3">
                    <p className="text-[#F95700] font-bold">LV 1–2</p>
                    <p className="text-[#8E8E96] mt-0.5">/24, /25, /26</p>
                  </div>
                  <div className="bg-[#141417] p-3">
                    <p className="text-[#F95700] font-bold">LV 3–4</p>
                    <p className="text-[#8E8E96] mt-0.5">/27, /28, /29</p>
                  </div>
                  <div className="bg-[#141417] p-3">
                    <p className="text-[#F95700] font-bold">LV 5+</p>
                    <p className="text-[#8E8E96] mt-0.5">Longest Prefix</p>
                  </div>
                </div>

                <div className="flex flex-col items-center gap-3 pt-1">
                  <button
                    onClick={startNewGame}
                    className="inline-flex items-center gap-2.5 font-mono text-xs font-bold uppercase tracking-wider px-6 py-3.5 rounded-sm bg-[#F95700] hover:bg-[#FF6B1A] text-[#111113] border border-[#FF8C4D] border-b-2 border-b-[#9A3400] active:translate-y-px transition cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>MULAI OPERASI [ENTER]</span>
                  </button>
                  <p className="font-mono text-[10px] text-[#6C6C73]">
                    KONTROL KEYBOARD: [A] ETH-1 · [S] ETH-2 · [D] ETH-3 · [F]
                    NULL0 DROP
                  </p>
                </div>
              </div>
            )}

            {(phase === "playing" || phase === "paused") && (
              <div className="p-4 sm:p-5 space-y-5">
                <div
                  className={`relative rounded-sm border p-4 sm:p-5 bg-[#0B0B0D] overflow-hidden transition ${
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

                  <div className="relative z-10 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 font-mono text-[10px]">
                          <span className="px-1.5 py-0.5 rounded-xs bg-[#18181B] border border-[#2B2B31] text-[#8E8E96]">
                            INCOMING PACKET #{cleared + 1}
                          </span>
                          {level >= 5 && (
                            <span className="px-1.5 py-0.5 rounded-xs bg-[#F95700]/15 border border-[#F95700]/40 text-[#F95700] font-bold">
                              LPM ACTIVE
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-2xl sm:text-4xl font-bold text-[#ECE8E1] tracking-tight">
                          {round.dstIp}
                        </p>
                      </div>

                      <div className="text-right font-mono">
                        <p className="text-[10px] uppercase text-[#6C6C73]">
                          BUFFER TTL
                        </p>
                        <p
                          className={`text-xl sm:text-2xl font-bold ${
                            progress > 0.75
                              ? "text-[#EF4444]"
                              : "text-[#F95700]"
                          }`}
                        >
                          {remainingSeconds}s
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="relative h-12 rounded-sm bg-[#141417] border border-[#27272C] overflow-hidden flex items-center">
                        <div className="absolute right-0 top-0 bottom-0 w-[20%] bg-[#EF4444]/10 border-l border-dashed border-[#EF4444]/50 flex items-center justify-end pr-2.5">
                          <span className="font-mono text-[9px] uppercase tracking-wider text-[#EF4444]/80 font-bold">
                            DROP LIMIT
                          </span>
                        </div>

                        <div
                          style={{ width: `${Math.min(100, progress * 100)}%` }}
                          className={`h-full transition-none ${
                            progress > 0.78
                              ? "bg-[#EF4444]/20"
                              : "bg-[#F95700]/15"
                          }`}
                        />

                        <div
                          style={{
                            left: `${Math.min(93, Math.max(7, progress * 100))}%`,
                          }}
                          className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 px-3 py-1.5 rounded-xs border font-mono text-[11px] font-bold shadow-[0_4px_14px_rgba(0,0,0,0.8)] whitespace-nowrap ${
                            feedback
                              ? feedback.ok
                                ? "bg-[#22C55E] text-[#0A180F] border-[#86EFAC]"
                                : "bg-[#EF4444] text-white border-[#FCA5A5]"
                              : progress > 0.78
                                ? "bg-[#EF4444] text-white border-[#FCA5A5]"
                                : "bg-[#F95700] text-[#111113] border-[#FF9E66]"
                          }`}
                        >
                          PKT → {round.dstIp}
                        </div>
                      </div>

                      <div className="flex items-center justify-between font-mono text-[10px] text-[#6C6C73]">
                        <span>INGRESS</span>
                        <span>
                          PILIH PORT TUJUAN SEBELUM MENYENTUH BATAS KANAN
                        </span>
                      </div>
                    </div>
                  </div>

                  {phase === "paused" && (
                    <div className="absolute inset-0 z-20 bg-[#0B0B0D]/90 backdrop-blur-xs flex flex-col items-center justify-center gap-3">
                      <p className="font-mono text-sm font-bold uppercase tracking-widest text-[#ECE8E1]">
                        SIMULASI DIJEDA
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
                        Arahkan{" "}
                        <strong className="text-[#ECE8E1]">
                          {round.dstIp}
                        </strong>{" "}
                        ke port dengan prefix paling cocok, atau tekan{" "}
                        <strong className="text-[#ECE8E1]">F (NULL0)</strong>{" "}
                        jika tidak ada rute.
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

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {round.ports.map((port, idx) => {
                    let style = port.isDrop
                      ? "bg-[#161214] border-[#3F2326] hover:border-[#EF4444] text-[#ECE8E1]"
                      : "bg-[#141417] border-[#2B2B31] hover:border-[#F95700] text-[#ECE8E1]";

                    if (feedback) {
                      if (idx === feedback.correctIdx) {
                        style = "bg-[#13261A] border-[#22C55E] text-[#86EFAC]";
                      } else if (idx === feedback.chosenIdx && !feedback.ok) {
                        style = "bg-[#291314] border-[#EF4444] text-[#FCA5A5]";
                      } else {
                        style =
                          "bg-[#111113] border-[#232328] text-[#5C5C64] opacity-55";
                      }
                    }

                    return (
                      <button
                        key={port.id}
                        disabled={phase !== "playing" || Boolean(feedback)}
                        onClick={() => triggerOutcome(idx)}
                        className={`rounded-sm border border-b-2 p-4 text-left transition cursor-pointer disabled:cursor-default active:translate-y-px flex flex-col justify-between gap-3 ${style}`}
                      >
                        <div className="flex items-center justify-between gap-2 font-mono">
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-xs ${
                              port.isDrop
                                ? "bg-[#291314] text-[#FCA5A5] border border-[#EF4444]/40"
                                : "bg-[#0B0B0D] text-[#F95700] border border-[#2B2B31]"
                            }`}
                          >
                            {port.portLabel}
                          </span>
                          <kbd className="text-[10px] font-bold px-1.5 py-0.5 rounded-xs bg-[#0B0B0D] border border-[#2B2B31] text-[#8E8E96]">
                            {port.keyHint}
                          </kbd>
                        </div>

                        <div>
                          <p className="font-mono text-base sm:text-lg font-bold tracking-tight flex items-center gap-1.5">
                            {port.isDrop && (
                              <Ban className="w-4 h-4 text-[#EF4444] shrink-0" />
                            )}
                            <span>{port.notation}</span>
                          </p>
                          <p className="font-mono text-[10px] text-[#6C6C73] mt-1">
                            {port.isDrop
                              ? "No matching route"
                              : "Forward via interface"}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {phase === "gameover" && (
              <div className="p-6 sm:p-8 bg-[#0B0B0D] space-y-6">
                <div className="text-center space-y-2">
                  <div className="inline-flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-sm bg-[#291314] border border-[#EF4444]/50 text-[#FCA5A5]">
                      BUFFER DEPLETED // SESSION ENDED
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
                    {cleared} PAKET BERHASIL DI-ROUTE · LEVEL TERCAPAI: LV.
                    {level} · MAX COMBO: {maxCombo}
                  </p>
                </div>

                {missedLog.length > 0 && (
                  <div className="rounded-sm bg-[#141417] border border-[#2B2B31] overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-[#27272C] bg-[#18181B] font-mono text-[10px] font-bold uppercase tracking-wider text-[#FCD34D]">
                      DIAGNOSTIC LOG // PAKET YANG MELESET ({missedLog.length})
                    </div>
                    <div className="divide-y divide-[#232328] font-mono text-xs">
                      {missedLog.map((item, idx) => (
                        <div key={idx} className="p-3.5 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-[#ECE8E1]">
                              DST: {item.dstIp}
                            </span>
                            <span className="text-[11px] text-[#4ADE80]">
                              BENAR: {item.expected}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#FCA5A5]">
                            Pilihan kamu: {item.chosen}
                          </p>
                          <p className="text-[11px] text-[#8E8E96]">
                            {item.reason}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-center">
                  <button
                    onClick={startNewGame}
                    className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider px-6 py-3.5 rounded-sm bg-[#F95700] hover:bg-[#FF6B1A] text-[#111113] border border-[#FF8C4D] border-b-2 border-b-[#9A3400] active:translate-y-px transition cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>MAIN LAGI [ENTER]</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
