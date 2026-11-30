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
  "bg-emerald-500",
  "bg-sky-500",
  "bg-violet-500",
  "bg-amber-400",
  "bg-pink-500",
  "bg-teal-400",
  "bg-orange-400",
  "bg-indigo-400",
];

export default function VlsmPlanner() {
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
  };

  const handleCopy = (key, text) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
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
  };

  const cliConfig = result.valid
    ? generateVlsmCliConfig(result, cliVendor)
    : "";

  return (
    <div className="space-y-6">
      {/* 1. Base Network & Daftar Kebutuhan Subnet */}
      <section className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] p-5 sm:p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              VLSM Base Network & Kebutuhan Host
            </h2>
          </div>

          <button
            onClick={resetExample}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100 bg-zinc-950 border border-white/[0.08] px-3 py-1.5 rounded-lg transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Contoh</span>
          </button>
        </div>

        {/* Input Base Network */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-3">
            <div>
              <label className="block text-[11px] font-mono text-zinc-500 mb-1.5">
                Base Network IPv4
              </label>
              <input
                type="text"
                value={baseIp}
                onChange={(e) => setBaseIp(e.target.value)}
                placeholder="192.168.0.0"
                className="w-full bg-[#09090c] border border-white/[0.09] rounded-xl px-4 py-3 font-mono text-base text-zinc-100 focus:outline-none focus:border-emerald-500/60"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-zinc-500 mb-1.5">
                Prefix (/0 – /30)
              </label>
              <div className="flex items-center bg-[#09090c] border border-white/[0.09] rounded-xl px-3.5 focus-within:border-emerald-500/60">
                <span className="font-mono text-zinc-500 text-lg">/</span>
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
                  className="w-full bg-transparent py-3 pl-2 font-mono text-base text-zinc-100 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-zinc-500 mr-1">
                Base Preset:
              </span>
              {BASE_PRESETS.map((p) => (
                <button
                  key={p}
                  onClick={() => setBaseCidr(p)}
                  className={`px-2.5 py-1 rounded-md font-mono text-xs border transition cursor-pointer ${
                    baseCidr === p
                      ? "bg-zinc-100 text-zinc-950 border-zinc-100 font-semibold"
                      : "bg-zinc-950 text-zinc-400 border-white/[0.07] hover:border-zinc-500 hover:text-zinc-200"
                  }`}
                >
                  /{p}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-zinc-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={allowP2P31}
                onChange={(e) => setAllowP2P31(e.target.checked)}
                className="rounded accent-emerald-500 cursor-pointer"
              />
              <span>Pakai /31 untuk 2 host (RFC 3021 P2P)</span>
            </label>
          </div>
        </div>

        {/* Daftar Kebutuhan Subnet */}
        <div className="space-y-3 pt-4 border-t border-white/[0.06]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-300">
              Daftar Departemen / VLAN ({subnets.length})
            </span>
            <span className="text-[11px] text-zinc-500">
              Otomatis diurutkan dari host terbesar → terkecil
            </span>
          </div>

          <div className="space-y-2.5">
            {subnets.map((sub, idx) => (
              <div
                key={sub.id}
                className="grid grid-cols-[1fr_110px_auto] sm:grid-cols-[1fr_160px_auto] gap-2.5 items-center"
              >
                <input
                  type="text"
                  value={sub.name}
                  onChange={(e) => updateSubnet(sub.id, "name", e.target.value)}
                  placeholder={`Nama Subnet ${idx + 1}`}
                  className="bg-[#09090c] border border-white/[0.08] rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/60"
                />
                <div className="flex items-center bg-[#09090c] border border-white/[0.08] rounded-xl px-3 focus-within:border-emerald-500/60">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={sub.hosts}
                    onChange={(e) =>
                      updateSubnet(sub.id, "hosts", e.target.value)
                    }
                    placeholder="Host"
                    className="w-full bg-transparent py-2.5 font-mono text-sm text-zinc-100 focus:outline-none"
                  />
                  <span className="text-[11px] text-zinc-500 font-mono pl-1">
                    host
                  </span>
                </div>
                <button
                  onClick={() => removeSubnet(sub.id)}
                  disabled={subnets.length <= 1}
                  className="p-2.5 rounded-xl bg-zinc-950 border border-white/[0.08] text-zinc-500 hover:text-rose-400 hover:border-rose-500/30 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                  title="Hapus subnet"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            onClick={addSubnet}
            className="inline-flex items-center gap-2 text-xs font-medium px-3.5 py-2 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Subnet</span>
          </button>
        </div>
      </section>

      {/* Validasi Error Base Network */}
      {!result.valid ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 text-rose-300 p-4 text-sm font-mono">
          {result.error}
        </div>
      ) : (
        <>
          {/* Alert Overflow jika kapasitas tidak cukup */}
          {result.hasOverflow && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 text-rose-200 p-4 flex items-start gap-3 text-xs sm:text-sm">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-rose-300">
                  Kapasitas Base Network Tidak Mencukupi!
                </p>
                <p className="text-rose-200/80 font-mono text-xs">
                  Total blok dibutuhkan:{" "}
                  <strong>
                    {result.totalRequiredBlockSpace.toLocaleString()} IP
                  </strong>
                  , sedangkan{" "}
                  <strong>
                    {result.baseNetwork}/{result.baseCidr}
                  </strong>{" "}
                  hanya menyediakan{" "}
                  <strong>{result.baseTotalIps.toLocaleString()} IP</strong>.
                  Perkecil angka prefix base (misal ke /
                  {Math.max(0, result.baseCidr - 1)}).
                </p>
              </div>
            </div>
          )}

          {/* 2. Ringkasan & Visual Bar Alokasi */}
          <section className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#09090c] border border-white/[0.07] p-4">
                <p className="text-[11px] font-mono uppercase text-zinc-500">
                  Base Network
                </p>
                <p className="font-mono text-lg font-bold text-zinc-100 mt-1">
                  {result.baseNetwork}/{result.baseCidr}
                </p>
                <p className="text-xs font-mono text-zinc-500 mt-0.5">
                  {result.baseTotalIps.toLocaleString()} total IP
                </p>
              </div>

              <div className="rounded-xl bg-[#09090c] border border-white/[0.07] p-4">
                <p className="text-[11px] font-mono uppercase text-zinc-500">
                  Teralokasi
                </p>
                <p className="font-mono text-lg font-bold text-emerald-400 mt-1">
                  {result.totalAllocatedIps.toLocaleString()} IP (
                  {result.utilizationPercent}%)
                </p>
                <p className="text-xs font-mono text-zinc-500 mt-0.5">
                  Efisiensi host: {result.hostEfficiencyPercent}% (
                  {result.totalRequestedHosts.toLocaleString()} req)
                </p>
              </div>

              <div className="rounded-xl bg-[#09090c] border border-white/[0.07] p-4">
                <p className="text-[11px] font-mono uppercase text-zinc-500">
                  Sisa Ruang (Free)
                </p>
                <p className="font-mono text-lg font-bold text-amber-400 mt-1">
                  {result.remainingIps.toLocaleString()} IP
                </p>
                <p className="text-xs font-mono text-zinc-500 mt-0.5">
                  {result.remainingBlocks.length} blok CIDR tersisa
                </p>
              </div>
            </div>

            {/* Visual Stacked Space Bar */}
            <div className="space-y-2">
              <div className="h-3 w-full rounded-full overflow-hidden bg-[#09090c] border border-white/[0.07] flex">
                {result.allocations
                  .filter((a) => !a.overflow)
                  .map((a, idx) => {
                    const width = (a.blockSize / result.baseTotalIps) * 100;
                    return (
                      <div
                        key={a.id}
                        style={{ width: `${width}%` }}
                        title={`${a.name}: ${a.network}/${a.prefix} (${a.blockSize} IP)`}
                        className={`${SEGMENT_COLORS[idx % SEGMENT_COLORS.length]} h-full border-r border-[#09090c] transition-all duration-300`}
                      />
                    );
                  })}
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-mono text-zinc-400">
                {result.allocations
                  .filter((a) => !a.overflow)
                  .map((a, idx) => (
                    <span
                      key={a.id}
                      className="inline-flex items-center gap-1.5"
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${SEGMENT_COLORS[idx % SEGMENT_COLORS.length]}`}
                      />
                      <span>
                        {a.name} (/{a.prefix})
                      </span>
                    </span>
                  ))}
                {result.remainingIps > 0 && !result.hasOverflow && (
                  <span className="inline-flex items-center gap-1.5 text-zinc-500">
                    <span className="w-2 h-2 rounded-full bg-zinc-700" />
                    <span>Unallocated ({result.remainingIps} IP)</span>
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* 3. Tabel Hasil Alokasi VLSM */}
          <section className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                  Tabel Alokasi Subnet (VLSM)
                </h3>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Bebas overlap — dihitung otomatis dari kebutuhan terbesar ke
                  terkecil
                </p>
              </div>

              <button
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-1.5 rounded-lg bg-zinc-100 text-zinc-950 hover:bg-white transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-white/[0.07] bg-[#09090c] text-[11px] font-mono uppercase text-zinc-500">
                    <th className="py-3 px-4">Subnet</th>
                    <th className="py-3 px-4">Req / Usable</th>
                    <th className="py-3 px-4">Network ID</th>
                    <th className="py-3 px-4">Usable Range</th>
                    <th className="py-3 px-4">Broadcast</th>
                    <th className="py-3 px-4">Subnet Mask</th>
                    <th className="py-3 px-4 text-right">Copy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] font-mono text-xs sm:text-[13px]">
                  {result.allocations.map((a, idx) => (
                    <tr
                      key={a.id}
                      className={
                        a.overflow
                          ? "bg-rose-950/20 text-rose-300"
                          : "hover:bg-white/[0.02] transition"
                      }
                    >
                      <td className="py-3.5 px-4 font-sans">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              a.overflow
                                ? "bg-rose-500"
                                : SEGMENT_COLORS[idx % SEGMENT_COLORS.length]
                            }`}
                          />
                          <span className="font-semibold text-zinc-100">
                            {a.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-zinc-300">
                        {a.hosts} /{" "}
                        <span className="text-emerald-400">
                          {a.usableHosts}
                        </span>
                        <span className="text-[10px] text-zinc-500 ml-1.5">
                          ({a.efficiency}%)
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-zinc-100">
                        {a.overflow ? (
                          <span className="text-rose-400">
                            OVERFLOW (/{a.prefix})
                          </span>
                        ) : (
                          `${a.network}/${a.prefix}`
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-zinc-300">
                        {a.overflow
                          ? "—"
                          : `${a.firstUsable} – ${a.lastUsable}`}
                      </td>
                      <td className="py-3.5 px-4 text-zinc-400">
                        {a.broadcast}
                      </td>
                      <td className="py-3.5 px-4 text-zinc-400">
                        {a.subnetMask}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {!a.overflow && (
                          <button
                            onClick={() =>
                              handleCopy(
                                `row-${a.id}`,
                                `${a.network}/${a.prefix}`,
                              )
                            }
                            className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-100 hover:bg-zinc-800 transition cursor-pointer"
                            title="Copy Network/CIDR"
                          >
                            {copiedKey === `row-${a.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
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

          {/* 4. Sisa Blok IP (Unallocated Space) */}
          {!result.hasOverflow && result.remainingBlocks.length > 0 && (
            <section className="rounded-2xl bg-zinc-900/50 border border-white/[0.08] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                  Sisa Blok Tersedia (Unallocated Space)
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {result.remainingBlocks.map((b) => (
                  <div
                    key={`${b.network}/${b.cidr}`}
                    className="rounded-xl bg-[#09090c] border border-white/[0.08] px-3.5 py-2 font-mono text-xs flex items-center gap-2.5"
                  >
                    <span className="text-amber-300 font-semibold">
                      {b.network}/{b.cidr}
                    </span>
                    <span className="text-zinc-500">
                      ({b.totalIps} IP · {b.usableHosts} usable)
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 5. Auto CLI Config Generator (MikroTik & Cisco IOS) */}
          <section className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                  Auto CLI Config Generator
                </h3>
              </div>

              <div className="flex items-center gap-2">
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
