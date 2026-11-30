import { useState } from "react";
import {
  Plus,
  Trash2,
  Download,
  Copy,
  Check,
  AlertTriangle,
  Layers,
  Terminal,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";
import {
  calculateVlsm,
  generateVlsmCsv,
  generateVlsmCliConfig,
} from "../utils/vlsm";

const DEFAULT_SUBNETS = [
  { id: 1, name: "IT", hosts: 200 },
  { id: 2, name: "Finance", hosts: 100 },
  { id: 3, name: "PMO", hosts: 50 },
  { id: 4, name: "HR", hosts: 15 },
];

const BASE_PRESETS = [16, 20, 22, 23, 24, 25, 26];

const SEGMENT_COLORS = [
  "bg-[#F95700]",
  "bg-[#ECE8E1]",
  "bg-[#3B82F6]",
  "bg-[#EAB308]",
  "bg-[#A855F7]",
  "bg-[#06B6D4]",
  "bg-[#F43F5E]",
  "bg-[#71717A]",
];

export default function VlsmPlanner({ onNotify }) {
  const [baseIp, setBaseIp] = useState("192.168.0.0");
  const [baseCidr, setBaseCidr] = useState(23);
  const [subnets, setSubnets] = useState(DEFAULT_SUBNETS);
  const [allowP2P31, setAllowP2P31] = useState(false);
  const [cliVendor, setCliVendor] = useState("mikrotik");
  const [copiedKey, setCopiedKey] = useState(null);

  const result = calculateVlsm(baseIp, baseCidr, subnets, allowP2P31);

  const addSubnet = () => {
    const nextId =
      subnets.length > 0 ? Math.max(...subnets.map((s) => s.id)) + 1 : 1;
    setSubnets([
      ...subnets,
      { id: nextId, name: `Subnet ${nextId}`, hosts: 10 },
    ]);
  };

  const updateSubnet = (id, field, value) => {
    setSubnets(
      subnets.map((s) =>
        s.id === id
          ? {
              ...s,
              [field]: field === "hosts" ? value.replace(/[^\d]/g, "") : value,
            }
          : s,
      ),
    );
  };

  const removeSubnet = (id) => {
    setSubnets(subnets.filter((s) => s.id !== id));
  };

  const resetExample = () => {
    setBaseIp("192.168.0.0");
    setBaseCidr(23);
    setSubnets(DEFAULT_SUBNETS);
    setAllowP2P31(false);
    onNotify?.("CONTOH VLSM DI-RESET");
  };

  const handleCopy = (key, text, label = "DATA") => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    onNotify?.(`COPIED ${label}`);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleExportCsv = () => {
    if (!result.valid) return;
    const csv = generateVlsmCsv(result);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `vlsm-${result.baseNetwork}-slash${result.baseCidr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify?.("CSV VLSM BERHASIL DIUNDUH");
  };

  const cliConfig = result.valid
    ? generateVlsmCliConfig(result, cliVendor)
    : "";

  return (
    <div className="space-y-5">
      {/* SECTION 01: BASE NETWORK & SUBNET REQUIREMENTS */}
      <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F95700] text-[#111113]">
              01
            </span>
            <Layers className="w-3.5 h-3.5 text-[#8E8E96]" />
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
              VLSM BASE NETWORK & HOST REQUIREMENTS
            </h2>
          </div>

          <button
            onClick={resetExample}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#8E8E96] hover:text-[#ECE8E1] bg-[#111113] border border-[#2B2B31] hover:border-[#F95700] px-3 py-1 rounded-sm transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>RESET</span>
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {/* Base Network Input */}
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-3">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#6C6C73] mb-1.5">
                  BASE NETWORK IPv4
                </label>
                <input
                  type="text"
                  value={baseIp}
                  onChange={(e) => setBaseIp(e.target.value)}
                  placeholder="192.168.0.0"
                  className="w-full bg-[#0B0B0D] border border-[#2B2B31] focus:border-[#F95700] rounded-sm px-4 py-2.5 font-mono text-base font-semibold text-[#ECE8E1] focus:outline-none transition"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#6C6C73] mb-1.5">
                  PREFIX (/0 – /30)
                </label>
                <div className="flex items-center bg-[#0B0B0D] border border-[#2B2B31] focus-within:border-[#F95700] rounded-sm px-3.5 transition">
                  <span className="font-mono text-[#F95700] font-bold text-lg">
                    /
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={baseCidr}
                    onChange={(e) =>
                      setBaseCidr(
                        Math.min(30, Math.max(0, Number(e.target.value))),
                      )
                    }
                    className="w-full bg-transparent py-2.5 pl-2 font-mono text-base font-bold text-[#ECE8E1] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#6C6C73] mr-1">
                  PRESETS
                </span>
                {BASE_PRESETS.map((p) => (
                  <button
                    key={p}
                    onClick={() => setBaseCidr(p)}
                    className={`px-2.5 py-1 rounded-sm font-mono text-xs border transition cursor-pointer ${
                      baseCidr === p
                        ? "bg-[#F95700] text-[#111113] border-[#F95700] font-bold"
                        : "bg-[#111113] text-[#9B9BA3] border-[#2B2B31] hover:border-[#52525B] hover:text-[#ECE8E1]"
                    }`}
                  >
                    /{p}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-2 font-mono text-[11px] text-[#8E8E96] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allowP2P31}
                  onChange={(e) => setAllowP2P31(e.target.checked)}
                  className="accent-[#F95700] cursor-pointer"
                />
                <span>Gunakan /31 untuk 2 host (RFC 3021)</span>
              </label>
            </div>
          </div>

          {/* Daftar Departemen / VLAN */}
          <div className="space-y-3 pt-4 border-t border-[#242429]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[#D4D0C8]">
                DAFTAR SUBNET / VLAN ({subnets.length})
              </span>
              <span className="font-mono text-[10px] text-[#6C6C73]">
                AUTO-SORT: HOST TERBESAR → TERKECIL
              </span>
            </div>

            <div className="space-y-2">
              {subnets.map((sub, idx) => (
                <div
                  key={sub.id}
                  className="grid grid-cols-[1fr_115px_auto] sm:grid-cols-[1fr_165px_auto] gap-2 items-center"
                >
                  <input
                    type="text"
                    value={sub.name}
                    onChange={(e) =>
                      updateSubnet(sub.id, "name", e.target.value)
                    }
                    placeholder={`Nama Subnet ${idx + 1}`}
                    className="bg-[#0B0B0D] border border-[#2B2B31] focus:border-[#F95700] rounded-sm px-3.5 py-2 text-sm text-[#ECE8E1] placeholder:text-[#45454C] focus:outline-none transition"
                  />
                  <div className="flex items-center bg-[#0B0B0D] border border-[#2B2B31] focus-within:border-[#F95700] rounded-sm px-3 transition">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={sub.hosts}
                      onChange={(e) =>
                        updateSubnet(sub.id, "hosts", e.target.value)
                      }
                      placeholder="Host"
                      className="w-full bg-transparent py-2 font-mono text-sm font-semibold text-[#ECE8E1] focus:outline-none"
                    />
                    <span className="text-[10px] text-[#6C6C73] font-mono uppercase pl-1">
                      host
                    </span>
                  </div>
                  <button
                    onClick={() => removeSubnet(sub.id)}
                    disabled={subnets.length <= 1}
                    className="p-2 rounded-sm bg-[#111113] border border-[#2B2B31] text-[#6C6C73] hover:text-[#FCA5A5] hover:border-[#DC2626] disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                    title="Hapus subnet"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={addSubnet}
              className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider px-3.5 py-2 rounded-sm bg-[#F95700]/15 text-[#F95700] border border-[#F95700]/40 hover:bg-[#F95700] hover:text-[#111113] transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Subnet</span>
            </button>
          </div>
        </div>
      </section>

      {!result.valid ? (
        <div className="rounded-sm border border-[#DC2626] bg-[#291314] text-[#FCA5A5] p-4 text-xs sm:text-sm font-mono">
          ERR // {result.error}
        </div>
      ) : (
        <>
          {/* Alert Overflow */}
          {result.hasOverflow && (
            <div className="rounded-sm border border-[#DC2626] bg-[#291314] text-[#FECACA] p-4 flex items-start gap-3 text-xs sm:text-sm">
              <AlertTriangle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-mono font-bold uppercase text-[#FCA5A5]">
                  OVERFLOW // KAPASITAS BASE NETWORK TIDAK MENCUKUPI
                </p>
                <p className="text-[#FECACA]/85 font-mono text-xs">
                  Total dibutuhkan:{" "}
                  <strong>
                    {result.totalRequiredBlockSpace.toLocaleString()} IP
                  </strong>
                  , sedangkan{" "}
                  <strong>
                    {result.baseNetwork}/{result.baseCidr}
                  </strong>{" "}
                  hanya menyediakan{" "}
                  <strong>{result.baseTotalIps.toLocaleString()} IP</strong>.
                  Perkecil angka prefix base ke /
                  {Math.max(0, result.baseCidr - 1)}.
                </p>
              </div>
            </div>
          )}

          {/* SECTION 02: 1PX HAIRLINE METRICS & SPACE BAR */}
          <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-[#2B2B31] border-b border-[#2B2B31]">
              <div className="bg-[#18181B] p-4 sm:p-5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73]">
                  BASE NETWORK
                </p>
                <p className="font-mono text-xl font-bold text-[#ECE8E1] mt-1">
                  {result.baseNetwork}/{result.baseCidr}
                </p>
                <p className="text-xs font-mono text-[#8E8E96] mt-0.5">
                  {result.baseTotalIps.toLocaleString()} total IP
                </p>
              </div>

              <div className="bg-[#18181B] p-4 sm:p-5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73]">
                  TERALOKASI
                </p>
                <p className="font-mono text-xl font-bold text-[#F95700] mt-1">
                  {result.totalAllocatedIps.toLocaleString()} IP (
                  {result.utilizationPercent}%)
                </p>
                <p className="text-xs font-mono text-[#8E8E96] mt-0.5">
                  Efisiensi host: {result.hostEfficiencyPercent}% (
                  {result.totalRequestedHosts.toLocaleString()} req)
                </p>
              </div>

              <div className="bg-[#18181B] p-4 sm:p-5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73]">
                  SISA RUANG (FREE)
                </p>
                <p className="font-mono text-xl font-bold text-[#FCD34D] mt-1">
                  {result.remainingIps.toLocaleString()} IP
                </p>
                <p className="text-xs font-mono text-[#8E8E96] mt-0.5">
                  {result.remainingBlocks.length} blok CIDR tersisa
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-2.5 bg-[#141417]">
              <div className="h-3 w-full rounded-xs overflow-hidden bg-[#0B0B0D] border border-[#2B2B31] flex">
                {result.allocations
                  .filter((a) => !a.overflow)
                  .map((a, idx) => {
                    const width = (a.blockSize / result.baseTotalIps) * 100;
                    return (
                      <div
                        key={a.id}
                        style={{ width: `${width}%` }}
                        title={`${a.name}: ${a.network}/${a.prefix} (${a.blockSize} IP)`}
                        className={`${SEGMENT_COLORS[idx % SEGMENT_COLORS.length]} h-full border-r border-[#0B0B0D] transition-all duration-200`}
                      />
                    );
                  })}
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-mono text-[#9B9BA3]">
                {result.allocations
                  .filter((a) => !a.overflow)
                  .map((a, idx) => (
                    <span
                      key={a.id}
                      className="inline-flex items-center gap-1.5"
                    >
                      <span
                        className={`w-2 h-2 ${SEGMENT_COLORS[idx % SEGMENT_COLORS.length]}`}
                      />
                      <span>
                        {a.name} (/{a.prefix})
                      </span>
                    </span>
                  ))}
                {result.remainingIps > 0 && !result.hasOverflow && (
                  <span className="inline-flex items-center gap-1.5 text-[#6C6C73]">
                    <span className="w-2 h-2 bg-[#2B2B31]" />
                    <span>UNALLOCATED ({result.remainingIps} IP)</span>
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* SECTION 03: TABEL ALOKASI VLSM */}
          <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
            <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#27272C] text-[#D4D0C8]">
                  02
                </span>
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
                  TABEL ALOKASI SUBNET (ZERO OVERLAP)
                </h3>
              </div>

              <button
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-sm bg-[#ECE8E1] text-[#111113] hover:bg-white transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>EXPORT CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-[#2B2B31] bg-[#0B0B0D] text-[10px] font-mono uppercase tracking-wider text-[#7A7A82]">
                    <th className="py-3 px-4">Subnet</th>
                    <th className="py-3 px-4">Req / Usable</th>
                    <th className="py-3 px-4">Network ID</th>
                    <th className="py-3 px-4">Usable Range</th>
                    <th className="py-3 px-4">Broadcast</th>
                    <th className="py-3 px-4">Subnet Mask</th>
                    <th className="py-3 px-4 text-right">Copy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232328] font-mono text-xs sm:text-[13px]">
                  {result.allocations.map((a, idx) => (
                    <tr
                      key={a.id}
                      className={
                        a.overflow
                          ? "bg-[#291314]/60 text-[#FCA5A5]"
                          : "hover:bg-[#1E1E22] transition"
                      }
                    >
                      <td className="py-3 px-4 font-sans">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 shrink-0 ${
                              a.overflow
                                ? "bg-[#EF4444]"
                                : SEGMENT_COLORS[idx % SEGMENT_COLORS.length]
                            }`}
                          />
                          <span className="font-semibold text-[#ECE8E1]">
                            {a.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#D4D0C8]">
                        {a.hosts} /{" "}
                        <span className="text-[#F95700] font-semibold">
                          {a.usableHosts}
                        </span>
                        <span className="text-[10px] text-[#6C6C73] ml-1.5">
                          ({a.efficiency}%)
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#ECE8E1]">
                        {a.overflow ? (
                          <span className="text-[#EF4444]">
                            OVERFLOW (/{a.prefix})
                          </span>
                        ) : (
                          `${a.network}/${a.prefix}`
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#D4D0C8]">
                        {a.overflow
                          ? "—"
                          : `${a.firstUsable} – ${a.lastUsable}`}
                      </td>
                      <td className="py-3 px-4 text-[#8E8E96]">
                        {a.broadcast}
                      </td>
                      <td className="py-3 px-4 text-[#8E8E96]">
                        {a.subnetMask}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!a.overflow && (
                          <button
                            onClick={() =>
                              handleCopy(
                                `row-${a.id}`,
                                `${a.network}/${a.prefix}`,
                                `${a.network}/${a.prefix}`,
                              )
                            }
                            className="p-1.5 rounded-sm bg-[#111113] border border-[#2B2B31] text-[#8E8E96] hover:text-[#ECE8E1] hover:border-[#F95700] transition cursor-pointer"
                            title="Copy Network/CIDR"
                          >
                            {copiedKey === `row-${a.id}` ? (
                              <Check className="w-3.5 h-3.5 text-[#F95700]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* SECTION 04: SISA BLOK IP */}
          {!result.hasOverflow && result.remainingBlocks.length > 0 && (
            <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
              <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex items-center gap-2.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FCD34D]" />
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
                  UNALLOCATED SPACE // SISA BLOK TERSEDIA
                </h3>
              </div>
              <div className="p-4 flex flex-wrap gap-2">
                {result.remainingBlocks.map((b) => (
                  <div
                    key={`${b.network}/${b.cidr}`}
                    className="rounded-sm bg-[#0B0B0D] border border-[#2B2B31] px-3 py-2 font-mono text-xs flex items-center gap-2.5"
                  >
                    <span className="text-[#FCD34D] font-bold">
                      {b.network}/{b.cidr}
                    </span>
                    <span className="text-[#6C6C73]">
                      ({b.totalIps} IP · {b.usableHosts} usable)
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* SECTION 05: AUTO CLI CONFIG GENERATOR */}
          <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
            <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#27272C] text-[#D4D0C8]">
                  03
                </span>
                <Terminal className="w-3.5 h-3.5 text-[#F95700]" />
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
                  AUTO CLI CONFIG GENERATOR
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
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
