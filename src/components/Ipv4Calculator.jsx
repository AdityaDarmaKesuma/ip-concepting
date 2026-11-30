import { useState, useEffect } from "react";
import {
  Copy,
  Check,
  Info,
  ArrowRight,
  Minus,
  Plus,
  Sliders,
  Binary,
  FileText,
  Crosshair,
} from "lucide-react";
import { calculateIpv4Subnet, ipToInt } from "../utils/ipv4";

const QUICK_PREFIXES = [8, 16, 24, 25, 26, 27, 28, 29, 30, 31, 32];

function getInitialParams() {
  const params = new URLSearchParams(window.location.search);
  const urlIp = params.get("ip");
  const urlCidr = params.get("cidr");

  const validCidr =
    urlCidr !== null && !isNaN(Number(urlCidr))
      ? Math.min(32, Math.max(0, Number(urlCidr)))
      : 26;

  return {
    ip: urlIp || "192.168.10.25",
    cidr: validCidr,
  };
}

function OctetMatrix({ code, label, ipString, bits, cidr }) {
  const octets =
    ipString && ipString !== "N/A" ? ipString.split(".") : ["0", "0", "0", "0"];

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between font-mono text-xs">
        <div className="flex items-center gap-2">
          <span className="text-[10px] px-1.5 py-0.5 rounded-sm bg-[#0B0B0D] border border-[#2B2B31] text-[#8E8E96]">
            {code}
          </span>
          <span className="text-[#D4D0C8] font-medium uppercase tracking-wider text-[11px]">
            {label}
          </span>
        </div>
        <span className="text-[#8E8E96]">{ipString}</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[0, 8, 16, 24].map((startIdx, octetIdx) => (
          <div
            key={octetIdx}
            className="rounded-sm bg-[#0B0B0D] border border-[#27272C] px-3 py-2.5 flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between font-mono text-[10px] text-[#6C6C73]">
              <span>OCT-0{octetIdx + 1}</span>
              <strong className="text-[#ECE8E1] text-xs">
                {octets[octetIdx]}
              </strong>
            </div>
            <div className="font-mono text-xs sm:text-[13px] tracking-[0.14em] text-center py-1 rounded-sm bg-[#141417] border border-[#222227]">
              {bits
                .slice(startIdx, startIdx + 8)
                .split("")
                .map((bit, bitIdx) => {
                  const globalIdx = startIdx + bitIdx;
                  const isNetworkBit = globalIdx < cidr;
                  return (
                    <span
                      key={globalIdx}
                      className={
                        isNetworkBit
                          ? "text-[#ECE8E1] font-semibold"
                          : "text-[#F95700] font-bold"
                      }
                    >
                      {bit}
                    </span>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Ipv4Calculator({ onNotify }) {
  const initial = getInitialParams();
  const [ip, setIp] = useState(initial.ip);
  const [cidr, setCidr] = useState(initial.cidr);
  const [copiedKey, setCopiedKey] = useState(null);

  const result = calculateIpv4Subnet(ip, cidr);

  useEffect(() => {
    if (!result) return;
    const params = new URLSearchParams(window.location.search);
    params.set("ip", result.ip);
    params.set("cidr", String(result.cidr));
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({}, "", newUrl);
  }, [result]);

  const handleCopy = (key, value, label) => {
    navigator.clipboard.writeText(String(value));
    setCopiedKey(key);
    onNotify?.(label ? `COPIED ${label}: ${value}` : "COPIED TO CLIPBOARD");
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleCopySummary = () => {
    if (!result) return;
    const summary = [
      `Target      : ${result.ip}/${result.cidr} (${result.ipType.label})`,
      `Network ID  : ${result.network}/${result.cidr}`,
      `Broadcast   : ${result.broadcast}`,
      `Usable Range: ${result.firstUsable} - ${result.lastUsable}`,
      `Subnet Mask : ${result.subnetMask}`,
      `Wildcard    : ${result.wildcardMask}`,
      `Usable Hosts: ${result.usableHosts.toLocaleString()} / ${result.totalAddresses.toLocaleString()}`,
    ].join("\n");
    handleCopy("summary", summary, "SUBNET SUMMARY");
  };

  const stepCidr = (delta) => {
    setCidr((prev) => Math.min(32, Math.max(0, prev + delta)));
  };

  const networkPercent = (cidr / 32) * 100;

  let ipPositionPercent = 50;
  let ipRoleLabel = "";
  let usableRatio = 100;
  let reservedCount = 0;

  if (result) {
    const offset = ipToInt(result.ip) - ipToInt(result.network);
    ipPositionPercent =
      result.totalAddresses > 1
        ? (offset / (result.totalAddresses - 1)) * 100
        : 50;

    if (result.cidr === 32) {
      ipRoleLabel = "HOST ROUTE (/32)";
    } else if (result.cidr === 31) {
      ipRoleLabel = offset === 0 ? "PEER 01 (RFC 3021)" : "PEER 02 (RFC 3021)";
    } else if (offset === 0) {
      ipRoleLabel = "NETWORK ID";
    } else if (offset === result.totalAddresses - 1) {
      ipRoleLabel = "BROADCAST ADDR";
    } else {
      ipRoleLabel = `USABLE HOST #${offset.toLocaleString()}`;
    }

    reservedCount = result.totalAddresses - result.usableHosts;
    usableRatio = (result.usableHosts / result.totalAddresses) * 100;
  }

  return (
    <div className="space-y-5">
      {/* SECTION 01: HARDWARE INPUT DECK */}
      <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
        {/* Panel Top Strip */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F95700] text-[#111113]">
              01
            </span>
            <Sliders className="w-3.5 h-3.5 text-[#8E8E96]" />
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
              INPUT DECK // IPv4 & PREFIX
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {result && (
              <span className="inline-flex items-center gap-2 text-[11px] font-mono px-2.5 py-1 rounded-sm bg-[#0B0B0D] border border-[#2B2B31] text-[#D4D0C8]">
                <span className="w-1.5 h-1.5 rounded-none bg-[#F95700]" />
                <span>{result.ipType.label}</span>
              </span>
            )}
            {result && (
              <button
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider px-3 py-1 rounded-sm bg-[#ECE8E1] text-[#111113] hover:bg-white active:translate-y-px transition cursor-pointer"
              >
                {copiedKey === "summary" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#F95700]" />
                    <span>COPIED</span>
                  </>
                ) : (
                  <>
                    <FileText className="w-3.5 h-3.5" />
                    <span>COPY SPEC</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {/* Recessed Display + Tactile Stepper */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3">
            <div className="flex items-center bg-[#0B0B0D] border border-[#2B2B31] focus-within:border-[#F95700] rounded-sm px-4 transition">
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#5C5C64] pr-3 border-r border-[#232328] select-none hidden sm:inline">
                IPV4
              </span>
              <input
                type="text"
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                placeholder="192.168.10.25"
                className="w-full bg-transparent sm:pl-3.5 py-3.5 font-mono text-xl sm:text-2xl font-semibold text-[#ECE8E1] placeholder:text-[#45454C] focus:outline-none tracking-tight"
              />
              <span className="font-mono text-xl sm:text-2xl font-bold text-[#F95700] select-none pl-2">
                /{cidr}
              </span>
            </div>

            <div className="flex items-center justify-between md:justify-center gap-2 bg-[#0B0B0D] border border-[#2B2B31] rounded-sm px-2.5 py-2">
              <button
                onClick={() => stepCidr(-1)}
                className="w-10 h-10 rounded-sm bg-[#1E1E22] hover:bg-[#2A2A30] border border-[#34343B] border-b-2 border-b-[#0A0A0C] text-[#ECE8E1] flex items-center justify-center active:translate-y-px transition cursor-pointer"
                title="Kurangi Prefix (-1)"
              >
                <Minus className="w-4 h-4" />
              </button>
              <div className="text-center px-1">
                <span className="block font-mono text-[9px] uppercase tracking-widest text-[#6C6C73]">
                  CIDR
                </span>
                <input
                  type="number"
                  min="0"
                  max="32"
                  value={cidr}
                  onChange={(e) =>
                    setCidr(Math.min(32, Math.max(0, Number(e.target.value))))
                  }
                  className="w-12 bg-transparent font-mono text-lg font-bold text-center text-[#ECE8E1] focus:outline-none"
                />
              </div>
              <button
                onClick={() => stepCidr(1)}
                className="w-10 h-10 rounded-sm bg-[#1E1E22] hover:bg-[#2A2A30] border border-[#34343B] border-b-2 border-b-[#0A0A0C] text-[#ECE8E1] flex items-center justify-center active:translate-y-px transition cursor-pointer"
                title="Tambah Prefix (+1)"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Fader Slider + Bit Allocation Meter */}
          <div className="space-y-3">
            <input
              type="range"
              min="0"
              max="32"
              value={cidr}
              onChange={(e) => setCidr(Number(e.target.value))}
              className="w-full hw-slider"
            />

            <div className="space-y-1.5">
              <div className="h-2.5 w-full rounded-xs overflow-hidden bg-[#0B0B0D] border border-[#2B2B31] flex">
                <div
                  style={{ width: `${networkPercent}%` }}
                  className="bg-[#ECE8E1] transition-all duration-150"
                />
                <div
                  style={{ width: `${100 - networkPercent}%` }}
                  className="bg-[#F95700] transition-all duration-150"
                />
              </div>
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-[#D4D0C8]">
                  NET_BITS: <strong>{cidr}</strong> / 32
                </span>
                <span className="text-[#F95700]">
                  HOST_BITS: <strong>{32 - cidr}</strong> / 32
                </span>
              </div>
            </div>
          </div>

          {/* Tactile Preset Switches */}
          <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-[#242429]">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#6C6C73] mr-2">
              PRESETS
            </span>
            {QUICK_PREFIXES.map((p) => {
              const active = cidr === p;
              return (
                <button
                  key={p}
                  onClick={() => setCidr(p)}
                  className={`px-2.5 py-1 rounded-sm font-mono text-xs transition cursor-pointer border active:translate-y-px ${
                    active
                      ? "bg-[#F95700] text-[#111113] border-[#F95700] font-bold"
                      : "bg-[#111113] text-[#9B9BA3] border-[#2B2B31] hover:border-[#52525B] hover:text-[#ECE8E1]"
                  }`}
                >
                  /{p}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Error State */}
      {!result ? (
        <div className="rounded-sm border border-[#DC2626] bg-[#291314] text-[#FCA5A5] p-4 text-xs sm:text-sm font-mono">
          ERR // FORMAT IPV4 TIDAK VALID. MASUKKAN 4 OKTET 0–255 (CONTOH:
          10.10.10.1).
        </div>
      ) : (
        <>
          {result.note && (
            <div className="flex items-center gap-2.5 text-xs font-mono text-[#FCD34D] bg-[#231D11] border border-[#6B4E16] px-4 py-3 rounded-sm">
              <Info className="w-4 h-4 shrink-0 text-[#F59E0B]" />
              <span>{result.note}</span>
            </div>
          )}

          {/* SECTION 02: PRECISION 1PX HAIRLINE METRIC MATRIX */}
          <section className="rounded-md border border-[#2B2B31] bg-[#2B2B31] overflow-hidden grid grid-cols-1 lg:grid-cols-6 gap-px">
            {/* Hero Cell: Usable Host Range + Visual IP Spectrum */}
            <div className="lg:col-span-4 bg-[#18181B] p-5 flex flex-col justify-between gap-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#27272C] text-[#D4D0C8]">
                    02
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8E8E96] font-semibold">
                    USABLE HOST RANGE
                  </span>
                </div>

                <button
                  onClick={() =>
                    handleCopy(
                      "range",
                      `${result.firstUsable} - ${result.lastUsable}`,
                      "HOST RANGE",
                    )
                  }
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#9B9BA3] hover:text-[#ECE8E1] bg-[#111113] border border-[#2B2B31] hover:border-[#F95700] px-2.5 py-1 rounded-sm transition cursor-pointer"
                >
                  {copiedKey === "range" ? (
                    <Check className="w-3 h-3 text-[#F95700]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>COPY RANGE</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 font-mono">
                <div className="flex-1 min-w-[145px] px-3.5 py-3 rounded-sm bg-[#0B0B0D] border border-[#27272C]">
                  <p className="text-[10px] tracking-widest text-[#6C6C73] uppercase">
                    FIRST_HOST
                  </p>
                  <p className="text-lg sm:text-xl font-bold text-[#ECE8E1] mt-1">
                    {result.firstUsable}
                  </p>
                </div>

                <ArrowRight className="w-4 h-4 text-[#F95700] shrink-0" />

                <div className="flex-1 min-w-[145px] px-3.5 py-3 rounded-sm bg-[#0B0B0D] border border-[#27272C]">
                  <p className="text-[10px] tracking-widest text-[#6C6C73] uppercase">
                    LAST_HOST
                  </p>
                  <p className="text-lg sm:text-xl font-bold text-[#ECE8E1] mt-1">
                    {result.lastUsable}
                  </p>
                </div>
              </div>

              {/* Hardware Spectrum Strip */}
              <div className="pt-3 border-t border-[#242429] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="inline-flex items-center gap-1.5 text-[#8E8E96]">
                    <Crosshair className="w-3.5 h-3.5 text-[#F95700]" />
                    <span>
                      TARGET{" "}
                      <strong className="text-[#ECE8E1]">{result.ip}</strong>
                    </span>
                  </span>
                  <span className="text-[#F95700] font-semibold">
                    {ipRoleLabel}
                  </span>
                </div>

                <div className="relative h-3 rounded-xs bg-[#0B0B0D] border border-[#2B2B31] flex items-center">
                  <div
                    className={`h-full bg-[#2E2E35] ${
                      result.cidr >= 31 ? "w-full" : "mx-[2%] w-[96%]"
                    }`}
                  />
                  {/* Marker Pin */}
                  <div
                    style={{
                      left: `${Math.min(98, Math.max(2, ipPositionPercent))}%`,
                    }}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-4 rounded-xs bg-[#F95700] border border-[#ECE8E1] transition-all duration-150"
                    title={`${result.ip} (${ipRoleLabel})`}
                  />
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono text-[#6C6C73]">
                  <span>NET: {result.network}</span>
                  <span>
                    {result.cidr >= 31
                      ? `END: ${result.lastUsable}`
                      : `BCAST: ${result.broadcast}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Capacity Readout Cell */}
            <div className="lg:col-span-2 bg-[#141417] p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8E8E96] font-semibold">
                  HOST CAPACITY
                </span>
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F95700]/15 border border-[#F95700]/40 text-[#F95700]">
                  {usableRatio.toFixed(1)}%
                </span>
              </div>

              <div>
                <p className="font-mono text-3xl sm:text-4xl font-bold text-[#F95700] tracking-tight">
                  {result.usableHosts.toLocaleString()}
                </p>
                <p className="text-xs font-mono text-[#8E8E96] mt-1">
                  USABLE OF {result.totalAddresses.toLocaleString()} TOTAL IPS
                </p>
              </div>

              <div className="space-y-2 pt-3 border-t border-[#242429]">
                <div className="h-2 w-full rounded-xs overflow-hidden bg-[#0B0B0D] border border-[#2B2B31] flex">
                  <div
                    style={{ width: `${usableRatio}%` }}
                    className="bg-[#F95700] transition-all duration-150"
                  />
                  {reservedCount > 0 && (
                    <div
                      style={{ width: `${100 - usableRatio}%` }}
                      className="bg-[#52525B] transition-all duration-150"
                    />
                  )}
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-[#6C6C73]">
                  <span className="text-[#ECE8E1]">USABLE</span>
                  <span>
                    {reservedCount > 0
                      ? `${reservedCount} RESERVED (NET/BC)`
                      : "0 RESERVED"}
                  </span>
                </div>
              </div>
            </div>

            {/* 4 Technical Readout Cells */}
            {[
              {
                key: "network",
                code: "A1",
                label: "Network ID",
                sub: "Alamat blok subnet",
                value: `${result.network}/${result.cidr}`,
              },
              {
                key: "broadcast",
                code: "A2",
                label: "Broadcast Address",
                sub: "Alamat akhir subnet",
                value: result.broadcast,
              },
              {
                key: "mask",
                code: "B1",
                label: "Subnet Mask",
                sub: "Dotted-decimal mask",
                value: result.subnetMask,
              },
              {
                key: "wildcard",
                code: "B2",
                label: "Wildcard Mask",
                sub: "Inverse mask (ACL / OSPF)",
                value: result.wildcardMask,
              },
            ].map((item) => (
              <div
                key={item.key}
                className="lg:col-span-3 bg-[#18181B] hover:bg-[#1D1D21] p-4 sm:p-5 transition group flex items-start justify-between gap-3"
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
                  <p className="font-mono text-base sm:text-lg font-bold text-[#ECE8E1] mt-1.5 break-all">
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

          {/* SECTION 03: 32-BIT HARDWARE BINARY MATRIX */}
          <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
            <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#27272C] text-[#D4D0C8]">
                  03
                </span>
                <Binary className="w-3.5 h-3.5 text-[#F95700]" />
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
                  32-BIT OCTET BINARY MATRIX
                </h3>
              </div>

              <div className="flex items-center gap-4 text-[11px] font-mono">
                <span className="flex items-center gap-1.5 text-[#ECE8E1]">
                  <span className="w-2 h-2 bg-[#ECE8E1]" /> NET ({result.cidr}b)
                </span>
                <span className="flex items-center gap-1.5 text-[#F95700]">
                  <span className="w-2 h-2 bg-[#F95700]" /> HOST (
                  {32 - result.cidr}b)
                </span>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-5">
              <OctetMatrix
                code="IP"
                label="IP Address"
                ipString={result.ip}
                bits={result.binary.ip}
                cidr={result.cidr}
              />
              <OctetMatrix
                code="SM"
                label="Subnet Mask"
                ipString={result.subnetMask}
                bits={result.binary.mask}
                cidr={result.cidr}
              />
              <OctetMatrix
                code="NW"
                label="Network ID"
                ipString={result.network}
                bits={result.binary.network}
                cidr={result.cidr}
              />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
