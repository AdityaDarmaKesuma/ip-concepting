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
  "bg-[#F95700]",
  "bg-[#ECE8E1]",
  "bg-[#3B82F6]",
  "bg-[#EAB308]",
  "bg-[#A855F7]",
  "bg-[#06B6D4]",
  "bg-[#F43F5E]",
  "bg-[#71717A]",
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
    onNotify?.(`BASE DIATUR KE ${intToIp(nextRoot.netInt)}/${nextRoot.cidr}`);
  };

  const handlePresetClick = (preset) => {
    const nextRoot = createRootNode(preset.ip, preset.cidr);
    if (!nextRoot) return;
    setInputError(null);
    setBaseIpInput(preset.ip);
    setBaseCidrInput(preset.cidr);
    commitTree(nextRoot);
    onNotify?.(`MEMUAT BLOK ${preset.label}`);
  };

  const handleSplit = (nodeId) => {
    commitTree(splitNodeById(tree, nodeId));
  };

  const handleJoin = (nodeId, network, cidr) => {
    commitTree(joinNodeById(tree, nodeId));
    onNotify?.(`JOIN KE ${network}/${cidr}`);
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
    onNotify?.("PERUBAHAN DIBATALKAN (UNDO)");
  };

  const handleResetToSingleBlock = () => {
    const cleanRoot = createRootNode(intToIp(tree.netInt), tree.cidr);
    if (!cleanRoot) return;
    commitTree(cleanRoot);
    onNotify?.(`RESET KE ${intToIp(cleanRoot.netInt)}/${cleanRoot.cidr}`);
  };

  const handleLoadDemo = () => {
    const demo = createDefaultDemoTree();
    setInputError(null);
    setBaseIpInput(intToIp(demo.netInt));
    setBaseCidrInput(demo.cidr);
    commitTree(demo);
    onNotify?.("CONTOH PEMECAHAN /24 DIMUAT");
  };

  const handleCopy = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    onNotify?.(`COPIED: ${text}`);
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
    onNotify?.("CSV SUBNET PLAN BERHASIL DIUNDUH");
  };

  return (
    <div className="space-y-5">
      {/* SECTION 01: BASE NETWORK CONTROLS */}
      <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F95700] text-[#111113]">
              01
            </span>
            <GitBranch className="w-3.5 h-3.5 text-[#8E8E96]" />
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
              VISUAL SUBNET SPLITTER // BASE CONTROL
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={handleUndo}
              disabled={history.length === 0}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#D4D0C8] hover:text-[#ECE8E1] bg-[#111113] border border-[#2B2B31] hover:border-[#F95700] px-2.5 py-1 rounded-sm disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
              title="Batalkan aksi terakhir"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>UNDO</span>
            </button>

            <button
              onClick={handleResetToSingleBlock}
              disabled={tableData.totalLeaves <= 1}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#8E8E96] hover:text-[#ECE8E1] bg-[#111113] border border-[#2B2B31] hover:border-[#F95700] px-2.5 py-1 rounded-sm disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>JOIN ALL</span>
            </button>

            <button
              onClick={handleLoadDemo}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#F95700] bg-[#F95700]/10 hover:bg-[#F95700] hover:text-[#111113] border border-[#F95700]/40 px-2.5 py-1 rounded-sm transition cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>DEMO</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <form
            onSubmit={handleApplyBase}
            className="grid grid-cols-1 sm:grid-cols-[1fr_130px_auto] gap-3 items-end"
          >
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#6C6C73] mb-1.5">
                BASE NETWORK IPv4
              </label>
              <input
                type="text"
                value={baseIpInput}
                onChange={(e) => setBaseIpInput(e.target.value)}
                placeholder="10.10.10.0"
                className="w-full bg-[#0B0B0D] border border-[#2B2B31] focus:border-[#F95700] rounded-sm px-4 py-2.5 font-mono text-base font-semibold text-[#ECE8E1] focus:outline-none transition"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#6C6C73] mb-1.5">
                PREFIX (/0–/31)
              </label>
              <div className="flex items-center bg-[#0B0B0D] border border-[#2B2B31] focus-within:border-[#F95700] rounded-sm px-3.5 transition">
                <span className="font-mono text-[#F95700] font-bold text-lg">
                  /
                </span>
                <input
                  type="number"
                  min="0"
                  max="31"
                  value={baseCidrInput}
                  onChange={(e) => setBaseCidrInput(e.target.value)}
                  className="w-full bg-transparent py-2.5 pl-2 font-mono text-base font-bold text-[#ECE8E1] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-sm bg-[#ECE8E1] text-[#111113] font-mono text-xs font-bold uppercase tracking-wider hover:bg-white active:translate-y-px transition cursor-pointer"
            >
              TERAPKAN BASE
            </button>
          </form>

          {inputError && (
            <div className="rounded-sm border border-[#DC2626] bg-[#291314] text-[#FCA5A5] px-4 py-2.5 text-xs font-mono">
              ERR // {inputError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-[#242429]">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#6C6C73] mr-1">
              PRESETS
            </span>
            {BASE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => handlePresetClick(p)}
                className="px-2.5 py-1 rounded-sm font-mono text-xs bg-[#111113] text-[#9B9BA3] border border-[#2B2B31] hover:border-[#F95700] hover:text-[#ECE8E1] transition cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 02: 1PX HAIRLINE SUMMARY & SPACE BAR */}
      <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-[#2B2B31] border-b border-[#2B2B31]">
          <div className="bg-[#18181B] p-4 sm:p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73]">
              BLOK INDUK AKTIF
            </p>
            <p className="font-mono text-xl font-bold text-[#ECE8E1] mt-1">
              {tableData.baseNetwork}/{tableData.baseCidr}
            </p>
            <p className="text-xs font-mono text-[#8E8E96] mt-0.5">
              {tableData.baseTotalIps.toLocaleString()} total IP
            </p>
          </div>

          <div className="bg-[#18181B] p-4 sm:p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73]">
              JUMLAH PECAHAN
            </p>
            <p className="font-mono text-xl font-bold text-[#F95700] mt-1">
              {tableData.totalLeaves} SUBNET
            </p>
            <p className="text-xs font-mono text-[#8E8E96] mt-0.5">
              Tree depth: {tableData.maxDepth} level
            </p>
          </div>

          <div className="bg-[#18181B] p-4 sm:p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73]">
              TOTAL USABLE HOST
            </p>
            <p className="font-mono text-xl font-bold text-[#FCD34D] mt-1">
              {tableData.totalUsableHosts.toLocaleString()} HOST
            </p>
            <p className="text-xs font-mono text-[#8E8E96] mt-0.5">
              100% ruang terpetakan tanpa gap
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-2.5 bg-[#141417]">
          <div className="h-3 w-full rounded-xs overflow-hidden bg-[#0B0B0D] border border-[#2B2B31] flex">
            {tableData.rows.map((row, idx) => {
              const width = (row.totalAddresses / tableData.baseTotalIps) * 100;
              return (
                <div
                  key={row.id}
                  style={{ width: `${width}%` }}
                  title={`${row.network}/${row.cidr}${row.label ? ` (${row.label})` : ""} — ${row.usableHosts} usable`}
                  className={`${SEGMENT_COLORS[idx % SEGMENT_COLORS.length]} h-full border-r border-[#0B0B0D] last:border-r-0 transition-all duration-200`}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-mono text-[#9B9BA3]">
            {tableData.rows.map((row, idx) => (
              <span key={row.id} className="inline-flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 ${SEGMENT_COLORS[idx % SEGMENT_COLORS.length]}`}
                />
                <span>
                  {row.network}/{row.cidr}
                </span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 03: INTERACTIVE SPLIT & JOIN TREE TABLE */}
      <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#27272C] text-[#D4D0C8]">
              02
            </span>
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
              PETA SUBNET INTERAKTIF (SPLIT & JOIN TREE)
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
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[#2B2B31] bg-[#0B0B0D] text-[10px] font-mono uppercase tracking-wider text-[#7A7A82]">
                <th className="py-3 px-4">Subnet / CIDR</th>
                <th className="py-3 px-4">Label / VLAN</th>
                <th className="py-3 px-4">Usable Range</th>
                <th className="py-3 px-4">Broadcast</th>
                <th className="py-3 px-4 text-right">Usable</th>
                <th className="py-3 px-3 text-center">Split</th>
                {tableData.maxDepth > 0 && (
                  <th
                    colSpan={tableData.maxDepth}
                    className="py-3 px-3 text-center border-l border-[#2B2B31]"
                  >
                    <span className="inline-flex items-center gap-1 text-[#F95700]">
                      <GitMerge className="w-3.5 h-3.5" />
                      <span>JOIN TREE</span>
                    </span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#232328] font-mono text-xs">
              {tableData.rows.map((row, idx) => (
                <tr key={row.id} className="hover:bg-[#1E1E22] transition">
                  {/* Subnet / CIDR */}
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 shrink-0 ${
                          SEGMENT_COLORS[idx % SEGMENT_COLORS.length]
                        }`}
                      />
                      <span className="font-bold text-[#ECE8E1] text-[13px]">
                        {row.network}/{row.cidr}
                      </span>
                      <button
                        onClick={() =>
                          handleCopy(row.id, `${row.network}/${row.cidr}`)
                        }
                        className="p-1 rounded-sm text-[#6C6C73] hover:text-[#ECE8E1] hover:bg-[#27272C] transition cursor-pointer"
                        title="Copy Subnet/CIDR"
                      >
                        {copiedId === row.id ? (
                          <Check className="w-3 h-3 text-[#F95700]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                    <p className="text-[10px] text-[#6C6C73] pl-4 mt-0.5">
                      {row.subnetMask}
                    </p>
                  </td>

                  {/* Label / VLAN */}
                  <td className="py-3 px-4 font-sans min-w-[175px]">
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) =>
                        handleLabelChange(row.id, e.target.value)
                      }
                      placeholder="Catatan VLAN..."
                      className="w-full bg-[#0B0B0D] border border-[#27272C] focus:border-[#F95700] rounded-sm px-2.5 py-1.5 text-xs text-[#ECE8E1] placeholder:text-[#45454C] focus:outline-none transition"
                    />
                  </td>

                  {/* Usable Range */}
                  <td className="py-3 px-4 text-[#D4D0C8] whitespace-nowrap">
                    {row.firstUsable} – {row.lastUsable}
                  </td>

                  {/* Broadcast */}
                  <td className="py-3 px-4 text-[#8E8E96] whitespace-nowrap">
                    {row.broadcast}
                  </td>

                  {/* Usable Hosts */}
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <span className="font-bold text-[#F95700]">
                      {row.usableHosts.toLocaleString()}
                    </span>
                    <span className="block text-[10px] text-[#6C6C73]">
                      / {row.totalAddresses.toLocaleString()} IP
                    </span>
                  </td>

                  {/* Tombol Split */}
                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    <button
                      onClick={() => handleSplit(row.id)}
                      disabled={row.cidr >= 32}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm font-mono text-[11px] font-bold bg-[#F95700]/15 hover:bg-[#F95700] text-[#F95700] hover:text-[#111113] border border-[#F95700]/40 disabled:opacity-25 disabled:cursor-not-allowed transition cursor-pointer"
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

                  {/* Visual Join Tree */}
                  {row.joinCells.map((cell) => {
                    if (cell.type === "empty") {
                      return (
                        <td
                          key={`empty-${row.id}-${cell.depth}`}
                          className="border-l border-[#232328] bg-[#111113] w-11"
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
                        className="border-l border-[#2B2B31] bg-[#0B0B0D] hover:bg-[#F95700]/15 text-[#8E8E96] hover:text-[#F95700] text-center align-middle cursor-pointer transition select-none w-11 px-1.5 group"
                      >
                        <div className="flex flex-col items-center justify-center gap-0.5">
                          <span className="font-mono text-[11px] font-bold">
                            /{cell.cidr}
                          </span>
                          <span className="text-[9px] uppercase tracking-wider text-[#52525A] group-hover:text-[#F95700] transition">
                            JOIN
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

      <div className="flex items-start gap-2.5 text-xs font-mono text-[#8E8E96] bg-[#141417] border border-[#27272C] px-4 py-3 rounded-sm">
        <Info className="w-4 h-4 text-[#F95700] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          AUTO-SAVE AKTIF // Rancangan subnet & catatan VLAN tersimpan di
          browser ini. Tekan <strong className="text-[#ECE8E1]">UNDO</strong>{" "}
          jika salah klik sel di kolom{" "}
          <strong className="text-[#ECE8E1]">JOIN TREE</strong>.
        </p>
      </div>
    </div>
  );
}
