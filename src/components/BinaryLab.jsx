import { useState } from "react";
import {
  CheckCircle2,
  Copy,
  Check,
  ArrowRightLeft,
  Binary,
} from "lucide-react";
import {
  BIT_WEIGHTS,
  calculateBinaryToDecimal,
  calculateDecimalToBinary,
  calculateFullIpConversion,
} from "../utils/binary";

export default function BinaryLab({ onNotify }) {
  const [mode, setMode] = useState("bin2dec");
  const [binInput, setBinInput] = useState("10101000");
  const [decInput, setDecInput] = useState("168");
  const [ipInput, setIpInput] = useState("192.168.10.25");
  const [copied, setCopied] = useState(false);

  const binResult = calculateBinaryToDecimal(binInput);
  const decResult = calculateDecimalToBinary(decInput);
  const ipResult = calculateFullIpConversion(ipInput);

  const toggleBitInInput = (idx) => {
    const base = binResult.valid
      ? [...binResult.bits]
      : [0, 0, 0, 0, 0, 0, 0, 0];
    base[idx] = base[idx] === 1 ? 0 : 1;
    setBinInput(base.join(""));
  };

  const handleCopy = (text, label = "HASIL") => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    onNotify?.(`COPIED ${label}: ${text}`);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-5">
      {/* Mode Selector Switches */}
      <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-sm bg-[#141417] border border-[#2B2B31]">
        {[
          { id: "bin2dec", code: "01", label: "Biner → Desimal" },
          { id: "dec2bin", code: "02", label: "Desimal → Biner" },
          { id: "fullip", code: "03", label: "IPv4 Penuh (4 Oktet)" },
        ].map((item) => {
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setMode(item.id)}
              className={`px-3.5 py-2 rounded-sm font-mono text-xs transition cursor-pointer flex items-center gap-2 border ${
                active
                  ? "bg-[#F95700] text-[#111113] border-[#F95700] font-bold"
                  : "bg-[#18181B] text-[#8E8E96] border-transparent hover:border-[#34343B] hover:text-[#ECE8E1]"
              }`}
            >
              <span
                className={`text-[10px] ${active ? "text-[#111113]/75" : "text-[#5C5C64]"}`}
              >
                {item.code}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* MODE 1: BINER -> DESIMAL */}
      {mode === "bin2dec" && (
        <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
          <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F95700] text-[#111113]">
                01
              </span>
              <Binary className="w-3.5 h-3.5 text-[#8E8E96]" />
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
                KALKULATOR BINER → DESIMAL (8-BIT)
              </h2>
            </div>
            <span className="font-mono text-[10px] text-[#6C6C73] uppercase">
              KLIK KOTAK BIT UNTUK TOGGLE
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-semibold text-[#ECE8E1]">
                  Ketik angka biner (maks. 8 bit) atau tekan sakelar bit
                </h3>
                <p className="text-xs text-[#8E8E96]">
                  Setiap bit bernilai{" "}
                  <strong className="font-mono text-[#F95700]">1</strong> akan
                  dijumlahkan sesuai bobot posisinya.
                </p>
              </div>

              <div className="w-full sm:w-64">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#6C6C73] mb-1.5">
                  INPUT BINER (0 / 1)
                </label>
                <input
                  type="text"
                  maxLength={8}
                  value={binInput}
                  onChange={(e) =>
                    setBinInput(e.target.value.replace(/[^01]/g, ""))
                  }
                  placeholder="10101000"
                  className="w-full bg-[#0B0B0D] border border-[#2B2B31] focus:border-[#F95700] rounded-sm px-4 py-2.5 font-mono text-base font-bold tracking-[0.22em] text-[#ECE8E1] focus:outline-none transition"
                />
              </div>
            </div>

            {!binResult.valid ? (
              <div className="rounded-sm border border-[#DC2626] bg-[#291314] text-[#FCA5A5] p-4 text-xs font-mono">
                ERR // {binResult.error}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto pb-1">
                  <div className="min-w-[540px] space-y-2.5">
                    {/* Baris NILAI */}
                    <div className="grid grid-cols-[84px_repeat(8,1fr)] gap-2 items-center">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73]">
                        NILAI
                      </span>
                      {BIT_WEIGHTS.map((w) => (
                        <div
                          key={w}
                          className="py-2 rounded-sm bg-[#111113] border border-[#27272C] text-center font-mono text-sm font-semibold text-[#D4D0C8]"
                        >
                          {w}
                        </div>
                      ))}
                    </div>

                    {/* Baris BIT (Sakelar Fisik) */}
                    <div className="grid grid-cols-[84px_repeat(8,1fr)] gap-2 items-center">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73]">
                        BIT
                      </span>
                      {binResult.bits.map((bit, idx) => (
                        <button
                          key={idx}
                          onClick={() => toggleBitInInput(idx)}
                          className={`py-2.5 rounded-sm font-mono text-base font-bold border transition cursor-pointer active:translate-y-px ${
                            bit === 1
                              ? "bg-[#F95700] text-[#111113] border-[#FF8C4D] border-b-2 border-b-[#9A3400]"
                              : "bg-[#0B0B0D] text-[#6C6C73] border-[#2B2B31] border-b-2 border-b-[#070709] hover:border-[#52525B] hover:text-[#ECE8E1]"
                          }`}
                        >
                          {bit}
                        </button>
                      ))}
                    </div>

                    {/* Baris DIAMBIL */}
                    <div className="grid grid-cols-[84px_repeat(8,1fr)] gap-2 items-center">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73]">
                        DIAMBIL
                      </span>
                      {binResult.breakdown.map((b, idx) => (
                        <div
                          key={idx}
                          className={`py-2 rounded-sm text-center font-mono text-sm font-bold border ${
                            b.taken !== null
                              ? "bg-[#231D11] text-[#FCD34D] border-[#6B4E16]"
                              : "bg-transparent text-[#3E3E46] border-transparent"
                          }`}
                        >
                          {b.taken !== null ? b.taken : "—"}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Readout Total */}
                <div className="rounded-sm bg-[#0B0B0D] border border-[#2B2B31] px-4 py-3.5 font-mono text-sm sm:text-base flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[#D4D0C8]">
                    {binResult.formula} ={" "}
                    <strong className="text-[#F95700] text-xl">
                      {binResult.decimal}
                    </strong>
                  </span>
                  <span className="text-xs text-[#6C6C73]">
                    BIN_8BIT:{" "}
                    <strong className="text-[#ECE8E1] tracking-widest">
                      {binResult.binary}
                    </strong>
                  </span>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* MODE 2: DESIMAL -> BINER */}
      {mode === "dec2bin" && (
        <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
          <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F95700] text-[#111113]">
                02
              </span>
              <Binary className="w-3.5 h-3.5 text-[#8E8E96]" />
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
                KALKULATOR DESIMAL → BINER (STEP-BY-STEP)
              </h2>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-semibold text-[#ECE8E1]">
                  Pengurangan bertahap dari bobot bit terbesar
                </h3>
                <p className="text-xs text-[#8E8E96]">
                  Masukkan bilangan bulat antara 0 sampai 255 untuk melihat
                  rincian langkahnya.
                </p>
              </div>

              <div className="w-full sm:w-48">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#6C6C73] mb-1.5">
                  INPUT DESIMAL (0–255)
                </label>
                <input
                  type="number"
                  min="0"
                  max="255"
                  value={decInput}
                  onChange={(e) => setDecInput(e.target.value)}
                  placeholder="168"
                  className="w-full bg-[#0B0B0D] border border-[#2B2B31] focus:border-[#F95700] rounded-sm px-4 py-2.5 font-mono text-base font-bold text-[#ECE8E1] focus:outline-none transition"
                />
              </div>
            </div>

            {!decResult.valid ? (
              <div className="rounded-sm border border-[#DC2626] bg-[#291314] text-[#FCA5A5] p-4 text-xs font-mono">
                ERR // {decResult.error}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start">
                  {/* Daftar Langkah */}
                  <div className="lg:col-span-3 space-y-2">
                    {decResult.decimal === 0 ? (
                      <div className="rounded-sm bg-[#0B0B0D] border border-[#27272C] p-4 text-xs font-mono text-[#8E8E96]">
                        Nilai 0 tidak muat di posisi mana pun, semua bit
                        bernilai <strong className="text-[#ECE8E1]">0</strong>.
                      </div>
                    ) : (
                      <>
                        {decResult.steps.map((s, idx) => (
                          <div
                            key={s.weight}
                            className="flex items-start gap-3 rounded-sm bg-[#0B0B0D] border border-[#27272C] px-4 py-3 text-xs sm:text-sm"
                          >
                            <span
                              className={`w-6 h-6 rounded-sm font-mono text-[11px] font-bold flex items-center justify-center shrink-0 ${
                                s.fits
                                  ? "bg-[#F95700] text-[#111113]"
                                  : "bg-[#1E1E22] text-[#7A7A82] border border-[#2B2B31]"
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <p className="font-mono text-[#D4D0C8] leading-relaxed">
                              {s.before} ≥ {s.weight}?{" "}
                              {s.fits ? (
                                <>
                                  <strong className="text-[#F95700]">
                                    YA → 1
                                  </strong>
                                  . Sisa {s.before} − {s.weight} ={" "}
                                  <strong className="text-[#ECE8E1]">
                                    {s.after}
                                  </strong>
                                </>
                              ) : (
                                <>
                                  <strong className="text-[#7A7A82]">
                                    TIDAK → 0
                                  </strong>
                                  . Sisa tetap{" "}
                                  <strong className="text-[#ECE8E1]">
                                    {s.after}
                                  </strong>
                                </>
                              )}
                            </p>
                          </div>
                        ))}

                        {decResult.trailingZeros.length > 0 && (
                          <div className="flex items-start gap-3 rounded-sm bg-[#0B0B0D] border border-[#27272C] px-4 py-3 text-xs sm:text-sm">
                            <span className="w-6 h-6 rounded-sm bg-[#1E1E22] border border-[#2B2B31] text-[#8E8E96] font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                              {decResult.steps.length + 1}
                            </span>
                            <p className="font-mono text-[#D4D0C8] leading-relaxed">
                              Sisa sudah{" "}
                              <strong className="text-[#ECE8E1]">0</strong> →
                              posisi{" "}
                              <span className="text-[#8E8E96]">
                                {decResult.trailingZeros.join(", ")}
                              </span>{" "}
                              diisi{" "}
                              <strong className="text-[#ECE8E1]">0</strong>.
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Readout Hasil */}
                  <div className="lg:col-span-2 rounded-sm bg-[#141417] border border-[#2B2B31] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] px-2 py-0.5 rounded-sm bg-[#F95700]/15 border border-[#F95700]/40 text-[#F95700]">
                        OUTPUT 8-BIT
                      </span>
                      <button
                        onClick={() => handleCopy(decResult.binary, "BINER")}
                        className="p-1.5 rounded-sm bg-[#0B0B0D] border border-[#2B2B31] text-[#8E8E96] hover:text-[#ECE8E1] hover:border-[#F95700] transition cursor-pointer"
                        title="Copy biner"
                      >
                        {copied ? (
                          <Check className="w-3.5 h-3.5 text-[#F95700]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="rounded-sm bg-[#0B0B0D] border border-[#27272C] p-4 space-y-1">
                      <p className="font-mono text-lg font-bold text-[#8E8E96]">
                        {decResult.decimal} =
                      </p>
                      <p className="font-mono text-2xl sm:text-3xl font-bold text-[#F95700] tracking-[0.18em]">
                        {decResult.binary}
                      </p>
                    </div>

                    <p className="text-xs font-mono text-[#8E8E96] pt-2 border-t border-[#242429]">
                      BIT AKTIF:{" "}
                      <span className="text-[#ECE8E1]">
                        {decResult.activeValues.length > 0
                          ? decResult.activeValues.join(", ")
                          : "TIDAK ADA"}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Baris Cek Balik */}
                <div className="rounded-sm bg-[#0B0B0D] border border-[#2B2B31] px-4 py-3 flex items-center gap-3 text-xs sm:text-sm">
                  <CheckCircle2 className="w-4 h-4 text-[#F95700] shrink-0" />
                  <p className="font-mono text-[#D4D0C8]">
                    VERIFY: {decResult.formula} ={" "}
                    <strong className="text-[#FCD34D]">
                      {decResult.decimal}
                    </strong>
                  </p>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* MODE 3: KONVERSI IPv4 PENUH (4 OKTET) */}
      {mode === "fullip" && (
        <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
          <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex items-center gap-2.5">
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F95700] text-[#111113]">
              03
            </span>
            <ArrowRightLeft className="w-3.5 h-3.5 text-[#8E8E96]" />
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
              AUTO-DETECT DESIMAL ↔ BINER (32-BIT)
            </h2>
          </div>

          <div className="p-4 sm:p-5 space-y-5">
            <input
              type="text"
              value={ipInput}
              onChange={(e) => setIpInput(e.target.value)}
              placeholder="192.168.10.25 atau 11000000.10101000.00001010.00011001"
              className="w-full bg-[#0B0B0D] border border-[#2B2B31] focus:border-[#F95700] rounded-sm px-4 py-3 font-mono text-sm sm:text-base font-semibold text-[#ECE8E1] focus:outline-none transition"
            />

            {!ipResult.valid ? (
              <div className="rounded-sm border border-[#DC2626] bg-[#291314] text-[#FCA5A5] p-4 text-xs font-mono">
                ERR // {ipResult.error}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-sm bg-[#0B0B0D] border border-[#F95700]/50 p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono text-[#8E8E96] uppercase tracking-wider flex items-center gap-1.5">
                      <ArrowRightLeft className="w-3.5 h-3.5 text-[#F95700]" />
                      {ipResult.mode === "dec-to-bin"
                        ? "OUTPUT BINER 32-BIT"
                        : "OUTPUT IPv4 DESIMAL"}
                    </p>
                    <p className="font-mono text-sm sm:text-lg font-bold text-[#F95700] mt-1 break-all">
                      {ipResult.result}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopy(ipResult.result, "KONVERSI IP")}
                    className="p-2 rounded-sm bg-[#18181B] border border-[#2B2B31] hover:border-[#F95700] text-[#D4D0C8] hover:text-[#ECE8E1] shrink-0 cursor-pointer transition"
                    title="Copy hasil"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-[#F95700]" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {ipResult.octets.map((o) => (
                    <div
                      key={o.index}
                      className="rounded-sm bg-[#0B0B0D] border border-[#27272C] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] text-[#6C6C73]">
                        <span>OCT-0{o.index}</span>
                        <strong className="text-[#ECE8E1] text-sm">
                          {o.decimal}
                        </strong>
                      </div>
                      <p className="font-mono text-sm font-semibold text-[#F95700] tracking-wider">
                        {o.binary}
                      </p>
                      <p
                        className="font-mono text-[11px] text-[#6C6C73] truncate"
                        title={o.formula}
                      >
                        = {o.formula}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
