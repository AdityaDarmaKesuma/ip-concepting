import { useState, useRef, useEffect } from "react";
import {
  Terminal,
  BookOpen,
  Check,
  Link2,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Network,
  Binary,
  Table2,
  GitMerge,
  GitBranch,
  Brain,
  Gamepad2,
  Activity,
  Globe,
  Home,
} from "lucide-react";
import LandingPage from "./components/LandingPage";
import Ipv4Calculator from "./components/Ipv4Calculator";
import BinaryLab from "./components/BinaryLab";
import VlsmPlanner from "./components/VlsmPlanner";
import SupernetCalculator from "./components/SupernetCalculator";
import SubnettingDrill from "./components/SubnettingDrill";
import SubnetSplitter from "./components/SubnetSplitter";
import NetworkArcade from "./components/NetworkArcade";
import PacketSimulator from "./components/PacketSimulator";
import CheatSheetDrawer from "./components/CheatSheetDrawer";
import Footer from "./components/Footer";

const NAV_GROUPS = [
  {
    group: "CORE TOOLS",
    items: [
      {
        id: "ipv4",
        code: "01",
        label: "IPv4 Subnetting",
        desc: "Kalkulator CIDR, host range, dan 32-bit binary matrix",
        icon: Network,
        ready: true,
      },
      {
        id: "binary",
        code: "02",
        label: "Binary Lab",
        desc: "Mesin hitung konversi biner ↔ desimal & 4 oktet",
        icon: Binary,
        ready: true,
      },
    ],
  },
  {
    group: "PLANNING",
    items: [
      {
        id: "vlsm",
        code: "03",
        label: "VLSM Planner",
        desc: "Alokasi subnet dinamis, CSV export & CLI config",
        icon: Table2,
        ready: true,
      },
      {
        id: "supernet",
        code: "04",
        label: "CIDR Summary",
        desc: "Route summarization & deteksi zero-leak",
        icon: GitMerge,
        ready: true,
      },
      {
        id: "splitter",
        code: "05",
        label: "Subnet Splitter",
        desc: "Pemecahan & penggabungan blok visual (Split & Join)",
        icon: GitBranch,
        ready: true,
      },
    ],
  },
  {
    group: "PRACTICE",
    items: [
      {
        id: "drill",
        code: "06",
        label: "Subnetting Drill",
        desc: "Latihan soal acak dengan pembahasan langkah demi langkah",
        icon: Brain,
        ready: true,
      },
      {
        id: "arcade",
        code: "07",
        label: "Network Arcade",
        desc: "Mini-game refleks routing Packet Gatekeeper & Switch Blitz",
        icon: Gamepad2,
        ready: true,
      },
    ],
  },
  {
    group: "SIMULATION",
    items: [
      {
        id: "simulator",
        code: "08",
        label: "Packet Simulator",
        desc: "Animasi perjalanan paket L2/L3, ARP, MAC rewrite & misconfig lab",
        icon: Activity,
        ready: true,
      },
    ],
  },
  {
    group: "ROADMAP",
    items: [
      {
        id: "ipv6",
        code: "09",
        label: "IPv6 Toolkit",
        desc: "Kompresi/ekspansi IPv6, subnet /64 & EUI-64",
        icon: Globe,
        ready: false,
      },
    ],
  },
];

const ALL_MODULES = NAV_GROUPS.flatMap((g) => g.items);

function getInitialRoute() {
  const params = new URLSearchParams(window.location.search);
  const directApp = params.get("app") === "1";
  const requestedMod = params.get("mod");
  const validMod = ALL_MODULES.some((m) => m.id === requestedMod)
    ? requestedMod
    : "ipv4";

  return {
    view: directApp ? "app" : "landing",
    tab: validMod,
  };
}

