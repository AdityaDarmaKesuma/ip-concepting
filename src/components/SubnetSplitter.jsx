import { useState, useEffect } from "react";
import {
  GitBranch,
  GitMerge,
  Scissors,
  Undo2,
  RotateCcw,
  Download,
  Copy,
  Check,
  Layers,
  Info,
} from "lucide-react";
import {
  createRootNode,
  createDefaultDemoTree,
  splitNodeById,
  joinNodeById,
  updateNodeLabelById,
  buildSplitterTable,
  generateSplitterCsv,
} from "../utils/splitter";
import { intToIp } from "../utils/ipv4";

const STORAGE_KEY = "ip-concepting-splitter-tree-v1";

const BASE_PRESETS = [
  { label: "10.10.10.0/24", ip: "10.10.10.0", cidr: 24 },
  { label: "192.168.0.0/24", ip: "192.168.0.0", cidr: 24 },
  { label: "172.16.0.0/22", ip: "172.16.0.0", cidr: 22 },
  { label: "10.0.0.0/16", ip: "10.0.0.0", cidr: 16 },
];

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

function loadSavedTree() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultDemoTree();
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.netInt === "number" &&
      typeof parsed.cidr === "number"
    ) {
      return parsed;
    }
    return createDefaultDemoTree();
  } catch {
    return createDefaultDemoTree();
  }
}

