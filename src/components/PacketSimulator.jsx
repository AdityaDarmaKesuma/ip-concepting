import { useState, useEffect, useMemo } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Activity,
  Monitor,
  Router as RouterIcon,
  Network,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Layers,
  ArrowRight,
  Cpu,
} from "lucide-react";
import {
  SIM_PRESETS,
  NODE_MACS,
  simulatePacketJourney,
} from "../utils/packetSim";

const L3_COORDS = {
  pcA: { x: 10, y: 54 },
  sw1: { x: 30, y: 54 },
  r1: { x: 50, y: 54 },
  sw2: { x: 70, y: 54 },
  pcB: { x: 90, y: 54 },
};

const L2_COORDS = {
  pcA: { x: 16, y: 72 },
  sw1: { x: 50, y: 72 },
  pcB: { x: 84, y: 72 },
  r1: { x: 50, y: 22 },
};

const SPEED_OPTIONS = [
  { label: "0.7x", ms: 2400 },
  { label: "1.0x", ms: 1650 },
  { label: "1.5x", ms: 1050 },
];

function cloneConfig(cfg) {
  return JSON.parse(JSON.stringify(cfg));
}

export default function PacketSimulator({ onNotify }) {
  const [activePresetId, setActivePresetId] = useState(SIM_PRESETS[0].id);
  const [config, setConfig] = useState(() =>
    cloneConfig(SIM_PRESETS[0].config),
  );
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1650);
  const [showEditor, setShowEditor] = useState(false);

  const simulation = useMemo(() => simulatePacketJourney(config), [config]);
  const totalSteps = simulation.steps.length;
  const safeStepIdx = totalSteps > 0 ? Math.min(stepIdx, totalSteps - 1) : 0;
  const currentStep = simulation.steps[safeStepIdx] || null;

  // Auto-play step timer
  useEffect(() => {
    if (!isPlaying || !simulation.valid || totalSteps === 0) return;

    if (safeStepIdx >= totalSteps - 1) {
      setIsPlaying(false);
      return;
    }

    const timer = setTimeout(() => {
      setStepIdx((prev) => Math.min(totalSteps - 1, prev + 1));
    }, speedMs);

    return () => clearTimeout(timer);
  }, [isPlaying, safeStepIdx, totalSteps, speedMs, simulation.valid]);

  const handleSelectPreset = (preset) => {
    setActivePresetId(preset.id);
    setConfig(cloneConfig(preset.config));
    setStepIdx(0);
    setIsPlaying(true);
    onNotify?.(`MEMUAT SKENARIO: ${preset.label.toUpperCase()}`);
  };

  const handlePlayToggle = () => {
    if (!simulation.valid || totalSteps === 0) return;
    if (!isPlaying && safeStepIdx >= totalSteps - 1) {
      setStepIdx(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    setStepIdx(0);
  };

  const updateField = (section, field, value) => {
    setActivePresetId("custom");
    setIsPlaying(false);
    setStepIdx(0);
    setConfig((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  const handleTopologyToggle = (topo) => {
    setActivePresetId("custom");
    setIsPlaying(false);
    setStepIdx(0);
    setConfig((prev) => ({ ...prev, topology: topo }));
  };

  const coords = config.topology === "l3" ? L3_COORDS : L2_COORDS;
  const fromCoord = currentStep
    ? coords[currentStep.fromNode] || coords.pcA
    : coords.pcA;
  const toCoord = currentStep
    ? coords[currentStep.toNode] || coords.pcA
    : coords.pcA;
  const isMoving = currentStep && currentStep.fromNode !== currentStep.toNode;

  const isLinkActive = (a, b) => {
    if (!currentStep) return false;
    return (
      (currentStep.fromNode === a && currentStep.toNode === b) ||
      (currentStep.fromNode === b && currentStep.toNode === a)
    );
  };

  const getNodeStyle = (nodeId) => {
    if (!currentStep) return "bg-[#18181B] border-[#2B2B31] text-[#D4D0C8]";
    const isTarget = currentStep.toNode === nodeId;
    const isSource = currentStep.fromNode === nodeId;

    if (isTarget && currentStep.status === "error") {
      return "bg-[#291314] border-[#EF4444] text-[#FCA5A5] shadow-[0_0_20px_rgba(239,68,68,0.28)]";
    }
    if (isTarget && currentStep.status === "success") {
      return "bg-[#13261A] border-[#22C55E] text-[#86EFAC] shadow-[0_0_20px_rgba(34,197,94,0.25)]";
    }
    if (isTarget) {
      return "bg-[#231812] border-[#F95700] text-[#ECE8E1] shadow-[0_0_20px_rgba(249,87,0,0.25)]";
    }
    if (isSource) {
      return "bg-[#1D1D22] border-[#52525B] text-[#ECE8E1]";
    }
    return "bg-[#141417] border-[#27272C] text-[#8E8E96]";
  };

  const packetPillColor =
    currentStep?.status === "error"
      ? "bg-[#EF4444] text-white border-[#FCA5A5]"
      : currentStep?.status === "success"
        ? "bg-[#22C55E] text-[#0A180F] border-[#86EFAC]"
        : currentStep?.status === "warn"
          ? "bg-[#F59E0B] text-[#111113] border-[#FDE68A]"
          : "bg-[#F95700] text-[#111113] border-[#FF9E66]";

  return (
    <div className="space-y-5">
      {/* Inline Keyframes untuk animasi paket presisi */}
      <style>{`
        @keyframes hwPacketGlide {
          0% {
            left: var(--px-from);
            top: var(--py-from);
            opacity: 0.75;
            transform: translate(-50%, -50%) scale(0.92);
          }
          18% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1.06);
          }
          100% {
            left: var(--px-to);
            top: var(--py-to);
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
          }
        }
        @keyframes hwNodePulse {
          0%, 100% { transform: translate(-50%, -50%) scale(1); }
          50% { transform: translate(-50%, -50%) scale(1.1); }
        }
      `}</style>

      {/* SECTION 01: SCENARIO PRESETS & PLAYBACK BAR */}
      <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F95700] text-[#111113]">
              01
            </span>
            <Activity className="w-3.5 h-3.5 text-[#8E8E96]" />
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
              PACKET JOURNEY &amp; MISCONFIG SIMULATOR
            </h2>
          </div>

          <button
            onClick={() => setShowEditor((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider px-3 py-1 rounded-sm border transition cursor-pointer ${
              showEditor
                ? "bg-[#F95700] text-[#111113] border-[#F95700]"
                : "bg-[#111113] text-[#D4D0C8] border-[#2B2B31] hover:border-[#F95700]"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{showEditor ? "Tutup Config IP" : "Edit Config IP"}</span>
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* 4 Scenario Presets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {SIM_PRESETS.map((preset) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset)}
                  className={`p-3 rounded-sm border text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                    active
                      ? "bg-[#202025] border-[#F95700]"
                      : "bg-[#111113] border-[#27272C] hover:border-[#52525B]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#ECE8E1]">
                      {preset.label}
                    </span>
                    <span
                      className={`font-mono text-[9px] font-bold px-1.5 py-0.5 rounded-xs ${
                        preset.badge === "PASS"
                          ? "bg-[#13261A] text-[#4ADE80] border border-[#22C55E]/40"
                          : "bg-[#291314] text-[#FCA5A5] border border-[#EF4444]/40"
                      }`}
                    >
                      {preset.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8E8E96] leading-snug">
                    {preset.desc}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Collapsible Sandbox Config Editor */}
          {showEditor && (
            <div className="rounded-sm bg-[#0B0B0D] border border-[#2B2B31] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#232328]">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#F95700]">
                  SANDBOX TOPOLOGY &amp; IP CONFIGURATION
                </span>
                <div className="inline-flex p-0.5 rounded-sm bg-[#141417] border border-[#2B2B31]">
                  {[
                    { id: "l3", label: "L3 Routed (2 LAN + R1)" },
                    { id: "l2", label: "L2 Switch (1 LAN)" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => handleTopologyToggle(t.id)}
                      className={`px-2.5 py-1 rounded-xs font-mono text-[10px] font-semibold transition cursor-pointer ${
                        config.topology === t.id
                          ? "bg-[#F95700] text-[#111113]"
                          : "text-[#8E8E96] hover:text-[#ECE8E1]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 font-mono">
                {/* PC-A Config */}
                <div className="rounded-sm bg-[#141417] border border-[#27272C] p-3.5 space-y-2.5">
                  <p className="text-[10px] font-bold uppercase text-[#ECE8E1]">
                    PC-A (SOURCE HOST)
                  </p>
                  <div className="grid grid-cols-[1fr_64px] gap-2">
                    <input
                      type="text"
                      value={config.pcA.ip}
                      onChange={(e) => updateField("pcA", "ip", e.target.value)}
                      placeholder="IP PC-A"
                      className="bg-[#0B0B0D] border border-[#2B2B31] focus:border-[#F95700] rounded-xs px-2.5 py-1.5 text-xs text-[#ECE8E1] focus:outline-none"
                    />
                    <div className="flex items-center bg-[#0B0B0D] border border-[#2B2B31] rounded-xs px-2">
                      <span className="text-[#F95700] text-xs">/</span>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={config.pcA.cidr}
                        onChange={(e) =>
                          updateField("pcA", "cidr", Number(e.target.value))
                        }
                        className="w-full bg-transparent py-1.5 pl-1 text-xs text-[#ECE8E1] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[9px] text-[#6C6C73] mb-1">
                      DEFAULT GATEWAY
                    </label>
                    <input
                      type="text"
                      value={config.pcA.gateway}
                      onChange={(e) =>
                        updateField("pcA", "gateway", e.target.value)
                      }
                      className="w-full bg-[#0B0B0D] border border-[#2B2B31] focus:border-[#F95700] rounded-xs px-2.5 py-1.5 text-xs text-[#D4D0C8] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Router R1 Config */}
                <div className="rounded-sm bg-[#141417] border border-[#27272C] p-3.5 space-y-2.5">
                  <p className="text-[10px] font-bold uppercase text-[#F95700]">
                    ROUTER R1 INTERFACES
                  </p>
                  <div>
                    <label className="block text-[9px] text-[#6C6C73] mb-1">
                      G0/0 (LAN A)
                    </label>
                    <div className="grid grid-cols-[1fr_64px] gap-2">
                      <input
                        type="text"
                        value={config.r1.lanAIp}
                        onChange={(e) =>
                          updateField("r1", "lanAIp", e.target.value)
                        }
                        className="bg-[#0B0B0D] border border-[#2B2B31] focus:border-[#F95700] rounded-xs px-2.5 py-1.5 text-xs text-[#ECE8E1] focus:outline-none"
                      />
                      <div className="flex items-center bg-[#0B0B0D] border border-[#2B2B31] rounded-xs px-2">
                        <span className="text-[#F95700] text-xs">/</span>
                        <input
                          type="number"
                          min="1"
                          max="30"
                          value={config.r1.lanACidr}
                          onChange={(e) =>
                            updateField(
                              "r1",
                              "lanACidr",
                              Number(e.target.value),
                            )
                          }
                          className="w-full bg-transparent py-1.5 pl-1 text-xs text-[#ECE8E1] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                  {config.topology === "l3" && (
                    <div>
                      <label className="block text-[9px] text-[#6C6C73] mb-1">
                        G0/1 (LAN B)
                      </label>
                      <div className="grid grid-cols-[1fr_64px] gap-2">
                        <input
                          type="text"
                          value={config.r1.lanBIp}
                          onChange={(e) =>
                            updateField("r1", "lanBIp", e.target.value)
                          }
                          className="bg-[#0B0B0D] border border-[#2B2B31] focus:border-[#F95700] rounded-xs px-2.5 py-1.5 text-xs text-[#ECE8E1] focus:outline-none"
                        />
                        <div className="flex items-center bg-[#0B0B0D] border border-[#2B2B31] rounded-xs px-2">
                          <span className="text-[#F95700] text-xs">/</span>
                          <input
                            type="number"
                            min="1"
                            max="30"
                            value={config.r1.lanBCidr}
                            onChange={(e) =>
                              updateField(
                                "r1",
                                "lanBCidr",
                                Number(e.target.value),
                              )
                            }
                            className="w-full bg-transparent py-1.5 pl-1 text-xs text-[#ECE8E1] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* PC-B Config */}
                <div className="rounded-sm bg-[#141417] border border-[#27272C] p-3.5 space-y-2.5">
                  <p className="text-[10px] font-bold uppercase text-[#ECE8E1]">
                    PC-B (DESTINATION HOST)
                  </p>
                  <div className="grid grid-cols-[1fr_64px] gap-2">
                    <input
                      type="text"
                      value={config.pcB.ip}
                      onChange={(e) => updateField("pcB", "ip", e.target.value)}
                      placeholder="IP PC-B"
                      className="bg-[#0B0B0D] border border-[#2B2B31] focus:border-[#F95700] rounded-xs px-2.5 py-1.5 text-xs text-[#ECE8E1] focus:outline-none"
                    />
                    <div className="flex items-center bg-[#0B0B0D] border border-[#2B2B31] rounded-xs px-2">
                      <span className="text-[#F95700] text-xs">/</span>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={config.pcB.cidr}
                        onChange={(e) =>
                          updateField("pcB", "cidr", Number(e.target.value))
                        }
                        className="w-full bg-transparent py-1.5 pl-1 text-xs text-[#ECE8E1] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[9px] text-[#6C6C73] mb-1">
                      DEFAULT GATEWAY
                    </label>
                    <input
                      type="text"
                      value={config.pcB.gateway}
                      onChange={(e) =>
                        updateField("pcB", "gateway", e.target.value)
                      }
                      className="w-full bg-[#0B0B0D] border border-[#2B2B31] focus:border-[#F95700] rounded-xs px-2.5 py-1.5 text-xs text-[#D4D0C8] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Validasi Error Input */}
      {!simulation.valid ? (
        <div className="rounded-sm border border-[#DC2626] bg-[#291314] text-[#FCA5A5] p-4 text-xs sm:text-sm font-mono">
          ERR // {simulation.error}
        </div>
      ) : (
        <>
          {/* SECTION 02: ANIMATED TOPOLOGY RADAR CANVAS */}
          <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
            {/* Transport Playback Controls */}
            <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePlayToggle}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-sm bg-[#F95700] hover:bg-[#FF6B1A] text-[#111113] active:translate-y-px transition cursor-pointer"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      <span>PAUSE</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>
                        {safeStepIdx >= totalSteps - 1
                          ? "REPLAY PING"
                          : "SEND PACKET"}
                      </span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIdx((prev) => Math.max(0, prev - 1));
                  }}
                  disabled={safeStepIdx === 0}
                  className="p-1.5 rounded-sm bg-[#111113] border border-[#2B2B31] text-[#D4D0C8] hover:border-[#F95700] disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
                  title="Step Sebelumnya"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIdx((prev) => Math.min(totalSteps - 1, prev + 1));
                  }}
                  disabled={safeStepIdx >= totalSteps - 1}
                  className="p-1.5 rounded-sm bg-[#111113] border border-[#2B2B31] text-[#D4D0C8] hover:border-[#F95700] disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
                  title="Step Berikutnya"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={handleReset}
                  className="p-1.5 rounded-sm bg-[#111113] border border-[#2B2B31] text-[#8E8E96] hover:text-[#ECE8E1] hover:border-[#F95700] transition cursor-pointer"
                  title="Reset ke Step 1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex p-0.5 rounded-sm bg-[#0B0B0D] border border-[#2B2B31]">
                  {SPEED_OPTIONS.map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setSpeedMs(opt.ms)}
                      className={`px-2 py-0.5 rounded-xs font-mono text-[10px] font-semibold transition cursor-pointer ${
                        speedMs === opt.ms
                          ? "bg-[#ECE8E1] text-[#111113]"
                          : "text-[#6C6C73] hover:text-[#ECE8E1]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <span className="font-mono text-xs text-[#D4D0C8]">
                  STEP{" "}
                  <strong className="text-[#F95700]">{safeStepIdx + 1}</strong>{" "}
                  / {totalSteps}
                </span>
              </div>
            </div>

            {/* Interactive SVG + Hardware Nodes Canvas */}
            <div className="p-4 sm:p-5 bg-[#0B0B0D] overflow-x-auto">
              <div className="relative min-w-[680px] w-full aspect-[880/250] rounded-sm border border-[#232328] bg-[#0F0F12] overflow-hidden">
                {/* Subtle Scope Grid */}
                <div className="pointer-events-none absolute inset-0 bg-hw-grid opacity-70" />

                {/* Topology Badge */}
                <div className="absolute top-3 left-3 z-10 flex items-center gap-2 font-mono text-[10px] px-2.5 py-1 rounded-xs bg-[#141417]/90 border border-[#27272C] text-[#8E8E96]">
                  <span
                    className={`w-1.5 h-1.5 ${
                      simulation.outcome === "success"
                        ? "bg-[#22C55E]"
                        : "bg-[#EF4444]"
                    }`}
                  />
                  <span>
                    {config.topology === "l3"
                      ? "TOPOLOGY // L3 ROUTED (2 BROADCAST DOMAINS)"
                      : "TOPOLOGY // L2 SWITCH FABRIC (1 LAN)"}
                  </span>
                </div>

                {/* SVG Connection Cables */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  {config.topology === "l3" ? (
                    <>
                      {[
                        ["pcA", "sw1"],
                        ["sw1", "r1"],
                        ["r1", "sw2"],
                        ["sw2", "pcB"],
                      ].map(([a, b]) => {
                        const active = isLinkActive(a, b);
                        return (
                          <line
                            key={`${a}-${b}`}
                            x1={L3_COORDS[a].x}
                            y1={L3_COORDS[a].y}
                            x2={L3_COORDS[b].x}
                            y2={L3_COORDS[b].y}
                            stroke={active ? "#F95700" : "#2E2E36"}
                            strokeWidth={active ? "0.9" : "0.45"}
                            strokeDasharray={active ? "none" : "1.2 1.2"}
                          />
                        );
                      })}
                    </>
                  ) : (
                    <>
                      {[
                        ["pcA", "sw1"],
                        ["sw1", "pcB"],
                        ["sw1", "r1"],
                      ].map(([a, b]) => {
                        const active = isLinkActive(a, b);
                        return (
                          <line
                            key={`${a}-${b}`}
                            x1={L2_COORDS[a].x}
                            y1={L2_COORDS[a].y}
                            x2={L2_COORDS[b].x}
                            y2={L2_COORDS[b].y}
                            stroke={active ? "#F95700" : "#2E2E36"}
                            strokeWidth={active ? "0.9" : "0.45"}
                            strokeDasharray={active ? "none" : "1.2 1.2"}
                          />
                        );
                      })}
                    </>
                  )}
                </svg>

                {/* NODE: PC-A */}
                <div
                  style={{ left: `${coords.pcA.x}%`, top: `${coords.pcA.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-[132px] rounded-sm border p-2.5 transition-all duration-200 z-10 ${getNodeStyle("pcA")}`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="font-bold">PC-A</span>
                    <Monitor className="w-3.5 h-3.5 text-[#F95700]" />
                  </div>
                  <p className="font-mono text-[11px] font-bold text-[#ECE8E1] mt-1">
                    {config.pcA.ip}/{config.pcA.cidr}
                  </p>
                  <p className="font-mono text-[9px] text-[#6C6C73] mt-0.5">
                    GW: {config.pcA.gateway}
                  </p>
                </div>

                {/* NODE: SW-1 */}
                <div
                  style={{ left: `${coords.sw1.x}%`, top: `${coords.sw1.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-[108px] rounded-sm border p-2.5 text-center transition-all duration-200 z-10 ${getNodeStyle("sw1")}`}
                >
                  <div className="flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold">
                    <Network className="w-3.5 h-3.5 text-[#F95700]" />
                    <span>SW-1</span>
                  </div>
                  <p className="font-mono text-[9px] text-[#6C6C73] mt-1">
                    L2 SWITCH
                  </p>
                </div>

                {/* NODE: R1 (ROUTER) */}
                <div
                  style={{ left: `${coords.r1.x}%`, top: `${coords.r1.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-[144px] rounded-sm border p-2.5 transition-all duration-200 z-10 ${getNodeStyle("r1")}`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="font-bold">R1 (ROUTER)</span>
                    <RouterIcon className="w-3.5 h-3.5 text-[#F95700]" />
                  </div>
                  <p className="font-mono text-[9px] text-[#D4D0C8] mt-1">
                    G0/0: {config.r1.lanAIp}/{config.r1.lanACidr}
                  </p>
                  {config.topology === "l3" && (
                    <p className="font-mono text-[9px] text-[#D4D0C8]">
                      G0/1: {config.r1.lanBIp}/{config.r1.lanBCidr}
                    </p>
                  )}
                </div>

                {/* NODE: SW-2 (Hanya di L3) */}
                {config.topology === "l3" && (
                  <div
                    style={{
                      left: `${coords.sw2.x}%`,
                      top: `${coords.sw2.y}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-[108px] rounded-sm border p-2.5 text-center transition-all duration-200 z-10 ${getNodeStyle("sw2")}`}
                  >
                    <div className="flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold">
                      <Network className="w-3.5 h-3.5 text-[#F95700]" />
                      <span>SW-2</span>
                    </div>
                    <p className="font-mono text-[9px] text-[#6C6C73] mt-1">
                      L2 SWITCH
                    </p>
                  </div>
                )}

                {/* NODE: PC-B */}
                <div
                  style={{ left: `${coords.pcB.x}%`, top: `${coords.pcB.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-[132px] rounded-sm border p-2.5 transition-all duration-200 z-10 ${getNodeStyle("pcB")}`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="font-bold">PC-B</span>
                    <Monitor className="w-3.5 h-3.5 text-[#F95700]" />
                  </div>
                  <p className="font-mono text-[11px] font-bold text-[#ECE8E1] mt-1">
                    {config.pcB.ip}/{config.pcB.cidr}
                  </p>
                  <p className="font-mono text-[9px] text-[#6C6C73] mt-0.5">
                    GW: {config.pcB.gateway}
                  </p>
                </div>

                {/* ANIMATED PACKET CAPSULE */}
                {currentStep && (
                  <div
                    key={`${activePresetId}-${config.topology}-${safeStepIdx}`}
                    style={{
                      "--px-from": `${fromCoord.x}%`,
                      "--py-from": `${Math.max(10, fromCoord.y - 20)}%`,
                      "--px-to": `${toCoord.x}%`,
                      "--py-to": `${Math.max(10, toCoord.y - 20)}%`,
                      left: `${toCoord.x}%`,
                      top: `${Math.max(10, toCoord.y - 20)}%`,
                      animation: isMoving
                        ? "hwPacketGlide 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards"
                        : "hwNodePulse 1.1s ease-in-out infinite",
                    }}
                    className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-xs border font-mono text-[10px] font-bold tracking-wider shadow-[0_6px_18px_rgba(0,0,0,0.8)] whitespace-nowrap ${packetPillColor}`}
                  >
                    {currentStep.packetLabel}
                  </div>
                )}
              </div>
            </div>

            {/* Active Step Diagnostic Banner */}
            {currentStep && (
              <div
                className={`px-4 sm:px-5 py-4 border-t border-[#27272C] flex items-start gap-3 ${
                  currentStep.status === "error"
                    ? "bg-[#291314]/80"
                    : currentStep.status === "success"
                      ? "bg-[#13261A]/80"
                      : "bg-[#141417]"
                }`}
              >
                {currentStep.status === "error" ? (
                  <AlertTriangle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
                ) : currentStep.status === "success" ? (
                  <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0 mt-0.5" />
                ) : (
                  <Cpu className="w-5 h-5 text-[#F95700] shrink-0 mt-0.5" />
                )}

                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-xs bg-[#0B0B0D] border border-[#2B2B31] text-[#F95700]">
                      STEP {String(currentStep.index).padStart(2, "0")} ·{" "}
                      {currentStep.phase}
                    </span>
                    <h3 className="text-sm font-bold text-[#ECE8E1]">
                      {currentStep.title}
                    </h3>
                  </div>
                  <p className="text-xs text-[#D4D0C8] leading-relaxed">
                    {currentStep.detail}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* SECTION 03: LIVE L2/L3 HEADER INSPECTOR + BITWISE ANDING */}
          {currentStep && (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Layer 2 Ethernet Frame */}
              <div className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#27272C] bg-[#141417] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-[#F95700]" />
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D4D0C8]">
                      LAYER 2 // ETHERNET FRAME
                    </span>
                  </div>
                  {currentStep.l2?.rewritten && (
                    <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded-xs bg-[#F95700] text-[#111113]">
                      MAC REWRITTEN BY R1
                    </span>
                  )}
                </div>

                <div className="p-4 font-mono">
                  {!currentStep.l2 ? (
                    <p className="text-xs text-[#6C6C73]">
                      Belum dienkapsulasi ke Frame Layer 2 pada tahap ini.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
                        <div
                          className={`rounded-sm bg-[#0B0B0D] border p-2.5 ${
                            currentStep.l2.rewritten
                              ? "border-[#F95700]"
                              : "border-[#27272C]"
                          }`}
                        >
                          <p className="text-[9px] text-[#6C6C73] uppercase">
                            SRC_MAC
                          </p>
                          <p className="text-xs font-bold text-[#ECE8E1] mt-0.5">
                            {currentStep.l2.srcMac}
                          </p>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#F95700] hidden sm:block" />
                        <div
                          className={`rounded-sm bg-[#0B0B0D] border p-2.5 ${
                            currentStep.l2.rewritten
                              ? "border-[#F95700]"
                              : "border-[#27272C]"
                          }`}
                        >
                          <p className="text-[9px] text-[#6C6C73] uppercase">
                            DST_MAC
                          </p>
                          <p className="text-xs font-bold text-[#F95700] mt-0.5">
                            {currentStep.l2.dstMac}
                          </p>
                        </div>
                      </div>
                      <p className="text-[11px] text-[#8E8E96]">
                        ETHERTYPE:{" "}
                        <strong className="text-[#D4D0C8]">
                          {currentStep.l2.type}
                        </strong>
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Layer 3 IPv4 Packet */}
              <div className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#27272C] bg-[#141417] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-[#ECE8E1]" />
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D4D0C8]">
                      LAYER 3 // IPv4 PACKET
                    </span>
                  </div>
                  {currentStep.l3?.ttlChanged && (
                    <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded-xs bg-[#231D11] border border-[#6B4E16] text-[#FCD34D]">
                      TTL DECREMENTED (-1)
                    </span>
                  )}
                </div>

                <div className="p-4 font-mono">
                  {!currentStep.l3 ? (
                    <p className="text-xs text-[#6C6C73]">
                      Tidak ada header IPv4 pada tahap ini.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
                        <div className="rounded-sm bg-[#0B0B0D] border border-[#27272C] p-2.5">
                          <p className="text-[9px] text-[#6C6C73] uppercase">
                            SRC_IP
                          </p>
                          <p className="text-xs font-bold text-[#ECE8E1] mt-0.5">
                            {currentStep.l3.srcIp}
                          </p>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#8E8E96] hidden sm:block" />
                        <div className="rounded-sm bg-[#0B0B0D] border border-[#27272C] p-2.5">
                          <p className="text-[9px] text-[#6C6C73] uppercase">
                            DST_IP
                          </p>
                          <p className="text-xs font-bold text-[#ECE8E1] mt-0.5">
                            {currentStep.l3.dstIp}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8E8E96]">
                        <span>
                          PROTO:{" "}
                          <strong className="text-[#D4D0C8]">
                            {currentStep.l3.protocol}
                          </strong>
                        </span>
                        <span>
                          TTL:{" "}
                          <strong
                            className={
                              currentStep.l3.ttlChanged
                                ? "text-[#FCD34D]"
                                : "text-[#ECE8E1]"
                            }
                          >
                            {currentStep.l3.ttl}
                          </strong>
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Bitwise ANDing Proof Box (Muncul pada step ANDING) */}
              {currentStep.anding && (
                <div className="lg:col-span-2 rounded-md bg-[#141417] border border-[#F95700]/40 p-4 font-mono text-xs space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#F95700]">
                    BITWISE ANDING PROOF // {currentStep.anding.host} (MASK /
                    {currentStep.anding.cidr} = {currentStep.anding.mask})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="rounded-sm bg-[#0B0B0D] border border-[#27272C] p-3">
                      <span className="text-[#6C6C73]">SRC NET: </span>
                      <span className="text-[#D4D0C8]">
                        {currentStep.anding.srcIp} &amp;{" "}
                        {currentStep.anding.mask} ={" "}
                      </span>
                      <strong className="text-[#ECE8E1]">
                        {currentStep.anding.srcNet}
                      </strong>
                    </div>
                    <div className="rounded-sm bg-[#0B0B0D] border border-[#27272C] p-3">
                      <span className="text-[#6C6C73]">DST NET: </span>
                      <span className="text-[#D4D0C8]">
                        {currentStep.anding.dstIp} &amp;{" "}
                        {currentStep.anding.mask} ={" "}
                      </span>
                      <strong
                        className={
                          currentStep.anding.isLocal
                            ? "text-[#4ADE80]"
                            : "text-[#F95700]"
                        }
                      >
                        {currentStep.anding.dstNet}
                      </strong>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* SECTION 04: CLICKABLE PACKET TRACE TIMELINE */}
          <section className="rounded-md bg-[#18181B] border border-[#2B2B31] overflow-hidden">
            <div className="px-4 sm:px-5 py-3 border-b border-[#27272C] bg-[#141417] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#27272C] text-[#D4D0C8]">
                  02
                </span>
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4D0C8]">
                  PACKET TRACE LOG (KLIK STEP UNTUK INSPEKSI)
                </h3>
              </div>

              <span
                className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-xs ${
                  simulation.outcome === "success"
                    ? "bg-[#13261A] text-[#4ADE80] border border-[#22C55E]/40"
                    : "bg-[#291314] text-[#FCA5A5] border border-[#EF4444]/40"
                }`}
              >
                {simulation.summary}
              </span>
            </div>

            <div className="divide-y divide-[#232328]">
              {simulation.steps.map((step, idx) => {
                const active = idx === safeStepIdx;
                return (
                  <button
                    key={step.index}
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx(idx);
                    }}
                    className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 transition cursor-pointer ${
                      active ? "bg-[#202025]" : "hover:bg-[#1C1C20]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-xs font-mono text-[10px] font-bold flex items-center justify-center shrink-0 ${
                          active
                            ? "bg-[#F95700] text-[#111113]"
                            : step.status === "error"
                              ? "bg-[#291314] text-[#FCA5A5] border border-[#EF4444]/40"
                              : step.status === "success"
                                ? "bg-[#13261A] text-[#4ADE80] border border-[#22C55E]/40"
                                : "bg-[#111113] text-[#6C6C73] border border-[#27272C]"
                        }`}
                      >
                        {String(step.index).padStart(2, "0")}
                      </span>
                      <span
                        className={`text-xs truncate ${
                          active
                            ? "text-[#ECE8E1] font-semibold"
                            : "text-[#9B9BA3]"
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>

                    <span className="font-mono text-[10px] uppercase text-[#6C6C73] shrink-0 hidden sm:inline">
                      {step.fromNode.toUpperCase()} →{" "}
                      {step.toNode.toUpperCase()}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Reference MAC Table */}
          <div className="rounded-sm bg-[#141417] border border-[#27272C] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#6C6C73]">
            <span>MAC REF:</span>
            <span>PC-A: {NODE_MACS.pcA}</span>
            <span>R1-G0/0: {NODE_MACS.r1LanA}</span>
            {config.topology === "l3" && (
              <span>R1-G0/1: {NODE_MACS.r1LanB}</span>
            )}
            <span>PC-B: {NODE_MACS.pcB}</span>
          </div>
        </>
      )}
    </div>
  );
}
