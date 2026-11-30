import { useState, useRef } from "react";
import { Terminal, BookOpen, Check, Link2 } from "lucide-react";
import Ipv4Calculator from "./components/Ipv4Calculator";
import BinaryLab from "./components/BinaryLab";
import VlsmPlanner from "./components/VlsmPlanner";
import SupernetCalculator from "./components/SupernetCalculator";
import SubnettingDrill from "./components/SubnettingDrill";
import SubnetSplitter from "./components/SubnetSplitter";
import CheatSheetDrawer from "./components/CheatSheetDrawer";
import Footer from "./components/Footer";

const TABS = [
  { id: "ipv4", label: "IPv4 Subnetting", ready: true },
  { id: "binary", label: "Binary Lab", ready: true },
  { id: "vlsm", label: "VLSM Planner", ready: true },
  { id: "supernet", label: "CIDR Summary", ready: true },
  { id: "drill", label: "Subnetting Drill", ready: true },
  { id: "splitter", label: "Subnet Splitter", ready: true },
  { id: "ipv6", label: "IPv6 Toolkit", ready: false },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("ipv4");
  const [isCheatSheetOpen, setIsCheatSheetOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = (message) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  };

  const handleCopyShareLink = () => {
    const shareUrl = window.location.href;
    navigator.clipboard.writeText(shareUrl);
    showToast("Link aplikasi berhasil disalin!");
  };

  return (
    <div className="min-h-screen bg-[#070709] text-zinc-100 flex flex-col relative overflow-x-hidden">
      {/* Subtle Ambient Light & Dot Grid */}
      <div className="pointer-events-none fixed inset-0 bg-dot-grid opacity-80" />
      <div className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[780px] h-[300px] bg-emerald-500/[0.06] blur-[120px] rounded-full" />

      {/* Sticky Topbar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#070709]/80 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-b from-zinc-100 to-zinc-300 text-zinc-950 flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.15)]">
              <Terminal className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="font-semibold tracking-tight text-sm text-zinc-100">
                  IP Concepting
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  v1.5
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 hidden sm:block">
                Network Engineering & Addressing Toolkit
              </p>
            </div>
          </div>

          {/* Clickable Shareable Domain Pill */}
          <button
            onClick={handleCopyShareLink}
            className="hidden md:inline-flex items-center gap-2 text-xs font-mono text-zinc-400 hover:text-zinc-100 bg-zinc-900/70 hover:bg-zinc-900 border border-white/[0.07] hover:border-emerald-500/40 px-3 py-1.5 rounded-full transition cursor-pointer group"
            title="Klik untuk menyalin tautan aktif"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>ip-concepting.adityadarma.site</span>
            <Link2 className="w-3.5 h-3.5 text-zinc-500 group-hover:text-emerald-400 transition" />
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-7 pb-10 flex-1 space-y-7">
        {/* Bar Navigasi Tab + Tombol Cheat Sheet */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav className="inline-flex max-w-full overflow-x-auto p-1 rounded-xl bg-zinc-900/80 border border-white/[0.07] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all flex items-center gap-2 cursor-pointer ${
                    isActive
                      ? "bg-zinc-100 text-zinc-950 shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.03]"
                  }`}
                >
                  <span>{tab.label}</span>
                  {!tab.ready && (
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                        isActive
                          ? "bg-zinc-900/10 text-zinc-700"
                          : "bg-zinc-800/80 text-zinc-500"
                      }`}
                    >
                      soon
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            onClick={() => setIsCheatSheetOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium bg-zinc-900/80 hover:bg-zinc-900 text-zinc-300 hover:text-emerald-300 border border-white/[0.08] hover:border-emerald-500/40 transition cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
            <span>CIDR Cheat Sheet</span>
          </button>
        </div>

        {/* Active Module dengan transisi halus */}
        <div key={activeTab} className="animate-fade-in">
          {activeTab === "ipv4" && <Ipv4Calculator onNotify={showToast} />}
          {activeTab === "binary" && <BinaryLab />}
          {activeTab === "vlsm" && <VlsmPlanner />}
          {activeTab === "supernet" && <SupernetCalculator />}
          {activeTab === "drill" && <SubnettingDrill onNotify={showToast} />}
          {activeTab === "splitter" && <SubnetSplitter onNotify={showToast} />}
          {activeTab === "ipv6" && (
            <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-14 text-center">
              <p className="text-sm font-medium text-zinc-200">
                IPv6 Toolkit sedang disiapkan
              </p>
              <p className="text-xs text-zinc-500 mt-1.5 max-w-sm mx-auto">
                Akan mencakup kompresi/ekspansi alamat IPv6, kalkulator subnet
                /64, dan generator EUI-64.
              </p>
            </div>
          )}
        </div>
      </main>

      <div className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-6">
        <Footer />
      </div>

      {/* Slide-over Cheat Sheet Drawer */}
      <CheatSheetDrawer
        open={isCheatSheetOpen}
        onClose={() => setIsCheatSheetOpen(false)}
        onNotify={showToast}
      />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 animate-toast-in">
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-zinc-900/95 border border-emerald-500/40 shadow-[0_12px_32px_rgba(0,0,0,0.6)] text-xs font-mono text-zinc-100 backdrop-blur-md">
            <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Check className="w-3 h-3" />
            </span>
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
}
