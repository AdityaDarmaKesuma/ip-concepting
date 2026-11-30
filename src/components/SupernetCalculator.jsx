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
      className={`grid grid-cols-1 md:grid-cols-[185px_1fr] items-center gap-2 py-2.5 px-4 border-b border-[#232328] last:border-0 ${
        highlight ? "bg-[#F95700]/10" : "hover:bg-[#1E1E22]"
      }`}
    >
      <span
        className={`font-mono text-xs truncate ${
          highlight ? "text-[#F95700] font-bold" : "text-[#8E8E96]"
        }`}
      >
        {label}
      </span>

      <div className="font-mono text-[11px] sm:text-xs tracking-wider flex flex-wrap items-center gap-1">
        {[0, 8, 16, 24].map((startIdx, octetIdx) => (
          <div key={octetIdx} className="inline-flex items-center">
            <span className="bg-[#0B0B0D] border border-[#27272C] rounded-xs px-1.5 py-0.5">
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
                        isCommon ? "text-[#F95700] font-bold" : "text-[#5C5C64]"
                      }
                    >
                      {bit}
                    </span>
                  );
                })}
            </span>
            {octetIdx < 3 && <span className="text-[#3E3E46] ml-1">.</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SupernetCalculator({ onNotify }) {
  const [rawInput, setRawInput] = useState(PRESETS[0].value);
  const [cliVendor, setCliVendor] = useState("mikrotik");
  const [nextHop, setNextHop] = useState("10.0.0.1");
  const [copiedKey, setCopiedKey] = useState(null);

  const result = calculateSupernet(rawInput);

  const handleCopy = (key, text, label = "DATA") => {
    navigator.clipboard.writeText(String(text));
    setCopiedKey(key);
    onNotify?.(`COPIED ${label}`);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const cliConfig = result.valid
    ? generateSupernetCliConfig(result, cliVendor, nextHop)
    : "";

  return (
    <div className="space-y-5">
      {/* SECTION 01: INPUT CIDR LIST */}
      <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F95700] text-[#111113]">
              01
            </span>
            <GitMerge className="w-3.5 h-3.5 text-[#8E8E96]" />
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
              CIDR ROUTE SUMMARIZATION // INPUT
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73] mr-1">
              PRESETS
            </span>
            {PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => setRawInput(p.value)}
                className="px-2.5 py-1 rounded-sm font-mono text-[11px] bg-[#111113] text-[#9B9BA3] border border-[#2B2B31] hover:border-[#F95700] hover:text-[#ECE8E1] transition cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          <label className="block font-mono text-[11px] text-[#8E8E96]">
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
            className="w-full bg-[#0B0B0D] border border-[#2B2B31] focus:border-[#F95700] rounded-sm p-4 font-mono text-sm text-[#ECE8E1] placeholder:text-[#45454C] focus:outline-none leading-relaxed resize-y transition"
          />

          {result.invalidLines && result.invalidLines.length > 0 && (
            <div className="rounded-sm border border-[#6B4E16] bg-[#231D11] text-[#FCD34D] px-4 py-2.5 text-xs font-mono flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-[#F59E0B]" />
              <span>
                IGNORED LINES (INVALID FORMAT): {result.invalidLines.join(", ")}
              </span>
            </div>
          )}
        </div>
      </section>

      {!result.valid ? (
        <div className="rounded-sm border border-[#DC2626] bg-[#291314] text-[#FCA5A5] p-4 text-xs sm:text-sm font-mono">
          ERR // {result.error}
        </div>
      ) : (
        <>
          {/* SECTION 02: 1PX HAIRLINE SUMMARY MATRIX */}
          <section className="rounded-md border border-[#2B2B31] bg-[#2B2B31] overflow-hidden grid grid-cols-1 lg:grid-cols-6 gap-px">
            {/* Hero Summary Cell */}
            <div className="lg:col-span-4 bg-[#18181B] p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#27272C] text-[#D4D0C8]">
                    02
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] font-semibold text-[#8E8E96]">
                    SINGLE SUMMARY ROUTE
                  </span>
                </div>

                {result.isExactMatch ? (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded-sm bg-[#13261A] border border-[#22C55E]/40 text-[#4ADE80]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    EXACT MATCH (100%)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded-sm bg-[#231D11] border border-[#6B4E16] text-[#FCD34D]">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#F59E0B]" />
                    OVER-SUMMARIZED ({result.coveragePercent}%)
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-bold text-[#F95700] tracking-tight">
                    {result.summary.notation}
                  </p>
                  <p className="font-mono text-xs text-[#8E8E96] mt-1">
                    RANGE: {result.summary.network} – {result.summary.broadcast}{" "}
                    ({result.summary.totalIps.toLocaleString()} IP)
                  </p>
                </div>

                <button
                  onClick={() =>
                    handleCopy(
                      "summary",
                      result.summary.notation,
                      result.summary.notation,
                    )
                  }
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider px-3.5 py-2 rounded-sm bg-[#ECE8E1] text-[#111113] hover:bg-white transition cursor-pointer"
                >
                  {copiedKey === "summary" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#F95700]" />
                      <span>COPIED</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>COPY CIDR</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Route Reduction Cell */}
            <div className="lg:col-span-2 bg-[#141417] p-5 flex flex-col justify-between gap-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] font-semibold text-[#8E8E96]">
                REDUKSI ROUTE
              </span>
              <div>
                <p className="font-mono text-3xl font-bold text-[#ECE8E1]">
                  {result.inputCount} <span className="text-[#F95700]">→</span>{" "}
                  1
                </p>
                <p className="text-xs font-mono text-[#6C6C73] mt-1">
                  {result.summary.cidr} COMMON BITS / 32
                </p>
              </div>
              {result.hasOverlapOrDuplicate && (
                <span className="text-[10px] font-mono uppercase text-[#FCD34D] bg-[#231D11] border border-[#6B4E16] px-2.5 py-1 rounded-sm">
                  OVERLAP / DUPLICATE DETECTED
                </span>
              )}
            </div>

            {/* Mask & Wildcard Cells */}
            {[
              {
                key: "mask",
                code: "M1",
                label: "Summary Subnet Mask",
                sub: "Static route & OSPF area range",
                value: result.summary.subnetMask,
              },
              {
                key: "wildcard",
                code: "M2",
                label: "Summary Wildcard Mask",
                sub: "ACL & OSPF network statement",
                value: result.summary.wildcardMask,
              },
            ].map((item) => (
              <div
                key={item.key}
                className="lg:col-span-3 bg-[#18181B] hover:bg-[#1D1D21] p-4 sm:p-5 flex items-start justify-between gap-3 transition"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-[#6C6C73]">
                      {item.code}
                    </span>
                    <p className="font-mono text-[11px] uppercase tracking-[0.12em] font-semibold text-[#8E8E96]">
                      {item.label}
                    </p>
                  </div>
                  <p className="font-mono text-base sm:text-lg font-bold text-[#ECE8E1] mt-1.5">
                    {item.value}
                  </p>
                  <p className="text-[11px] text-[#6C6C73] mt-0.5">
                    {item.sub}
                  </p>
                </div>
                <button
                  onClick={() =>
                    handleCopy(item.key, item.value, item.label.toUpperCase())
                  }
                  className="p-2 rounded-sm bg-[#111113] border border-[#2B2B31] text-[#8E8E96] hover:text-[#ECE8E1] hover:border-[#F95700] transition shrink-0 cursor-pointer"
                  title="Copy"
                >
                  {copiedKey === item.key ? (
                    <Check className="w-3.5 h-3.5 text-[#F95700]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            ))}
          </section>

          {/* OVER-SUMMARIZED WARNING & ZERO-LEAK */}
          {!result.isExactMatch && (
            <section className="rounded-md bg-[#1C1810] border border-[#6B4E16] p-4 sm:p-5 space-y-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="font-mono text-xs sm:text-sm font-bold text-[#FCD34D] uppercase">
                    ROUTE LEAK WARNING // +{result.extraIps.toLocaleString()} IP
                    EKSTRA DI LUAR INPUT
                  </h3>
                  <p className="text-xs text-[#D4D0C8]/85 leading-relaxed">
                    Menggunakan 1 blok{" "}
                    <strong className="font-mono text-[#ECE8E1]">
                      {result.summary.notation}
                    </strong>{" "}
                    ikut merutekan blok tambahan berikut. Gunakan alternatif{" "}
                    <em>Zero-Leak</em> di kanan jika butuh presisi 100%.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div className="rounded-sm bg-[#0B0B0D] border border-[#6B4E16]/70 p-4 space-y-2.5">
                  <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#FCD34D]">
                    LEAKED BLOCKS ({result.extraBlocks.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.extraBlocks.map((b) => (
                      <span
                        key={`${b.network}/${b.cidr}`}
                        className="px-2.5 py-1 rounded-sm bg-[#231D11] border border-[#6B4E16] font-mono text-xs text-[#FCD34D]"
                      >
                        {b.network}/{b.cidr}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-sm bg-[#0B0B0D] border border-[#2B2B31] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#F95700] flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" />
                      ZERO-LEAK AGGREGATION (
                      {result.exactAggregatedRoutes.length} ROUTE)
                    </p>
                    <button
                      onClick={() =>
                        handleCopy(
                          "exact-agg",
                          result.exactAggregatedRoutes
                            .map((r) => `${r.network}/${r.cidr}`)
                            .join("\n"),
                          "ZERO-LEAK ROUTES",
                        )
                      }
                      className="text-[10px] font-mono uppercase text-[#8E8E96] hover:text-[#ECE8E1] cursor-pointer"
                    >
                      {copiedKey === "exact-agg" ? "COPIED!" : "COPY ALL"}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.exactAggregatedRoutes.map((r) => (
                      <span
                        key={`${r.network}/${r.cidr}`}
                        className="px-2.5 py-1 rounded-sm bg-[#18181B] border border-[#F95700]/40 font-mono text-xs text-[#ECE8E1]"
                      >
                        {r.network}/{r.cidr}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 03: 32-BIT COMMON PREFIX VISUALIZER */}
          <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
            <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#27272C] text-[#D4D0C8]">
                  03
                </span>
                <Binary className="w-3.5 h-3.5 text-[#F95700]" />
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
                  32-BIT COMMON PREFIX VISUALIZER
                </h3>
              </div>
              <div className="flex items-center gap-4 text-[11px] font-mono">
                <span className="flex items-center gap-1.5 text-[#F95700]">
                  <span className="w-2 h-2 bg-[#F95700]" />
                  COMMON ({result.summary.cidr}b)
                </span>
                <span className="flex items-center gap-1.5 text-[#6C6C73]">
                  <span className="w-2 h-2 bg-[#5C5C64]" />
                  SUMMARIZED ({32 - result.summary.cidr}b)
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

          {/* SECTION 04: CLI CONFIG GENERATOR */}
          <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
            <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#27272C] text-[#D4D0C8]">
                  04
                </span>
                <Terminal className="w-3.5 h-3.5 text-[#F95700]" />
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
                  SUMMARY ROUTE CLI CONFIG
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center bg-[#0B0B0D] border border-[#2B2B31] focus-within:border-[#F95700] rounded-sm px-2.5 py-1 text-xs font-mono transition">
                  <span className="text-[#6C6C73] mr-1.5 text-[10px] uppercase">
                    GW:
                  </span>
                  <input
                    type="text"
                    value={nextHop}
                    onChange={(e) => setNextHop(e.target.value)}
                    className="w-28 bg-transparent text-[#ECE8E1] focus:outline-none"
                  />
                </div>

                <div className="inline-flex p-0.5 rounded-sm bg-[#0B0B0D] border border-[#2B2B31]">
                  {[
                    { id: "mikrotik", label: "MikroTik ROS" },
                    { id: "cisco", label: "Cisco IOS" },
                  ].map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setCliVendor(v.id)}
                      className={`px-3 py-1 rounded-xs font-mono text-[11px] font-semibold transition cursor-pointer ${
                        cliVendor === v.id
                          ? "bg-[#F95700] text-[#111113]"
                          : "text-[#8E8E96] hover:text-[#ECE8E1]"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() =>
                    handleCopy(
                      "cli",
                      cliConfig,
                      `CLI ${cliVendor.toUpperCase()}`,
                    )
                  }
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-sm bg-[#ECE8E1] text-[#111113] hover:bg-white transition cursor-pointer"
                >
                  {copiedKey === "cli" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#F95700]" />
                      <span>COPIED</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>COPY CLI</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <pre className="p-4 sm:p-5 bg-[#0B0B0D] font-mono text-xs text-[#D4D0C8] overflow-x-auto leading-relaxed">
              <code>{cliConfig}</code>
            </pre>
          </section>
        </>
      )}
    </div>
  );
}
