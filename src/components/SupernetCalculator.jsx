import { useState } from "react";
import {
  GitMerge,
  Copy,
  Check,
  AlertTriangle,
  CheckCircle2,
  Terminal,
  Binary,
  ShieldAlert,
  Layers,
} from "lucide-react";
import {
  calculateSupernet,
  generateSupernetCliConfig,
} from "../utils/supernet";

const PRESETS = [
  {
    label: "Exact (4x /24)",
    value: [
      "192.168.0.0/24",
      "192.168.1.0/24",
      "192.168.2.0/24",
      "192.168.3.0/24",
    ].join("\n"),
  },
  {
    label: "Over-Summarized (3x /24)",
    value: ["192.168.1.0/24", "192.168.2.0/24", "192.168.3.0/24"].join("\n"),
  },
  {
    label: "Blok /27 (4x /27)",
    value: [
      "10.10.10.0/27",
      "10.10.10.32/27",
      "10.10.10.64/27",
      "10.10.10.96/27",
    ].join("\n"),
  },
];

function BinaryComparisonRow({ label, bits, commonPrefix, highlight = false }) {
  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-[170px_1fr] items-center gap-2 py-2.5 px-4 border-b border-white/[0.06] last:border-0 ${
        highlight ? "bg-emerald-500/[0.07]" : "hover:bg-white/[0.02]"
      }`}
    >
      <span
        className={`font-mono text-xs truncate ${
          highlight ? "text-emerald-300 font-semibold" : "text-zinc-400"
        }`}
      >
        {label}
      </span>

      <div className="font-mono text-[11px] sm:text-xs tracking-wider flex flex-wrap items-center gap-1">
        {[0, 8, 16, 24].map((startIdx, octetIdx) => (
          <div key={octetIdx} className="inline-flex items-center">
            <span className="bg-[#09090c] border border-white/[0.06] rounded px-1.5 py-0.5">
              {bits
                .slice(startIdx, startIdx + 8)
                .split("")
                .map((bit, bitIdx) => {
                  const globalIdx = startIdx + bitIdx;
                  const isCommon = globalIdx < commonPrefix;
                  return (
                    <span
                      key={globalIdx}
                      className={
                        isCommon
                          ? "text-emerald-400 font-semibold"
                          : "text-zinc-500"
                      }
                    >
                      {bit}
                    </span>
                  );
                })}
            </span>
            {octetIdx < 3 && <span className="text-zinc-700 ml-1">.</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SupernetCalculator() {
  const [rawInput, setRawInput] = useState(PRESETS[0].value);
  const [cliVendor, setCliVendor] = useState("mikrotik");
  const [nextHop, setNextHop] = useState("10.0.0.1");
  const [copiedKey, setCopiedKey] = useState(null);

  const result = calculateSupernet(rawInput);

  const handleCopy = (key, text) => {
    navigator.clipboard.writeText(String(text));
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const cliConfig = result.valid
    ? generateSupernetCliConfig(result, cliVendor, nextHop)
    : "";

  return (
    <div className="space-y-6">
      {/* 1. Input Daftar Network CIDR */}
      <section className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] p-5 sm:p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <GitMerge className="w-4 h-4 text-emerald-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              CIDR Route Summarization (Supernetting)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-zinc-500 mr-1">Contoh:</span>
            {PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => setRawInput(p.value)}
                className="px-2.5 py-1 rounded-md font-mono text-[11px] bg-zinc-950 text-zinc-400 border border-white/[0.08] hover:border-zinc-500 hover:text-zinc-200 transition cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs text-zinc-400">
            Masukkan daftar network CIDR (satu per baris, atau pisahkan dengan
            koma):
          </label>
          <textarea
            rows={5}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder={
              "192.168.0.0/24\n192.168.1.0/24\n192.168.2.0/24\n192.168.3.0/24"
            }
            className="w-full bg-[#09090c] border border-white/[0.09] rounded-xl p-4 font-mono text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/60 leading-relaxed resize-y"
          />
        </div>

        {/* Peringatan baris tidak valid */}
        {result.invalidLines && result.invalidLines.length > 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 px-4 py-2.5 text-xs font-mono flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Baris diabaikan (format tidak valid):{" "}
              {result.invalidLines.join(", ")}
            </span>
          </div>
        )}
      </section>

      {/* Error State */}
      {!result.valid ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 text-rose-300 p-4 text-sm font-mono">
          {result.error}
        </div>
      ) : (
        <>
          {/* 2. Hero Summary Result */}
          <section className="grid grid-cols-1 md:grid-cols-6 gap-4">
            {/* Summary Route Utama */}
            <div
              className={`md:col-span-4 rounded-2xl border p-5 sm:p-6 flex flex-col justify-between gap-4 ${
                result.isExactMatch
                  ? "bg-gradient-to-br from-zinc-900/90 via-zinc-900/60 to-emerald-950/25 border-emerald-500/25"
                  : "bg-gradient-to-br from-zinc-900/90 via-zinc-900/60 to-amber-950/25 border-amber-500/30"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-zinc-400">
                  Single Summary Route
                </span>

                {result.isExactMatch ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Exact Match (100%)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Over-Summarized ({result.coveragePercent}%)
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-bold text-zinc-100 tracking-tight">
                    {result.summary.notation}
                  </p>
                  <p className="font-mono text-xs text-zinc-400 mt-1">
                    Range: {result.summary.network} – {result.summary.broadcast}{" "}
                    ({result.summary.totalIps.toLocaleString()} IP)
                  </p>
                </div>

                <button
                  onClick={() => handleCopy("summary", result.summary.notation)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-2 rounded-xl bg-zinc-100 text-zinc-950 hover:bg-white transition cursor-pointer"
                >
                  {copiedKey === "summary" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy CIDR</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Statistik Efisiensi Routing Table */}
            <div className="md:col-span-2 rounded-2xl bg-zinc-900/60 border border-white/[0.08] p-5 sm:p-6 flex flex-col justify-between gap-3">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-zinc-400">
                Reduksi Route
              </span>
              <div>
                <p className="font-mono text-2xl sm:text-3xl font-bold text-emerald-400">
                  {result.inputCount} → 1
                </p>
                <p className="text-xs font-mono text-zinc-500 mt-1">
                  {result.summary.cidr} bit identik dari 32 bit
                </p>
              </div>
              {result.hasOverlapOrDuplicate && (
                <span className="text-[11px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-md">
                  Terdeteksi input overlap/duplikat
                </span>
              )}
            </div>

            {/* Subnet Mask & Wildcard Mask */}
            {[
              {
                key: "mask",
                label: "Summary Subnet Mask",
                sub: "Untuk static route & OSPF area range",
                value: result.summary.subnetMask,
              },
              {
                key: "wildcard",
                label: "Summary Wildcard Mask",
                sub: "Untuk ACL & OSPF network statement",
                value: result.summary.wildcardMask,
              },
            ].map((item) => (
              <div
                key={item.key}
                className="md:col-span-3 rounded-2xl bg-zinc-900/50 border border-white/[0.07] p-4 sm:p-5 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-zinc-400">
                    {item.label}
                  </p>
                  <p className="font-mono text-base sm:text-lg font-semibold text-zinc-100 mt-1">
                    {item.value}
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">{item.sub}</p>
                </div>
                <button
                  onClick={() => handleCopy(item.key, item.value)}
                  className="p-2 rounded-lg text-zinc-500 hover:text-zinc-100 hover:bg-zinc-800 transition shrink-0 cursor-pointer"
                  title="Copy"
                >
                  {copiedKey === item.key ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            ))}
          </section>

          {/* 3. Peringatan Over-Summarized + Alternatif Zero-Leak */}
          {!result.isExactMatch && (
            <section className="rounded-2xl bg-amber-950/20 border border-amber-500/30 p-5 sm:p-6 space-y-5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-amber-200">
                    Perhatian: Summary Mencakup{" "}
                    {result.extraIps.toLocaleString()} IP Tambahan di Luar
                    Daftar Input
                  </h3>
                  <p className="text-xs text-amber-200/75 leading-relaxed">
                    Menggunakan 1 blok{" "}
                    <strong className="font-mono text-amber-100">
                      {result.summary.notation}
                    </strong>{" "}
                    akan ikut merutekan blok berikut (risiko <em>blackhole</em>{" "}
                    atau <em>suboptimal routing</em> jika blok ini ada di router
                    lain):
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Blok Ekstra / Bocor */}
                <div className="rounded-xl bg-[#09090c] border border-amber-500/20 p-4 space-y-2.5">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-amber-400">
                    Blok Ekstra yang Ikut Terbawa ({result.extraBlocks.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.extraBlocks.map((b) => (
                      <span
                        key={`${b.network}/${b.cidr}`}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 font-mono text-xs text-amber-200"
                      >
                        {b.network}/{b.cidr}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Alternatif Exact Aggregation (Zero Leak) */}
                <div className="rounded-xl bg-[#09090c] border border-emerald-500/25 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" />
                      Alternatif Zero-Leak (
                      {result.exactAggregatedRoutes.length} Route)
                    </p>
                    <button
                      onClick={() =>
                        handleCopy(
                          "exact-agg",
                          result.exactAggregatedRoutes
                            .map((r) => `${r.network}/${r.cidr}`)
                            .join("\n"),
                        )
                      }
                      className="text-[11px] font-mono text-zinc-400 hover:text-zinc-100 cursor-pointer"
                    >
                      {copiedKey === "exact-agg" ? "Copied!" : "Copy All"}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {result.exactAggregatedRoutes.map((r) => (
                      <span
                        key={`${r.network}/${r.cidr}`}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 font-mono text-xs text-emerald-300"
                      >
                        {r.network}/{r.cidr}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 4. 32-Bit Common Prefix Visualizer */}
          <section className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Binary className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                  32-Bit Common Prefix Visualizer
                </h3>
              </div>
              <div className="flex items-center gap-4 text-[11px] font-mono">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Common Bits ({result.summary.cidr}b)
                </span>
                <span className="flex items-center gap-1.5 text-zinc-500">
                  <span className="w-2 h-2 rounded-full bg-zinc-600" />
                  Host / Summarized ({32 - result.summary.cidr}b)
                </span>
              </div>
            </div>

            <div>
              {result.entries.map((entry, idx) => (
                <BinaryComparisonRow
                  key={`${entry.normalized}-${idx}`}
                  label={entry.normalized}
                  bits={entry.binary}
                  commonPrefix={result.summary.cidr}
                />
              ))}
              <BinaryComparisonRow
                label={`SUMMARY: ${result.summary.notation}`}
                bits={result.summary.binary}
                commonPrefix={result.summary.cidr}
                highlight
              />
            </div>
          </section>

          {/* 5. Auto CLI Config Generator */}
          <section className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                  Summary Route CLI Config
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center bg-[#09090c] border border-white/[0.08] rounded-lg px-2.5 py-1 text-xs font-mono">
                  <span className="text-zinc-500 mr-1.5">Next-Hop:</span>
                  <input
                    type="text"
                    value={nextHop}
                    onChange={(e) => setNextHop(e.target.value)}
                    className="w-28 bg-transparent text-zinc-200 focus:outline-none"
                  />
                </div>

                <div className="inline-flex p-0.5 rounded-lg bg-[#09090c] border border-white/[0.08]">
                  {[
                    { id: "mikrotik", label: "MikroTik ROS" },
                    { id: "cisco", label: "Cisco IOS" },
                  ].map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setCliVendor(v.id)}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                        cliVendor === v.id
                          ? "bg-zinc-100 text-zinc-950"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => handleCopy("cli", cliConfig)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition cursor-pointer"
                >
                  {copiedKey === "cli" ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Config</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <pre className="p-5 bg-[#09090c] font-mono text-xs text-zinc-300 overflow-x-auto leading-relaxed">
              <code>{cliConfig}</code>
            </pre>
          </section>
        </>
      )}
    </div>
  );
}
