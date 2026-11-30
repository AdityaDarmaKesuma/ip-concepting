import { useState, useEffect, useRef } from "react";
import {
  Brain,
  Flame,
  Trophy,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Lightbulb,
  Keyboard,
  ListChecks,
  SkipForward,
} from "lucide-react";
import { generateDrillQuestion, checkDrillAnswer } from "../utils/drill";

const STORAGE_KEY = "ip-concepting-drill-stats-v1";

const TOPICS = [
  { id: "all", label: "Semua Topik" },
  { id: "subnetting", label: "Subnetting IPv4" },
  { id: "binary", label: "Biner 8-Bit" },
  { id: "same-subnet", label: "Cek Same-Subnet" },
];

const DIFFICULTIES = [
  { id: "easy", label: "Mudah (/24–/30)" },
  { id: "medium", label: "Menengah (/20–/30)" },
  { id: "hard", label: "Sulit (Full CIDR)" },
];

function loadStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { correct: 0, total: 0, streak: 0, bestStreak: 0 };
    return JSON.parse(raw);
  } catch {
    return { correct: 0, total: 0, streak: 0, bestStreak: 0 };
  }
}

export default function SubnettingDrill({ onNotify }) {
  const [topic, setTopic] = useState("all");
  const [difficulty, setDifficulty] = useState("medium");
  const [answerMode, setAnswerMode] = useState("choice");

  const [question, setQuestion] = useState(() =>
    generateDrillQuestion("all", "medium"),
  );
  const [userInput, setUserInput] = useState("");
  const [status, setStatus] = useState("idle");
  const [showSteps, setShowSteps] = useState(false);
  const [stats, setStats] = useState(loadStats);

  const inputRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Abaikan jika storage diblokir browser
    }
  }, [stats]);

  const loadNewQuestion = (nextTopic = topic, nextDifficulty = difficulty) => {
    setQuestion(generateDrillQuestion(nextTopic, nextDifficulty));
    setUserInput("");
    setStatus("idle");
    setShowSteps(false);
    setTimeout(() => inputRef.current?.focus(), 30);
  };

  const handleTopicChange = (newTopic) => {
    setTopic(newTopic);
    loadNewQuestion(newTopic, difficulty);
  };

  const handleDifficultyChange = (newDiff) => {
    setDifficulty(newDiff);
    loadNewQuestion(topic, newDiff);
  };

  const submitAnswer = (valueToSubmit) => {
    if (status !== "idle") return;
    const val = valueToSubmit !== undefined ? valueToSubmit : userInput;
    if (!String(val).trim()) return;

    setUserInput(String(val));
    const isCorrect = checkDrillAnswer(question, val);

    setStatus(isCorrect ? "correct" : "wrong");
    setShowSteps(!isCorrect);

    setStats((prev) => {
      const nextStreak = isCorrect ? prev.streak + 1 : 0;
      return {
        correct: prev.correct + (isCorrect ? 1 : 0),
        total: prev.total + 1,
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
      };
    });
  };

  const handleResetStats = () => {
    const empty = { correct: 0, total: 0, streak: 0, bestStreak: 0 };
    setStats(empty);
    onNotify?.("STATISTIK LATIHAN DI-RESET");
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (status === "idle") {
      submitAnswer();
    } else {
      loadNewQuestion();
    }
  };

  const accuracy =
    stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
  const useChoiceUI = answerMode === "choice" || question.forceMultipleChoice;

  return (
    <div className="space-y-5">
      {/* SECTION 01: 1PX HAIRLINE SCOREBOARD */}
      <section className="rounded-md border border-[#2B2B31] bg-[#2B2B31] overflow-hidden grid grid-cols-2 sm:grid-cols-4 gap-px">
        <div className="bg-[#18181B] p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73]">
            SKOR BENAR
          </p>
          <p className="font-mono text-2xl font-bold text-[#ECE8E1] mt-1">
            {stats.correct}
            <span className="text-sm font-normal text-[#6C6C73]">
              {" "}
              / {stats.total}
            </span>
          </p>
        </div>

        <div className="bg-[#18181B] p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73]">
            AKURASI
          </p>
          <p className="font-mono text-2xl font-bold text-[#F95700] mt-1">
            {accuracy}%
          </p>
        </div>

        <div className="bg-[#18181B] p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73] flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[#F95700]" />
            <span>STREAK</span>
          </p>
          <p className="font-mono text-2xl font-bold text-[#FCD34D] mt-1">
            {stats.streak}
          </p>
        </div>

        <div className="bg-[#18181B] p-4 flex items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73] flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-[#D4D0C8]" />
              <span>BEST STREAK</span>
            </p>
            <p className="font-mono text-2xl font-bold text-[#ECE8E1] mt-1">
              {stats.bestStreak}
            </p>
          </div>
          <button
            onClick={handleResetStats}
            className="p-1.5 rounded-sm bg-[#111113] border border-[#2B2B31] text-[#6C6C73] hover:text-[#ECE8E1] hover:border-[#F95700] transition cursor-pointer"
            title="Reset statistik"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* SECTION 02: DRILL CONFIG PANEL */}
      <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F95700] text-[#111113]">
              01
            </span>
            <Brain className="w-3.5 h-3.5 text-[#8E8E96]" />
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
              KONFIGURASI LATIHAN
            </h2>
          </div>

          <div className="inline-flex p-0.5 rounded-sm bg-[#0B0B0D] border border-[#2B2B31]">
            <button
              onClick={() => setAnswerMode("choice")}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xs font-mono text-[11px] font-semibold transition cursor-pointer ${
                answerMode === "choice"
                  ? "bg-[#ECE8E1] text-[#111113]"
                  : "text-[#8E8E96] hover:text-[#ECE8E1]"
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Pilihan Ganda</span>
            </button>
            <button
              onClick={() => setAnswerMode("typing")}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xs font-mono text-[11px] font-semibold transition cursor-pointer ${
                answerMode === "typing"
                  ? "bg-[#ECE8E1] text-[#111113]"
                  : "text-[#8E8E96] hover:text-[#ECE8E1]"
              }`}
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>Ketik Manual</span>
            </button>
          </div>
        </div>

        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {TOPICS.map((t) => (
              <button
                key={t.id}
                onClick={() => handleTopicChange(t.id)}
                className={`px-3 py-1.5 rounded-sm font-mono text-xs border transition cursor-pointer ${
                  topic === t.id
                    ? "bg-[#F95700] text-[#111113] border-[#F95700] font-bold"
                    : "bg-[#111113] text-[#9B9BA3] border-[#2B2B31] hover:border-[#52525B] hover:text-[#ECE8E1]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.id}
                onClick={() => handleDifficultyChange(d.id)}
                className={`px-2.5 py-1.5 rounded-sm font-mono text-[11px] border transition cursor-pointer ${
                  difficulty === d.id
                    ? "bg-[#ECE8E1] text-[#111113] border-[#ECE8E1] font-bold"
                    : "bg-[#111113] text-[#8E8E96] border-[#2B2B31] hover:text-[#ECE8E1]"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 03: KARTU SOAL UTAMA */}
      <section
        className={`rounded-md border overflow-hidden transition ${
          status === "correct"
            ? "bg-[#18181B] border-[#22C55E]"
            : status === "wrong"
              ? "bg-[#18181B] border-[#DC2626]"
              : "bg-[#18181B] border-[#2B2B31]"
        }`}
      >
        <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#27272C] text-[#D4D0C8]">
              02
            </span>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-[#F95700]/15 border border-[#F95700]/40 text-[#F95700]">
              {question.category}
            </span>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-sm bg-[#0B0B0D] border border-[#2B2B31] text-[#8E8E96]">
              {question.difficulty}
            </span>
          </div>

          <button
            onClick={() => loadNewQuestion()}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#8E8E96] hover:text-[#ECE8E1] transition cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>SKIP SOAL</span>
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Prompt & Recessed Target Display */}
          <div className="space-y-3">
            <p className="text-sm sm:text-base text-[#D4D0C8]">
              {question.prompt}
            </p>
            <div className="rounded-sm bg-[#0B0B0D] border border-[#2B2B31] px-5 py-4 text-center sm:text-left">
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#ECE8E1] tracking-tight break-all">
                {question.target}
              </p>
            </div>
          </div>

          {/* Jawaban: Pilihan Ganda atau Ketik Manual */}
          {useChoiceUI ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {question.options.map((opt, idx) => {
                const letter = ["A", "B", "C", "D"][idx];
                const isSelected = userInput === opt;
                const isCorrectOption = opt === question.answer;

                let btnStyle =
                  "bg-[#0B0B0D] border-[#2B2B31] text-[#ECE8E1] hover:border-[#F95700] hover:bg-[#141417]";

                if (status !== "idle") {
                  if (isCorrectOption) {
                    btnStyle = "bg-[#13261A] border-[#22C55E] text-[#86EFAC]";
                  } else if (isSelected && !isCorrectOption) {
                    btnStyle = "bg-[#291314] border-[#DC2626] text-[#FCA5A5]";
                  } else {
                    btnStyle =
                      "bg-[#0B0B0D]/60 border-[#232328] text-[#5C5C64] opacity-55";
                  }
                }

                return (
                  <button
                    key={opt}
                    disabled={status !== "idle"}
                    onClick={() => submitAnswer(opt)}
                    className={`rounded-sm border px-4 py-3.5 text-left font-mono text-sm sm:text-base transition flex items-center gap-3 cursor-pointer disabled:cursor-default active:translate-y-px ${btnStyle}`}
                  >
                    <span className="w-6 h-6 rounded-xs bg-[#18181B] border border-[#2B2B31] text-xs font-bold flex items-center justify-center shrink-0">
                      {letter}
                    </span>
                    <span className="break-all">{opt}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <form
              onSubmit={handleFormSubmit}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                ref={inputRef}
                type="text"
                value={userInput}
                disabled={status !== "idle"}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder={question.placeholder || "Ketik jawaban kamu..."}
                className="flex-1 bg-[#0B0B0D] border border-[#2B2B31] focus:border-[#F95700] rounded-sm px-4 py-3 font-mono text-base text-[#ECE8E1] placeholder:text-[#45454C] focus:outline-none disabled:opacity-70 transition"
              />
              {status === "idle" && (
                <button
                  type="submit"
                  className="px-6 py-3 rounded-sm bg-[#F95700] text-[#111113] font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#FF6B1A] transition cursor-pointer shrink-0"
                >
                  PERIKSA JAWABAN
                </button>
              )}
            </form>
          )}

          {/* Feedback & Next */}
          {status !== "idle" && (
            <div className="pt-4 border-t border-[#242429] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                {status === "correct" ? (
                  <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
                )}
                <div>
                  <p
                    className={`font-mono text-xs sm:text-sm font-bold uppercase ${
                      status === "correct" ? "text-[#4ADE80]" : "text-[#FCA5A5]"
                    }`}
                  >
                    {status === "correct"
                      ? "PASS // JAWABAN KAMU TEPAT"
                      : "FAIL // BELUM TEPAT, CEK PEMBAHASAN"}
                  </p>
                  {status === "wrong" && (
                    <p className="text-xs font-mono text-[#D4D0C8] mt-1">
                      JAWABAN BENAR:{" "}
                      <strong className="text-[#F95700]">
                        {question.answer}
                      </strong>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setShowSteps((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm font-mono text-[11px] font-semibold uppercase bg-[#0B0B0D] border border-[#2B2B31] text-[#D4D0C8] hover:text-[#FCD34D] hover:border-[#6B4E16] transition cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-[#FCD34D]" />
                  <span>
                    {showSteps ? "TUTUP CARA HITUNG" : "LIHAT CARA HITUNG"}
                  </span>
                </button>

                <button
                  onClick={() => loadNewQuestion()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm font-mono text-[11px] font-bold uppercase bg-[#ECE8E1] text-[#111113] hover:bg-white transition cursor-pointer"
                >
                  <span>SOAL BERIKUTNYA</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Hint sebelum menjawab */}
          {status === "idle" && (
            <div className="flex justify-end">
              <button
                onClick={() => setShowSteps((prev) => !prev)}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#6C6C73] hover:text-[#FCD34D] transition cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>
                  {showSteps ? "TUTUP BANTUAN" : "BUTUH BANTUAN CARA HITUNG?"}
                </span>
              </button>
            </div>
          )}

          {/* Panel Pembahasan */}
          {showSteps && (
            <div className="rounded-sm bg-[#0B0B0D] border border-[#6B4E16] p-4 sm:p-5 space-y-2.5">
              <p className="text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#FCD34D] flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5" />
                <span>LANGKAH PERHITUNGAN</span>
              </p>
              <ol className="space-y-2 text-xs sm:text-sm font-mono text-[#D4D0C8]">
                {question.steps.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 leading-relaxed"
                  >
                    <span className="w-5 h-5 rounded-xs bg-[#18181B] border border-[#2B2B31] text-[10px] font-bold text-[#F95700] flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