export default function SubnetSplitter({ onNotify }) {
  const [tree, setTree] = useState(loadSavedTree);
  const [history, setHistory] = useState([]);
  const [baseIpInput, setBaseIpInput] = useState(() =>
    intToIp(loadSavedTree().netInt),
  );
  const [baseCidrInput, setBaseCidrInput] = useState(
    () => loadSavedTree().cidr,
  );
  const [inputError, setInputError] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tree));
    } catch {
      // Abaikan jika storage diblokir browser
    }
  }, [tree]);

  const tableData = buildSplitterTable(tree);

  const commitTree = (nextTree) => {
    setHistory((prev) => [...prev.slice(-19), tree]);
    setTree(nextTree);
  };

  const handleApplyBase = (e) => {
    e?.preventDefault();
    const nextRoot = createRootNode(baseIpInput, baseCidrInput);
    if (!nextRoot) {
      setInputError("Masukkan IPv4 valid dengan prefix /0 sampai /31.");
      return;
    }
    setInputError(null);
    setBaseIpInput(intToIp(nextRoot.netInt));
    setBaseCidrInput(nextRoot.cidr);
    commitTree(nextRoot);
    onNotify?.(
      `Base network diatur ke ${intToIp(nextRoot.netInt)}/${nextRoot.cidr}`,
    );
  };

  const handlePresetClick = (preset) => {
    const nextRoot = createRootNode(preset.ip, preset.cidr);
    if (!nextRoot) return;
    setInputError(null);
    setBaseIpInput(preset.ip);
    setBaseCidrInput(preset.cidr);
    commitTree(nextRoot);
    onNotify?.(`Memuat blok ${preset.label}`);
  };

  const handleSplit = (nodeId) => {
    commitTree(splitNodeById(tree, nodeId));
  };

  const handleJoin = (nodeId, network, cidr) => {
    commitTree(joinNodeById(tree, nodeId));
    onNotify?.(`Digabungkan kembali ke ${network}/${cidr}`);
  };

  const handleLabelChange = (nodeId, label) => {
    setTree((prev) => updateNodeLabelById(prev, nodeId, label));
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setTree(previous);
    setBaseIpInput(intToIp(previous.netInt));
    setBaseCidrInput(previous.cidr);
    onNotify?.("Perubahan dibatalkan (Undo)");
  };

  const handleResetToSingleBlock = () => {
    const cleanRoot = createRootNode(intToIp(tree.netInt), tree.cidr);
    if (!cleanRoot) return;
    commitTree(cleanRoot);
    onNotify?.(
      `Reset ke 1 blok utuh ${intToIp(cleanRoot.netInt)}/${cleanRoot.cidr}`,
    );
  };

  const handleLoadDemo = () => {
    const demo = createDefaultDemoTree();
    setInputError(null);
    setBaseIpInput(intToIp(demo.netInt));
    setBaseCidrInput(demo.cidr);
    commitTree(demo);
    onNotify?.("Contoh pemecahan /24 dimuat");
  };

  const handleCopy = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    onNotify?.(`Copied: ${text}`);
    setTimeout(() => setCopiedId(null), 1400);
  };

  const handleExportCsv = () => {
    const csv = generateSplitterCsv(tableData);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `subnet-plan-${tableData.baseNetwork}-slash${tableData.baseCidr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify?.("File CSV berhasil diunduh");
  };

  return (
    <div className="space-y-6">
      {/* 1. Panel Kontrol Base Network */}
      <section className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] p-5 sm:p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-emerald-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Visual Subnet Splitter (Split & Join)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleUndo}
              disabled={history.length === 0}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-zinc-100 bg-zinc-950 border border-white/[0.08] px-3 py-1.5 rounded-lg disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
              title="Batalkan aksi terakhir"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>

            <button
              onClick={handleResetToSingleBlock}
              disabled={tableData.totalLeaves <= 1}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100 bg-zinc-950 border border-white/[0.08] px-3 py-1.5 rounded-lg disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Satukan Semua</span>
            </button>

            <button
              onClick={handleLoadDemo}
              className="inline-flex items-center gap-1.5 text-xs text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 px-3 py-1.5 rounded-lg transition cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Muat Contoh</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={handleApplyBase}
          className="grid grid-cols-1 sm:grid-cols-[1fr_130px_auto] gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] font-mono text-zinc-500 mb-1.5">
              Base Network IPv4
            </label>
            <input
              type="text"
              value={baseIpInput}
              onChange={(e) => setBaseIpInput(e.target.value)}
              placeholder="10.10.10.0"
              className="w-full bg-[#09090c] border border-white/[0.09] rounded-xl px-4 py-2.5 font-mono text-base text-zinc-100 focus:outline-none focus:border-emerald-500/60"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono text-zinc-500 mb-1.5">
              Prefix (/0–/31)
            </label>
            <div className="flex items-center bg-[#09090c] border border-white/[0.09] rounded-xl px-3.5 focus-within:border-emerald-500/60">
              <span className="font-mono text-zinc-500 text-lg">/</span>
              <input
                type="number"
                min="0"
                max="31"
                value={baseCidrInput}
                onChange={(e) => setBaseCidrInput(e.target.value)}
                className="w-full bg-transparent py-2.5 pl-2 font-mono text-base text-zinc-100 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-zinc-100 text-zinc-950 font-semibold text-sm hover:bg-white transition cursor-pointer"
          >
            Terapkan Base
          </button>
        </form>

        {inputError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 text-rose-300 px-4 py-2.5 text-xs font-mono">
            {inputError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/[0.06]">
          <span className="text-[11px] text-zinc-500 mr-1">Base Cepat:</span>
          {BASE_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => handlePresetClick(p)}
              className="px-2.5 py-1 rounded-md font-mono text-xs bg-zinc-950 text-zinc-400 border border-white/[0.08] hover:border-zinc-500 hover:text-zinc-200 transition cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </section>

      {/* 2. Ringkasan & Visual Peta Pembagian Ruang IP */}
      <section className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-[#09090c] border border-white/[0.07] p-4">
            <p className="text-[11px] font-mono uppercase text-zinc-500">
              Blok Induk Aktif
            </p>
            <p className="font-mono text-lg font-bold text-zinc-100 mt-1">
              {tableData.baseNetwork}/{tableData.baseCidr}
            </p>
            <p className="text-xs font-mono text-zinc-500 mt-0.5">
              {tableData.baseTotalIps.toLocaleString()} total IP
            </p>
          </div>

          <div className="rounded-xl bg-[#09090c] border border-white/[0.07] p-4">
            <p className="text-[11px] font-mono uppercase text-zinc-500">
              Jumlah Pecahan
            </p>
            <p className="font-mono text-lg font-bold text-emerald-400 mt-1">
              {tableData.totalLeaves} Subnet
            </p>
            <p className="text-xs font-mono text-zinc-500 mt-0.5">
              Kedalaman tree: {tableData.maxDepth} level
            </p>
          </div>

          <div className="rounded-xl bg-[#09090c] border border-white/[0.07] p-4">
            <p className="text-[11px] font-mono uppercase text-zinc-500">
              Total Usable Host
            </p>
            <p className="font-mono text-lg font-bold text-amber-400 mt-1">
              {tableData.totalUsableHosts.toLocaleString()} Host
            </p>
            <p className="text-xs font-mono text-zinc-500 mt-0.5">
              100% ruang terpetakan tanpa gap
            </p>
          </div>
        </div>

        {/* Stacked Space Visualizer */}
        <div className="space-y-2">
          <div className="h-3.5 w-full rounded-full overflow-hidden bg-[#09090c] border border-white/[0.08] flex">
            {tableData.rows.map((row, idx) => {
              const width = (row.totalAddresses / tableData.baseTotalIps) * 100;
              return (
                <div
                  key={row.id}
                  style={{ width: `${width}%` }}
                  title={`${row.network}/${row.cidr}${row.label ? ` (${row.label})` : ""} — ${row.usableHosts} usable`}
                  className={`${SEGMENT_COLORS[idx % SEGMENT_COLORS.length]} h-full border-r border-[#09090c] last:border-r-0 transition-all duration-300`}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-mono text-zinc-400">
            {tableData.rows.map((row, idx) => (
              <span key={row.id} className="inline-flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${SEGMENT_COLORS[idx % SEGMENT_COLORS.length]}`}
                />
                <span>
                  {row.network}/{row.cidr}
                </span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Tabel Interaktif Split & Visual Join Tree */}
      <section className="rounded-2xl bg-zinc-900/60 border border-white/[0.08] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
              Peta Subnet Interaktif
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Klik <strong className="text-zinc-300">Split</strong> untuk
              memecah blok jadi 2, atau klik blok di kolom{" "}
              <strong className="text-zinc-300">Join</strong> kanan untuk
              menggabungkannya lagi.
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
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#09090c] text-[11px] font-mono uppercase text-zinc-500">
                <th className="py-3 px-4">Subnet / CIDR</th>
                <th className="py-3 px-4">Label / VLAN</th>
                <th className="py-3 px-4">Usable Range</th>
                <th className="py-3 px-4">Broadcast</th>
                <th className="py-3 px-4 text-right">Usable</th>
                <th className="py-3 px-3 text-center">Split</th>
                {tableData.maxDepth > 0 && (
                  <th
                    colSpan={tableData.maxDepth}
                    className="py-3 px-3 text-center border-l border-white/[0.07]"
                  >
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <GitMerge className="w-3.5 h-3.5" />
                      <span>Join Tree</span>
                    </span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] font-mono text-xs">
              {tableData.rows.map((row, idx) => (
                <tr key={row.id} className="hover:bg-white/[0.02] transition">
                  {/* Subnet / CIDR + Copy */}
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          SEGMENT_COLORS[idx % SEGMENT_COLORS.length]
                        }`}
                      />
                      <span className="font-semibold text-zinc-100 text-[13px]">
                        {row.network}/{row.cidr}
                      </span>
                      <button
                        onClick={() =>
                          handleCopy(row.id, `${row.network}/${row.cidr}`)
                        }
                        className="p-1 rounded text-zinc-600 hover:text-zinc-200 hover:bg-zinc-800 transition cursor-pointer"
                        title="Copy Subnet/CIDR"
                      >
                        {copiedId === row.id ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                    <p className="text-[10px] text-zinc-500 pl-4 mt-0.5">
                      {row.subnetMask}
                    </p>
                  </td>

                  {/* Editable Label / VLAN */}
                  <td className="py-3 px-4 font-sans min-w-[170px]">
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) =>
                        handleLabelChange(row.id, e.target.value)
                      }
                      placeholder="Tambah catatan VLAN..."
                      className="w-full bg-[#09090c]/80 border border-white/[0.07] focus:border-emerald-500/50 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none transition"
                    />
                  </td>

                  {/* Usable Range */}
                  <td className="py-3 px-4 text-zinc-300 whitespace-nowrap">
                    {row.firstUsable} – {row.lastUsable}
                  </td>

                  {/* Broadcast */}
                  <td className="py-3 px-4 text-zinc-400 whitespace-nowrap">
                    {row.broadcast}
                  </td>

                  {/* Usable Hosts */}
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <span className="font-semibold text-emerald-400">
                      {row.usableHosts.toLocaleString()}
                    </span>
                    <span className="block text-[10px] text-zinc-500">
                      / {row.totalAddresses.toLocaleString()} IP
                    </span>
                  </td>

                  {/* Tombol Split */}
                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    <button
                      onClick={() => handleSplit(row.id)}
                      disabled={row.cidr >= 32}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 disabled:opacity-25 disabled:cursor-not-allowed transition cursor-pointer"
                      title={
                        row.cidr >= 32
                          ? "Prefix /32 tidak bisa dipecah lagi"
                          : `Pecah menjadi dua /${row.cidr + 1}`
                      }
                    >
                      <Scissors className="w-3 h-3" />
                      <span>/{Math.min(32, row.cidr + 1)}</span>
                    </button>
                  </td>

                  {/* Kolom Visual Join Tree */}
                  {row.joinCells.map((cell) => {
                    if (cell.type === "empty") {
                      return (
                        <td
                          key={`empty-${row.id}-${cell.depth}`}
                          className="border-l border-white/[0.05] bg-[#070709]/40 w-11"
                        />
                      );
                    }

                    return (
                      <td
                        key={`join-${cell.nodeId}`}
                        rowSpan={cell.rowSpan}
                        onClick={() =>
                          handleJoin(cell.nodeId, cell.network, cell.cidr)
                        }
                        title={`Klik untuk gabungkan kembali menjadi ${cell.network}/${cell.cidr}`}
                        className="border-l border-white/[0.08] bg-zinc-950/80 hover:bg-amber-500/15 text-zinc-400 hover:text-amber-300 text-center align-middle cursor-pointer transition select-none w-11 px-1.5 group"
                      >
                        <div className="flex flex-col items-center justify-center gap-1">
                          <span className="font-mono text-[11px] font-semibold">
                            /{cell.cidr}
                          </span>
                          <span className="text-[9px] uppercase tracking-wider text-zinc-600 group-hover:text-amber-400 transition">
                            join
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Info Singkat */}
      <div className="flex items-start gap-2.5 text-xs text-zinc-400 bg-zinc-900/40 border border-white/[0.06] px-4 py-3 rounded-xl">
        <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Rancangan subnet dan catatan VLAN kamu otomatis tersimpan di browser
          ini. Jika salah menggabungkan blok di kolom{" "}
          <strong className="text-zinc-200">Join Tree</strong>, cukup klik
          tombol <strong className="text-zinc-200">Undo</strong> di bagian atas.
        </p>
      </div>
    </div>
  );
}
