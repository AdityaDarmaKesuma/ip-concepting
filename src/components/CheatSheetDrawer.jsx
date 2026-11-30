import { useState } from "react";
import { X, BookOpen, Copy, Check, Shield } from "lucide-react";
import { intToIp } from "../utils/ipv4";

const CIDR_REFERENCE = Array.from({ length: 25 }, (_, i) => {
  const cidr = i + 8;
  const maskInt = (0xffffffff << (32 - cidr)) >>> 0;
  const wildcardInt = ~maskInt >>> 0;
  const total = Math.pow(2, 32 - cidr);
  const usable = cidr === 32 ? 1 : cidr === 31 ? 2 : total - 2;

  return {
    cidr,
    mask: intToIp(maskInt),
    wildcard: intToIp(wildcardInt),
    total,
    usable,
  };
});

const SPECIAL_RANGES = [
  {
    cidr: "10.0.0.0/8",
    name: "Private Class A (RFC 1918)",
    desc: "Jaringan internal skala enterprise (16,7 juta IP)",
  },
  {
    cidr: "172.16.0.0/12",
    name: "Private Class B (RFC 1918)",
    desc: "Jaringan internal menengah (172.16.0.0 – 172.31.255.255)",
  },
  {
    cidr: "192.168.0.0/16",
    name: "Private Class C (RFC 1918)",
    desc: "Jaringan kantor kecil, lab, dan rumahan",
  },
  {
    cidr: "100.64.0.0/10",
    name: "CGNAT (RFC 6598)",
    desc: "Shared Address Space untuk Carrier-Grade NAT ISP",
  },
  {
    cidr: "127.0.0.0/8",
    name: "Loopback (RFC 1122)",
    desc: "Pengujian stack TCP/IP lokal (umumnya 127.0.0.1)",
  },
  {
    cidr: "169.254.0.0/16",
    name: "APIPA / Link-Local",
    desc: "IP otomatis saat perangkat gagal mendapat DHCP",
  },
  {
    cidr: "224.0.0.0/4",
    name: "Multicast (Class D)",
    desc: "Distribusi paket grup (OSPF 224.0.0.5/6, RIP, dll.)",
  },
  {
    cidr: "192.0.2.0/24",
    name: "TEST-NET-1 (RFC 5737)",
    desc: "Blok khusus dokumentasi dan contoh konfigurasi",
  },
];

export default function CheatSheetDrawer({ open, onClose, onNotify }) {
  const [section, setSection] = useState("cidr");
  const [copiedMask, setCopiedMask] = useState(null);

  if (!open) return null;

  const handleCopy = (value, label) => {
    navigator.clipboard.writeText(value);
    setCopiedMask(value);
    onNotify?.(`Copied ${label}: ${value}`);
    setTimeout(() => setCopiedMask(null), 1400);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 w-full max-w-xl bg-[#0a0a0d] border-l border-white/[0.09] h-full flex flex-col shadow-2xl animate-slide-left">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                IPv4 Quick Cheat Sheet
              </h2>
              <p className="text-[11px] text-zinc-500">
                Referensi cepat CIDR, Subnet Mask & RFC Ranges
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 border border-transparent hover:border-white/[0.08] transition cursor-pointer"
            title="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="px-5 py-3 border-b border-white/[0.07] flex gap-2 bg-[#070709]">
          {[
            { id: "cidr", label: "Tabel CIDR (/8 – /32)" },
            { id: "ranges", label: "Special IP Ranges" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSection(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                section === tab.id
                  ? "bg-zinc-100 text-zinc-950 border-zinc-100"
                  : "bg-zinc-900/70 text-zinc-400 border-white/[0.07] hover:text-zinc-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {section === "cidr" ? (
            <div className="rounded-xl border border-white/[0.08] overflow-hidden">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead>
                  <tr className="bg-zinc-900/90 border-b border-white/[0.08] text-[10px] uppercase text-zinc-500">
                    <th className="py-2.5 px-3">CIDR</th>
                    <th className="py-2.5 px-3">Subnet Mask</th>
                    <th className="py-2.5 px-3">Wildcard</th>
                    <th className="py-2.5 px-3 text-right">Usable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {CIDR_REFERENCE.map((row) => (
                    <tr
                      key={row.cidr}
                      onClick={() => handleCopy(row.mask, `Mask /${row.cidr}`)}
                      className="hover:bg-emerald-500/[0.06] transition cursor-pointer group"
                      title="Klik baris untuk copy Subnet Mask"
                    >
                      <td className="py-2.5 px-3 font-semibold text-emerald-400">
                        /{row.cidr}
                      </td>
                      <td className="py-2.5 px-3 text-zinc-200 flex items-center gap-1.5">
                        <span>{row.mask}</span>
                        {copiedMask === row.mask ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3 text-zinc-600 opacity-0 group-hover:opacity-100 transition" />
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-zinc-400">
                        {row.wildcard}
                      </td>
                      <td className="py-2.5 px-3 text-right text-zinc-300">
                        {row.usable.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-2.5">
              {SPECIAL_RANGES.map((item) => (
                <div
                  key={item.cidr}
                  onClick={() => handleCopy(item.cidr, item.name)}
                  className="rounded-xl bg-zinc-900/60 hover:bg-zinc-900 border border-white/[0.07] hover:border-emerald-500/30 p-3.5 transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-emerald-400">
                      {item.cidr}
                    </span>
                    <span className="text-[11px] font-medium text-zinc-300 flex items-center gap-1.5">
                      <Shield className="w-3 h-3 text-zinc-500" />
                      {item.name}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