export default function App() {
  const initial = getInitialRoute();
  const [view, setView] = useState(initial.view);
  const [activeTab, setActiveTab] = useState(initial.tab);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCheatSheetOpen, setIsCheatSheetOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimerRef = useRef(null);

  const activeModule =
    ALL_MODULES.find((m) => m.id === activeTab) || ALL_MODULES[0];

  const showToast = (message) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  };

  // Keyboard shortcuts: 1-8 pindah modul (saat di workstation), C toggle Cheat Sheet, Esc tutup drawer
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsCheatSheetOpen(false);
        setMobileMenuOpen(false);
        return;
      }

      const tag = e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.target.isContentEditable)
        return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key.toLowerCase() === "c") {
        e.preventDefault();
        setIsCheatSheetOpen((prev) => !prev);
        return;
      }

      if (view !== "app") return;

      const num = Number(e.key);
      if (num >= 1 && num <= ALL_MODULES.length) {
        setActiveTab(ALL_MODULES[num - 1].id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [view]);

  const handleLaunchModule = (moduleId = "ipv4", probeParams = null) => {
    if (probeParams?.ip !== undefined && probeParams?.cidr !== undefined) {
      const params = new URLSearchParams();
      params.set("ip", probeParams.ip);
      params.set("cidr", String(probeParams.cidr));
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}?${params.toString()}`,
      );
    }
    setActiveTab(moduleId);
    setView("app");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleGoHome = () => {
    window.history.replaceState({}, "", window.location.pathname);
    setView("landing");
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleSelectModule = (id) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  const handleCopyShareLink = () => {
    const params = new URLSearchParams(window.location.search);
    params.set("app", "1");
    params.set("mod", activeTab);
    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    navigator.clipboard.writeText(shareUrl);
    showToast("LINK WORKSTATION BERHASIL DISALIN");
  };

  const renderSidebarNav = (collapsed = false) => (
    <div className="flex flex-col h-full">
      {/* Brand Chassis Header */}
      <div className="h-16 px-4 border-b border-[#27272C] flex items-center justify-between gap-2 shrink-0">
        <button
          onClick={handleGoHome}
          title="Kembali ke Landing Page"
          className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
        >
          <div className="w-8 h-8 rounded-sm bg-[#F95700] group-hover:bg-[#FF6B1A] text-[#111113] flex items-center justify-center shrink-0 transition">
            <Terminal className="w-4 h-4 stroke-[2.5]" />
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-bold tracking-tight text-xs text-[#ECE8E1] group-hover:text-white uppercase truncate">
                  IP-CONCEPTING
                </span>
                <span className="font-mono text-[9px] font-bold px-1 py-0.5 rounded-xs bg-[#27272C] text-[#F95700]">
                  2.2
                </span>
              </div>
              <p className="font-mono text-[10px] text-[#6C6C73] group-hover:text-[#9B9BA3] truncate transition">
                ← LANDING PAGE
              </p>
            </div>
          )}
        </button>

        <button
          onClick={() => setSidebarCollapsed((prev) => !prev)}
          className="hidden lg:flex p-1.5 rounded-sm bg-[#111113] border border-[#2B2B31] text-[#8E8E96] hover:text-[#ECE8E1] hover:border-[#F95700] transition cursor-pointer"
          title={collapsed ? "Perluas Sidebar" : "Kecilkan Sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-3.5 h-3.5" />
          ) : (
            <PanelLeftClose className="w-3.5 h-3.5" />
          )}
        </button>

        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-sm bg-[#111113] border border-[#2B2B31] text-[#8E8E96] hover:text-[#ECE8E1] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
        {NAV_GROUPS.map((section) => (
          <div key={section.group} className="space-y-1">
            {!collapsed && (
              <p className="px-2.5 pb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5C5C64]">
                {section.group}
              </p>
            )}
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelectModule(item.id)}
                  title={collapsed ? `${item.code} · ${item.label}` : undefined}
                  className={`w-full flex items-center gap-2.5 rounded-sm border transition cursor-pointer ${
                    collapsed ? "justify-center px-2 py-2.5" : "px-2.5 py-2"
                  } ${
                    isActive
                      ? "bg-[#202025] border-[#F95700] text-[#ECE8E1]"
                      : "bg-transparent border-transparent text-[#8E8E96] hover:bg-[#1C1C20] hover:text-[#ECE8E1]"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 shrink-0 ${
                      collapsed ? "hidden" : "block"
                    } ${isActive ? "bg-[#F95700]" : "bg-[#2E2E35]"}`}
                  />
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-[#F95700]" : "text-[#6C6C73]"
                    }`}
                  />
                  {!collapsed && (
                    <>
                      <span className="text-xs font-medium truncate flex-1 text-left">
                        {item.label}
                      </span>
                      {!item.ready ? (
                        <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded-xs bg-[#111113] border border-[#2B2B31] text-[#6C6C73]">
                          WIP
                        </span>
                      ) : (
                        <span
                          className={`font-mono text-[10px] ${
                            isActive
                              ? "text-[#F95700] font-bold"
                              : "text-[#52525A]"
                          }`}
                        >
                          {item.code}
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Bottom Utility Dock */}
      <div className="p-2.5 border-t border-[#27272C] bg-[#111113] space-y-2 shrink-0">
        <button
          onClick={() => {
            setIsCheatSheetOpen(true);
            setMobileMenuOpen(false);
          }}
          title="Buka CIDR Cheat Sheet (Tekan C)"
          className={`w-full flex items-center rounded-sm bg-[#18181B] hover:bg-[#202025] border border-[#2B2B31] hover:border-[#F95700] text-[#D4D0C8] hover:text-[#ECE8E1] transition cursor-pointer ${
            collapsed ? "justify-center p-2.5" : "justify-between px-3 py-2"
          }`}
        >
          <span className="flex items-center gap-2">
            <BookOpen className="w-3.5 h-3.5 text-[#F95700]" />
            {!collapsed && (
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">
                Cheat Sheet
              </span>
            )}
          </span>
          {!collapsed && (
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-xs bg-[#0B0B0D] border border-[#2B2B31] text-[#7A7A82]">
              C
            </kbd>
          )}
        </button>

        {!collapsed && (
          <div className="px-2 py-1 flex items-center justify-between font-mono text-[10px] text-[#5C5C64]">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-[#22C55E]" />
              <span>SYS READY</span>
            </span>
            <span>KEYS [1–8]</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {view === "landing" ? (
        <LandingPage
          onLaunchModule={handleLaunchModule}
          onOpenCheatSheet={() => setIsCheatSheetOpen(true)}
        />
      ) : (
        <div className="min-h-screen bg-[#111113] text-[#ECE8E1] flex relative">
          <div className="pointer-events-none fixed inset-0 bg-hw-grid opacity-90" />

          {/* Desktop Left Sidebar */}
          <aside
            className={`hidden lg:flex flex-col sticky top-0 h-screen bg-[#141417] border-r border-[#27272C] z-30 shrink-0 transition-all duration-200 ${
              sidebarCollapsed ? "w-16" : "w-64"
            }`}
          >
            {renderSidebarNav(sidebarCollapsed)}
          </aside>

          {/* Mobile Slide-Over Sidebar */}
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <div
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-black/75"
              />
              <aside className="relative z-10 w-72 max-w-[85vw] bg-[#141417] border-r border-[#2B2B31] h-full shadow-2xl">
                {renderSidebarNav(false)}
              </aside>
            </div>
          )}

          {/* Main Workstation Column */}
          <div className="relative z-10 flex-1 min-w-0 flex flex-col min-h-screen">
            <header className="sticky top-0 z-20 h-16 border-b border-[#27272C] bg-[#111113]/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => setMobileMenuOpen(true)}
                  className="lg:hidden p-2 rounded-sm bg-[#18181B] border border-[#2B2B31] text-[#ECE8E1] hover:border-[#F95700] cursor-pointer"
                  aria-label="Buka menu navigasi"
                >
                  <Menu className="w-4 h-4" />
                </button>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#18181B] border border-[#2B2B31] text-[#F95700]">
                      MOD-{activeModule.code}
                    </span>
                    <h1 className="font-semibold text-sm sm:text-base text-[#ECE8E1] truncate">
                      {activeModule.label}
                    </h1>
                  </div>
                  <p className="text-[11px] text-[#7A7A82] truncate hidden sm:block">
                    {activeModule.desc}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleGoHome}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1.5 rounded-sm bg-[#18181B] border border-[#2B2B31] hover:border-[#F95700] text-[#9B9BA3] hover:text-[#ECE8E1] transition cursor-pointer"
                  title="Kembali ke Landing Page"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Home</span>
                </button>

                <button
                  onClick={handleCopyShareLink}
                  className="hidden md:inline-flex items-center gap-2 font-mono text-[11px] text-[#9B9BA3] hover:text-[#ECE8E1] bg-[#18181B] border border-[#2B2B31] hover:border-[#F95700] px-3 py-1.5 rounded-sm transition cursor-pointer"
                  title="Salin tautan langsung ke modul ini"
                >
                  <span className="w-1.5 h-1.5 bg-[#F95700]" />
                  <span>ip-concepting.adityadarma.site</span>
                  <Link2 className="w-3.5 h-3.5 text-[#6C6C73]" />
                </button>

                <button
                  onClick={() => setIsCheatSheetOpen(true)}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider px-3 py-1.5 rounded-sm bg-[#18181B] border border-[#2B2B31] hover:border-[#F95700] text-[#ECE8E1] transition cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#F95700]" />
                  <span className="hidden sm:inline">CIDR Ref</span>
                </button>
              </div>
            </header>

            <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
              <div key={activeTab} className="animate-fade-in">
                {activeTab === "ipv4" && (
                  <Ipv4Calculator onNotify={showToast} />
                )}
                {activeTab === "binary" && <BinaryLab onNotify={showToast} />}
                {activeTab === "vlsm" && <VlsmPlanner onNotify={showToast} />}
                {activeTab === "supernet" && (
                  <SupernetCalculator onNotify={showToast} />
                )}
                {activeTab === "splitter" && (
                  <SubnetSplitter onNotify={showToast} />
                )}
                {activeTab === "drill" && (
                  <SubnettingDrill onNotify={showToast} />
                )}
                {activeTab === "arcade" && (
                  <NetworkArcade onNotify={showToast} />
                )}
                {activeTab === "simulator" && (
                  <PacketSimulator onNotify={showToast} />
                )}
                {activeTab === "ipv6" && (
                  <div className="rounded-md border border-dashed border-[#34343B] bg-[#18181B] p-14 text-center space-y-2">
                    <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-sm bg-[#F95700]/15 border border-[#F95700]/40 text-[#F95700]">
                      MOD-09 // IN DEVELOPMENT
                    </span>
                    <p className="text-sm font-semibold text-[#ECE8E1]">
                      IPv6 Toolkit sedang disiapkan
                    </p>
                    <p className="text-xs text-[#8E8E96] max-w-sm mx-auto">
                      Akan mencakup kompresi/ekspansi alamat IPv6, kalkulator
                      subnet /64, dan generator EUI-64.
                    </p>
                  </div>
                )}
              </div>

              <Footer />
            </main>
          </div>
        </div>
      )}

      <CheatSheetDrawer
        open={isCheatSheetOpen}
        onClose={() => setIsCheatSheetOpen(false)}
        onNotify={showToast}
      />

      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 animate-toast-in">
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-sm bg-[#18181B] border border-[#F95700] shadow-[0_12px_28px_rgba(0,0,0,0.75)] text-xs font-mono text-[#ECE8E1]">
            <span className="w-4 h-4 rounded-xs bg-[#F95700] text-[#111113] flex items-center justify-center shrink-0">
              <Check className="w-3 h-3 stroke-[3]" />
            </span>
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </>
  );
}
