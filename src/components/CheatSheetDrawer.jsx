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
    onNotify?.(`COPIED ${label}: ${value}`);
    setTimeout(() => setCopiedMask(null), 1400);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/75 transition-opacity"
      />

      <aside className="relative z-10 w-full max-w-xl bg-[#141417] border-l border-[#2B2B31] h-full flex flex-col shadow-2xl animate-slide-left">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#27272C] bg-[#18181B] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-sm bg-[#F95700] text-[#111113] flex items-center justify-center">
              <BookOpen className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8E8E96]">
                REF // MANUAL
              </p>
              <h2 className="text-sm font-semibold text-[#ECE8E1]">
                IPv4 CIDR Cheat Sheet
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-sm bg-[#111113] border border-[#2B2B31] text-[#9B9BA3] hover:text-[#ECE8E1] hover:border-[#F95700] transition cursor-pointer"
            title="Tutup (Esc / C)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="px-5 py-3 border-b border-[#27272C] flex gap-2 bg-[#111113]">
          {[
            { id: "cidr", label: "01 · TABEL CIDR (/8–/32)" },
            { id: "ranges", label: "02 · SPECIAL RANGES" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSection(tab.id)}
              className={`px-3 py-1.5 rounded-sm font-mono text-[11px] font-semibold uppercase tracking-wider border transition cursor-pointer ${
                section === tab.id
                  ? "bg-[#ECE8E1] text-[#111113] border-[#ECE8E1]"
                  : "bg-[#18181B] text-[#8E8E96] border-[#2B2B31] hover:text-[#ECE8E1]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {section === "cidr" ? (
            <div className="rounded-sm border border-[#2B2B31] overflow-hidden bg-[#18181B]">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead>
                  <tr className="bg-[#0B0B0D] border-b border-[#2B2B31] text-[10px] uppercase tracking-wider text-[#7A7A82]">
                    <th className="py-2.5 px-3">CIDR</th>
                    <th className="py-2.5 px-3">Subnet Mask</th>
                    <th className="py-2.5 px-3">Wildcard</th>
                    <th className="py-2.5 px-3 text-right">Usable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232328]">
                  {CIDR_REFERENCE.map((row) => (
                    <tr
                      key={row.cidr}
                      onClick={() => handleCopy(row.mask, `MASK /${row.cidr}`)}
                      className="hover:bg-[#F95700]/10 transition cursor-pointer group"
                      title="Klik baris untuk copy Subnet Mask"
                    >
                      <td className="py-2.5 px-3 font-bold text-[#F95700]">
                        /{row.cidr}
                      </td>
                      <td className="py-2.5 px-3 text-[#ECE8E1] flex items-center gap-1.5">
                        <span>{row.mask}</span>
                        {copiedMask === row.mask ? (
                          <Check className="w-3 h-3 text-[#F95700]" />
                        ) : (
                          <Copy className="w-3 h-3 text-[#5C5C64] opacity-0 group-hover:opacity-100 transition" />
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-[#8E8E96]">
                        {row.wildcard}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#D4D0C8]">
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
                  className="rounded-sm bg-[#18181B] hover:bg-[#1E1E22] border border-[#2B2B31] hover:border-[#F95700] p-3.5 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-[#F95700]">
                      {item.cidr}
                    </span>
                    <span className="text-[11px] font-mono text-[#D4D0C8] flex items-center gap-1.5">
                      <Shield className="w-3 h-3 text-[#7A7A82]" />
                      {item.name}
                    </span>
                  </div>
                  <p className="text-xs text-[#8E8E96] mt-1.5 leading-relaxed">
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
