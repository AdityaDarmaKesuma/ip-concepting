import { useState } from "react";
import {
  Terminal,
  ArrowRight,
  Network,
  Binary,
  Table2,
  GitMerge,
  GitBranch,
  Brain,
  Activity,
  Globe,
  BookOpen,
  FileCode2,
  Keyboard,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import { calculateIpv4Subnet } from "../utils/ipv4";
import Footer from "./Footer";

const MODULE_CARDS = [
  {
    id: "ipv4",
    code: "MOD-01",
    group: "CORE",
    title: "IPv4 Subnetting",
    desc: "Kalkulator CIDR real-time, visual IP spectrum, host capacity meter, dan matriks biner 32-bit.",
    icon: Network,
    ready: true,
  },
  {
    id: "binary",
    code: "MOD-02",
    group: "CORE",
    title: "Binary Lab",
    desc: "Mesin hitung biner ↔ desimal dengan sakelar 8-bit interaktif, langkah pengurangan, dan konversi 4 oktet.",
    icon: Binary,
    ready: true,
  },
  {
    id: "vlsm",
    code: "MOD-03",
    group: "PLANNING",
    title: "VLSM Planner",
    desc: "Alokasi subnet dinamis bebas overlap, pemetaan sisa blok IP, export CSV, dan generator CLI MikroTik/Cisco.",
    icon: Table2,
    ready: true,
  },
  {
    id: "supernet",
    code: "MOD-04",
    group: "PLANNING",
    title: "CIDR Summary",
    desc: "Route summarization otomatis dengan deteksi route leak, alternatif zero-leak, dan visualizer common bits.",
    icon: GitMerge,
    ready: true,
  },
  {
    id: "splitter",
    code: "MOD-05",
    group: "PLANNING",
    title: "Subnet Splitter",
    desc: "Pecah dan gabungkan blok IP secara visual lewat Join Tree bertingkat, label VLAN, undo, dan auto-save.",
    icon: GitBranch,
    ready: true,
  },
  {
    id: "drill",
    code: "MOD-06",
    group: "PRACTICE",
    title: "Subnetting Drill",
    desc: "Latihan soal acak IPv4, biner 8-bit, dan cek same-subnet lengkap dengan streak tracker dan cara hitung.",
    icon: Brain,
    ready: true,
  },
  {
    id: "simulator",
    code: "MOD-07",
    group: "SIMULATION",
    title: "Packet Simulator",
    desc: "Simulasi animasi paket L2/L3, Bitwise ANDing, MAC rewrite di Router, TTL, serta lab misconfig Gateway & Mask.",
    icon: Activity,
    ready: true,
    featured: true,
  },
];

const PROBE_PRESETS = [
  { label: "/24", ip: "192.168.10.1", cidr: 24 },
  { label: "/26", ip: "192.168.10.25", cidr: 26 },
  { label: "/27", ip: "10.10.10.25", cidr: 27 },
  { label: "/30", ip: "172.16.0.1", cidr: 30 },
];

export default function LandingPage({ onLaunchModule, onOpenCheatSheet }) {
  const [probeIp, setProbeIp] = useState("192.168.10.25");
  const [probeCidr, setProbeCidr] = useState(27);

  const probeResult = calculateIpv4Subnet(probeIp, probeCidr);

  const handleInspectProbe = () => {
    if (probeResult) {
      onLaunchModule("ipv4", { ip: probeResult.ip, cidr: probeResult.cidr });
    } else {
      onLaunchModule("ipv4");
    }
  };

  return (
    <div className="min-h-screen bg-[#111113] text-[#ECE8E1] flex flex-col relative">
      {/* Background Technical Grid */}
      <div className="pointer-events-none fixed inset-0 bg-hw-grid opacity-90" />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-16 border-b border-[#27272C] bg-[#111113]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-sm bg-[#F95700] text-[#111113] flex items-center justify-center shrink-0">
              <Terminal className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold tracking-tight text-xs sm:text-sm text-[#ECE8E1] uppercase">
                  IP-CONCEPTING
                </span>
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-xs bg-[#18181B] border border-[#2B2B31] text-[#F95700]">
                  REV 2.1
                </span>
              </div>
              <p className="font-mono text-[10px] text-[#6C6C73] hidden sm:block">
                ip-concepting.adityadarma.site
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenCheatSheet}
              className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider px-3 py-2 rounded-sm bg-[#18181B] border border-[#2B2B31] hover:border-[#F95700] text-[#D4D0C8] hover:text-[#ECE8E1] transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#F95700]" />
              <span>CIDR Ref</span>
            </button>

            <button
              onClick={() => onLaunchModule("ipv4")}
              className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider px-4 py-2 rounded-sm bg-[#F95700] hover:bg-[#FF6B1A] text-[#111113] active:translate-y-px transition cursor-pointer"
            >
              <span>Buka Workstation</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Datasheet Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
        {/* HERO SECTION */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6 pt-1">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] px-3 py-1 rounded-sm bg-[#18181B] border border-[#2B2B31] text-[#D4D0C8]">
              <span className="w-2 h-2 bg-[#22C55E]" />
              <span>SYS READY // 7 ACTIVE IPv4 MODULES + PACKET SIM</span>
            </div>

            <div className="space-y-4">
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#ECE8E1] leading-[1.1]">
                Precision IPv4 Addressing &amp; Subnetting{" "}
                <span className="text-[#F95700]">Workstation.</span>
              </h1>
              <p className="text-sm sm:text-base text-[#9B9BA3] leading-relaxed max-w-xl">
                Satu ruang kerja jaringan di browser untuk menghitung subnet
                CIDR, merancang VLSM bebas <em>overlap</em>, merangkum{" "}
                <em>supernet route</em>, mensimulasikan perjalanan paket L2/L3,
                hingga melatih kecepatan hitung manual—lengkap dengan skrip CLI{" "}
                <strong className="text-[#ECE8E1] font-medium">
                  MikroTik RouterOS
                </strong>{" "}
                dan{" "}
                <strong className="text-[#ECE8E1] font-medium">
                  Cisco IOS
                </strong>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => onLaunchModule("ipv4")}
                className="inline-flex items-center gap-2.5 font-mono text-xs font-bold uppercase tracking-wider px-5 py-3.5 rounded-sm bg-[#F95700] hover:bg-[#FF6B1A] text-[#111113] border border-[#FF8C4D] border-b-2 border-b-[#9A3400] active:translate-y-px transition cursor-pointer"
              >
                <span>Launch Workstation</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </button>

              <button
                onClick={() => onLaunchModule("simulator")}
                className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider px-5 py-3.5 rounded-sm bg-[#18181B] hover:bg-[#202025] text-[#ECE8E1] border border-[#2B2B31] hover:border-[#F95700] transition cursor-pointer"
              >
                <Activity className="w-4 h-4 text-[#F95700]" />
                <span>Coba Packet Simulator</span>
              </button>
            </div>

            {/* Telemetry Spec Strip */}
            <div className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-px bg-[#2B2B31] border border-[#2B2B31] rounded-sm overflow-hidden">
              {[
                { label: "MODUL AKTIF", value: "07 TOOLS" },
                { label: "SIMULASI", value: "L2 / L3 ANIM" },
                { label: "CLI EXPORT", value: "ROS / IOS" },
                { label: "RUNTIME", value: "100% LOCAL" },
              ].map((stat) => (
                <div key={stat.label} className="bg-[#141417] px-3.5 py-3">
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#6C6C73]">
                    {stat.label}
                  </p>
                  <p className="font-mono text-xs font-bold text-[#ECE8E1] mt-0.5">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Interactive Quick Probe */}
          <div className="lg:col-span-5 rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#27272C] bg-[#141417] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F95700] text-[#111113]">
                  LIVE
                </span>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
                  QUICK IPv4 PROBE
                </span>
              </div>
              <span className="font-mono text-[10px] text-[#6C6C73]">
                TRY NOW
              </span>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-[1fr_84px] gap-2">
                <div className="bg-[#0B0B0D] border border-[#2B2B31] focus-within:border-[#F95700] rounded-sm px-3 py-2 transition">
                  <label className="block font-mono text-[9px] uppercase tracking-widest text-[#6C6C73]">
                    TARGET IP
                  </label>
                  <input
                    type="text"
                    value={probeIp}
                    onChange={(e) => setProbeIp(e.target.value)}
                    className="w-full bg-transparent font-mono text-base font-bold text-[#ECE8E1] focus:outline-none mt-0.5"
                  />
                </div>
                <div className="bg-[#0B0B0D] border border-[#2B2B31] focus-within:border-[#F95700] rounded-sm px-3 py-2 transition">
                  <label className="block font-mono text-[9px] uppercase tracking-widest text-[#6C6C73]">
                    PREFIX
                  </label>
                  <div className="flex items-center mt-0.5">
                    <span className="font-mono text-base font-bold text-[#F95700]">
                      /
                    </span>
                    <input
                      type="number"
                      min="0"
                      max="32"
                      value={probeCidr}
                      onChange={(e) =>
                        setProbeCidr(
                          Math.min(32, Math.max(0, Number(e.target.value))),
                        )
                      }
                      className="w-full bg-transparent font-mono text-base font-bold text-[#ECE8E1] focus:outline-none pl-0.5"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] text-[#6C6C73] mr-1">
                  PRESET:
                </span>
                {PROBE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => {
                      setProbeIp(p.ip);
                      setProbeCidr(p.cidr);
                    }}
                    className={`px-2 py-0.5 rounded-sm font-mono text-[11px] border transition cursor-pointer ${
                      probeCidr === p.cidr
                        ? "bg-[#F95700] text-[#111113] border-[#F95700] font-bold"
                        : "bg-[#111113] text-[#8E8E96] border-[#2B2B31] hover:text-[#ECE8E1]"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {!probeResult ? (
                <div className="rounded-sm bg-[#291314] border border-[#DC2626] p-3 font-mono text-xs text-[#FCA5A5]">
                  Format IPv4 tidak valid.
                </div>
              ) : (
                <div className="rounded-sm bg-[#27272C] border border-[#27272C] grid grid-cols-2 gap-px overflow-hidden font-mono">
                  <div className="bg-[#0B0B0D] p-3">
                    <p className="text-[9px] uppercase tracking-wider text-[#6C6C73]">
                      NETWORK ID
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-[#ECE8E1] mt-1">
                      {probeResult.network}/{probeResult.cidr}
                    </p>
                  </div>
                  <div className="bg-[#0B0B0D] p-3">
                    <p className="text-[9px] uppercase tracking-wider text-[#6C6C73]">
                      USABLE HOSTS
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-[#F95700] mt-1">
                      {probeResult.usableHosts.toLocaleString()} IP
                    </p>
                  </div>
                  <div className="col-span-2 bg-[#0B0B0D] p-3">
                    <p className="text-[9px] uppercase tracking-wider text-[#6C6C73]">
                      HOST RANGE
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-[#D4D0C8] mt-1">
                      {probeResult.firstUsable} → {probeResult.lastUsable}
                    </p>
                  </div>
                  <div className="col-span-2 bg-[#0B0B0D] p-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[9px] uppercase tracking-wider text-[#6C6C73]">
                        SUBNET MASK
                      </p>
                      <p className="text-xs font-semibold text-[#8E8E96] mt-0.5">
                        {probeResult.subnetMask}
                      </p>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-sm bg-[#18181B] border border-[#2B2B31] text-[#D4D0C8]">
                      {probeResult.ipType.label}
                    </span>
                  </div>
                </div>
              )}

              <button
                onClick={handleInspectProbe}
                className="w-full py-2.5 px-4 rounded-sm bg-[#ECE8E1] hover:bg-white text-[#111113] font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>Buka Analisis Lengkap di MOD-01</span>
                <ChevronRight className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </div>
        </section>

        {/* SECTION: MODULE DIRECTORY */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#F95700]">
                01 // MODULE DIRECTORY
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#ECE8E1]">
                Pilih modul yang ingin langsung dijalankan
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[#6C6C73]">
              KLIK KARTU UNTUK MASUK KE WORKSTATION
            </span>
          </div>

          <div className="rounded-md border border-[#2B2B31] bg-[#2B2B31] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px overflow-hidden">
            {MODULE_CARDS.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  onClick={() => onLaunchModule(mod.id)}
                  className={`p-5 text-left flex flex-col justify-between gap-5 transition group cursor-pointer ${
                    mod.featured
                      ? "md:col-span-2 lg:col-span-3 bg-[#1A1614] hover:bg-[#211A16]"
                      : "bg-[#18181B] hover:bg-[#1E1E22]"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm ${
                            mod.featured
                              ? "bg-[#F95700] text-[#111113]"
                              : "bg-[#111113] border border-[#2B2B31] text-[#F95700]"
                          }`}
                        >
                          {mod.code}
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#6C6C73]">
                          {mod.group}
                        </span>
                        {mod.featured && (
                          <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-xs bg-[#F95700]/15 border border-[#F95700]/40 text-[#F95700]">
                            NEW // ANIMATED LAB
                          </span>
                        )}
                      </div>
                      <Icon className="w-4 h-4 text-[#6C6C73] group-hover:text-[#F95700] transition" />
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-[#ECE8E1] group-hover:text-white">
                        {mod.title}
                      </h3>
                      <p className="text-xs text-[#8E8E96] mt-1.5 leading-relaxed max-w-3xl">
                        {mod.desc}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#242429] flex items-center justify-between font-mono text-[11px] text-[#8E8E96] group-hover:text-[#F95700] transition">
                    <span>OPEN MODULE</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Roadmap Banner MOD-08 */}
          <div className="rounded-sm bg-[#141417] border border-dashed border-[#2F2F37] px-4 py-3 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
            <div className="flex items-center gap-2.5 text-[#8E8E96]">
              <Globe className="w-4 h-4 text-[#6C6C73]" />
              <span className="px-1.5 py-0.5 rounded-xs bg-[#18181B] border border-[#2B2B31] text-[10px] text-[#F95700]">
                MOD-08 // ROADMAP
              </span>
              <span className="text-[#D4D0C8]">IPv6 Toolkit</span>
              <span className="hidden sm:inline text-[#6C6C73]">
                — Kompresi/Ekspansi, Subnet /64 &amp; EUI-64 Generator
              </span>
            </div>
            <span className="text-[10px] uppercase tracking-wider text-[#6C6C73]">
              COMING SOON
            </span>
          </div>
        </section>

        {/* SECTION: ENGINEER WORKFLOW HIGHLIGHTS */}
        <section className="space-y-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#F95700]">
            02 // BUILT FOR NETWORK WORKFLOWS
          </p>

          <div className="rounded-md border border-[#2B2B31] bg-[#2B2B31] grid grid-cols-1 md:grid-cols-3 gap-px overflow-hidden">
            {[
              {
                icon: FileCode2,
                title: "Siap Lab & Produksi",
                desc: "Generate skrip konfigurasi MikroTik RouterOS & Cisco IOS langsung dari hasil VLSM dan CIDR Summary, plus export CSV.",
              },
              {
                icon: Keyboard,
                title: "Navigasi Cepat Keyboard",
                desc: "Tekan tombol 1–7 untuk lompat antar modul seketika dan tombol C untuk membuka CIDR Cheat Sheet tanpa sentuh mouse.",
              },
              {
                icon: ShieldCheck,
                title: "100% Client-Side & Auto-Save",
                desc: "Semua perhitungan dan simulasi paket berjalan instan di browser tanpa server eksternal. Rancangan Subnet Splitter & skor Drill tersimpan otomatis.",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="bg-[#141417] p-5 space-y-2.5">
                  <div className="w-8 h-8 rounded-sm bg-[#18181B] border border-[#2B2B31] flex items-center justify-center text-[#F95700]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#ECE8E1]">
                    {feat.title}
                  </h3>
                  <p className="text-xs text-[#8E8E96] leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <Footer />
      </main>
    </div>
  );
}
