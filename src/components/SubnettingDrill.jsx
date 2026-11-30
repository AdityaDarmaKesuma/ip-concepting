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
  const [answerMode, setAnswerMode] = useState("choice"); // 'choice' | 'typing'

  const [question, setQuestion] = useState(() =>
    generateDrillQuestion("all", "medium"),
  );
  const [userInput, setUserInput] = useState("");
  const [status, setStatus] = useState("idle"); // 'idle' | 'correct' | 'wrong'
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
    onNotify?.("Statistik latihan di-reset");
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
    <div className="space-y-6">
      {/* 1. Scoreboard & Streak Bar */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] p-4">
          <p className="text-[11px] font-mono uppercase text-zinc-500">
            Skor Benar
          </p>
          <p className="font-mono text-2xl font-bold text-zinc-100 mt-1">
            {stats.correct}
            <span className="text-sm font-normal text-zinc-500">
              {" "}
              / {stats.total}
            </span>
          </p>
        </div>

        <div className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] p-4">
          <p className="text-[11px] font-mono uppercase text-zinc-500">
            Akurasi
          </p>
          <p className="font-mono text-2xl font-bold text-emerald-400 mt-1">
            {accuracy}%
          </p>
        </div>

        <div className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] p-4">
          <p className="text-[11px] font-mono uppercase text-zinc-500 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>Streak</span>
          </p>
          <p className="font-mono text-2xl font-bold text-amber-400 mt-1">
            {stats.streak}
          </p>
        </div>

        <div className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] p-4 flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-mono uppercase text-zinc-500 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-sky-400" />
              <span>Best Streak</span>
            </p>
            <p className="font-mono text-2xl font-bold text-sky-400 mt-1">
              {stats.bestStreak}
            </p>
          </div>
          <button
            onClick={handleResetStats}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition cursor-pointer"
            title="Reset statistik"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* 2. Control Panel (Topik, Kesulitan, Mode Jawab) */}
      <section className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-emerald-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Konfigurasi Latihan
            </h2>
          </div>

          {/* Toggle Mode Jawab */}
          <div className="inline-flex p-0.5 rounded-lg bg-[#09090c] border border-white/[0.08]">
            <button
              onClick={() => setAnswerMode("choice")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                answerMode === "choice"
                  ? "bg-zinc-100 text-zinc-950"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Pilihan Ganda</span>
            </button>
            <button
              onClick={() => setAnswerMode("typing")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                answerMode === "typing"
                  ? "bg-zinc-100 text-zinc-950"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>Ketik Manual</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
          {/* Filter Topik */}
          <div className="flex flex-wrap gap-1.5">
            {TOPICS.map((t) => (
              <button
                key={t.id}
                onClick={() => handleTopicChange(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                  topic === t.id
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                    : "bg-[#09090c] text-zinc-400 border-white/[0.07] hover:text-zinc-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Filter Tingkat Kesulitan */}
          <div className="flex flex-wrap gap-1.5">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.id}
                onClick={() => handleDifficultyChange(d.id)}
                className={`px-2.5 py-1.5 rounded-lg font-mono text-[11px] border transition cursor-pointer ${
                  difficulty === d.id
                    ? "bg-zinc-100 text-zinc-950 border-zinc-100 font-semibold"
                    : "bg-[#09090c] text-zinc-400 border-white/[0.07] hover:text-zinc-200"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Kartu Soal Utama */}
      <section
        className={`rounded-2xl border p-5 sm:p-7 space-y-6 transition ${
          status === "correct"
            ? "bg-gradient-to-br from-zinc-900/90 via-zinc-900/60 to-emerald-950/30 border-emerald-500/40"
            : status === "wrong"
              ? "bg-gradient-to-br from-zinc-900/90 via-zinc-900/60 to-rose-950/30 border-rose-500/40"
              : "bg-zinc-900/60 border-white/[0.08]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
              {question.category}
            </span>
            <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-[#09090c] border border-white/[0.08] text-zinc-400">
              {question.difficulty}
            </span>
          </div>

          <button
            onClick={() => loadNewQuestion()}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100 transition cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Ganti Soal</span>
          </button>
        </div>

        {/* Prompt & Target */}
        <div className="space-y-3">
          <p className="text-sm sm:text-base text-zinc-300">
            {question.prompt}
          </p>
          <div className="rounded-xl bg-[#09090c] border border-white/[0.08] px-5 py-4 text-center sm:text-left">
            <p className="font-mono text-2xl sm:text-3xl font-bold text-zinc-100 tracking-tight break-all">
              {question.target}
            </p>
          </div>
        </div>

        {/* Area Jawaban: Pilihan Ganda atau Ketik Manual */}
        {useChoiceUI ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {question.options.map((opt, idx) => {
              const letter = ["A", "B", "C", "D"][idx];
              const isSelected = userInput === opt;
              const isCorrectOption = opt === question.answer;

              let btnStyle =
                "bg-[#09090c] border-white/[0.09] text-zinc-200 hover:border-emerald-500/50 hover:bg-zinc-900";

              if (status !== "idle") {
                if (isCorrectOption) {
                  btnStyle =
                    "bg-emerald-500/15 border-emerald-500/60 text-emerald-200";
                } else if (isSelected && !isCorrectOption) {
                  btnStyle = "bg-rose-500/15 border-rose-500/60 text-rose-200";
                } else {
                  btnStyle =
                    "bg-[#09090c]/60 border-white/[0.05] text-zinc-500 opacity-60";
                }
              }

              return (
                <button
                  key={opt}
                  disabled={status !== "idle"}
                  onClick={() => submitAnswer(opt)}
                  className={`rounded-xl border px-4 py-3.5 text-left font-mono text-sm sm:text-base transition flex items-center gap-3 cursor-pointer disabled:cursor-default ${btnStyle}`}
                >
                  <span className="w-6 h-6 rounded-md bg-white/[0.06] border border-white/[0.08] text-xs font-bold flex items-center justify-center shrink-0">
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
              className="flex-1 bg-[#09090c] border border-white/[0.1] rounded-xl px-4 py-3.5 font-mono text-base text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/60 disabled:opacity-70"
            />
            {status === "idle" && (
              <button
                type="submit"
                className="px-6 py-3.5 rounded-xl bg-zinc-100 text-zinc-950 font-semibold text-sm hover:bg-white transition cursor-pointer shrink-0"
              >
                Periksa Jawaban
              </button>
            )}
          </form>
        )}

        {/* Feedback Hasil + Tombol Aksi */}
        {status !== "idle" && (
          <div className="pt-4 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              {status === "correct" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div>
                <p
                  className={`text-sm font-semibold ${
                    status === "correct" ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  {status === "correct"
                    ? "Tepat sekali! Jawaban kamu benar."
                    : "Belum tepat. Cek pembahasan di bawah."}
                </p>
                {status === "wrong" && (
                  <p className="text-xs font-mono text-zinc-300 mt-1">
                    Jawaban benar:{" "}
                    <strong className="text-emerald-400">
                      {question.answer}
                    </strong>
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setShowSteps((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[#09090c] border border-white/[0.1] text-zinc-300 hover:text-amber-300 hover:border-amber-500/40 transition cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {showSteps ? "Sembunyikan Cara Hitung" : "Lihat Cara Hitung"}
                </span>
              </button>

              <button
                onClick={() => loadNewQuestion()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-100 text-zinc-950 hover:bg-white transition cursor-pointer"
              >
                <span>Soal Berikutnya</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Tombol Intip Cara Hitung sebelum menjawab */}
        {status === "idle" && (
          <div className="flex justify-end">
            <button
              onClick={() => setShowSteps((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-amber-300 transition cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>
                {showSteps ? "Tutup Bantuan" : "Butuh bantuan cara hitung?"}
              </span>
            </button>
          </div>
        )}

        {/* Panel Pembahasan Langkah demi Langkah */}
        {showSteps && (
          <div className="rounded-xl bg-[#09090c] border border-amber-500/25 p-4 sm:p-5 space-y-2.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Langkah Perhitungan</span>
            </p>
            <ol className="space-y-2 text-xs sm:text-sm font-mono text-zinc-300">
              {question.steps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 leading-relaxed"
                >
                  <span className="w-5 h-5 rounded-full bg-zinc-900 border border-white/[0.08] text-[11px] text-zinc-400 flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
    </div>
  );
}
