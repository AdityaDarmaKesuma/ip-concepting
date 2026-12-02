import { calculateIpv4Subnet, ipToInt, intToIp } from "./ipv4";

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makePort(netInt, cidr) {
  const ipStr = intToIp(netInt >>> 0);
  const info = calculateIpv4Subnet(ipStr, cidr);
  return {
    network: info.network,
    cidr: info.cidr,
    notation: `${info.network}/${info.cidr}`,
    netInt: ipToInt(info.network),
    totalAddresses: info.totalAddresses,
    firstUsable: info.firstUsable,
    lastUsable: info.lastUsable,
    broadcast: info.broadcast,
  };
}

function ipMatchesPort(ipInt, port) {
  const mask = port.cidr === 0 ? 0 : (0xffffffff << (32 - port.cidr)) >>> 0;
  return (ipInt & mask) >>> 0 === (port.netInt & mask) >>> 0;
}

function randomHostInPort(port) {
  if (port.totalAddresses <= 2) return port.netInt;
  const offset = randInt(1, port.totalAddresses - 2);
  return (port.netInt + offset) >>> 0;
}

function resolveRoute(ports, dstIpInt) {
  const matches = ports
    .map((port, idx) => ({ port, idx }))
    .filter(({ port }) => ipMatchesPort(dstIpInt, port));

  if (matches.length === 0) {
    return {
      correctPortIndex: 3, // NULL0 / DROP
      matchedCount: 0,
      isLpmDecision: false,
      reason:
        "Tidak cocok dengan rute mana pun di ETH-1..ETH-3 → DROP (NULL0).",
    };
  }

  matches.sort((a, b) => b.port.cidr - a.port.cidr);
  const best = matches[0];
  const isLpmDecision = matches.length > 1;

  return {
    correctPortIndex: best.idx,
    matchedCount: matches.length,
    isLpmDecision,
    reason: isLpmDecision
      ? `Longest Prefix Match: ${best.port.notation} lebih spesifik dibanding ${matches
          .slice(1)
          .map((m) => m.port.notation)
          .join(", ")}.`
      : `Masuk rentang ${best.port.notation} (${best.port.firstUsable} – ${best.port.lastUsable}).`,
  };
}

export function getRoundDurationMs(level) {
  if (level <= 1) return 11000;
  if (level === 2) return 9600;
  if (level === 3) return 8600;
  if (level === 4) return 7600;
  return Math.max(4800, 7200 - (level - 5) * 400);
}

export function getLevelTier(level) {
  if (level <= 2) return { code: "TIER-1", label: "SUBNET ROUTING (/24–/26)" };
  if (level <= 4) return { code: "TIER-2", label: "TIGHT PREFIX (/27–/29)" };
  return { code: "TIER-3", label: "LONGEST PREFIX MATCH" };
}

export function generateGatekeeperRound(level = 1) {
  let ports = [];
  let candidateIps = [];
  let outOfRangeIps = [];

  // TIER 1: Level 1-2 (/24, /25, /26)
  if (level <= 2) {
    const cidr = level === 1 ? pickRandom([24, 25, 26]) : pickRandom([25, 26]);
    const baseThird = randInt(10, 220);
    const baseNetStr =
      Math.random() < 0.5 ? `192.168.${baseThird}.0` : `10.10.${baseThird}.0`;
    const baseInt = ipToInt(baseNetStr);

    if (cidr === 24) {
      const offsets = [0, 1, 2, 3, 4];
      const chosen = shuffle(offsets).slice(0, 3);
      const unchosen = offsets.filter((o) => !chosen.includes(o));
      ports = chosen.map((o) => makePort(baseInt + o * 256, 24));
      outOfRangeIps = unchosen.map((o) =>
        randomHostInPort(makePort(baseInt + o * 256, 24)),
      );
    } else {
      const blockSize = Math.pow(2, 32 - cidr);
      const totalBlocks = cidr === 25 ? 4 : 4; // 4 blok (untuk /25 span 2x /24)
      const allBlocks = Array.from({ length: totalBlocks }, (_, i) =>
        makePort(baseInt + i * blockSize, cidr),
      );
      const shuffled = shuffle(allBlocks);
      ports = shuffled.slice(0, 3);
      outOfRangeIps = shuffled.slice(3).map((b) => randomHostInPort(b));
    }

    candidateIps = ports.map((p) => randomHostInPort(p));
  }
  // TIER 2: Level 3-4 (/27, /28, /29)
  else if (level <= 4) {
    const cidr = level === 3 ? pickRandom([27, 28]) : pickRandom([27, 28, 29]);
    const blockSize = Math.pow(2, 32 - cidr);
    const maxIndex = Math.floor(256 / blockSize) - 1;
    const startBlock = randInt(0, Math.max(0, maxIndex - 4));
    const baseThird = randInt(1, 240);
    const baseInt = ipToInt(`10.20.${baseThird}.0`);

    const windowBlocks = Array.from({ length: 5 }, (_, i) =>
      makePort(baseInt + (startBlock + i) * blockSize, cidr),
    );
    const shuffled = shuffle(windowBlocks);
    ports = shuffled.slice(0, 3);
    outOfRangeIps = shuffled.slice(3).map((b) => randomHostInPort(b));
    candidateIps = ports.map((p) => randomHostInPort(p));
  }
  // TIER 3: Level 5+ (Longest Prefix Match / Overlapping Subnets)
  else {
    const baseThird = randInt(10, 230);
    const parentInt = ipToInt(`10.${baseThird}.0.0`);
    const parentPort = makePort(parentInt, 24);

    const childCidr = pickRandom([26, 27]);
    const childSize = Math.pow(2, 32 - childCidr);
    const childSlot = randInt(0, Math.floor(256 / childSize) - 1);
    const childPort = makePort(parentInt + childSlot * childSize, childCidr);

    const useGrandchild = Math.random() < 0.45;
    let thirdPort;
    if (useGrandchild) {
      const grandCidr = childCidr + 1;
      const grandSize = Math.pow(2, 32 - grandCidr);
      const half = randInt(0, 1);
      thirdPort = makePort(childPort.netInt + half * grandSize, grandCidr);
    } else {
      thirdPort = makePort(parentInt + 256, 24);
    }

    ports = shuffle([parentPort, childPort, thirdPort]);

    // Prioritaskan IP di dalam subnet paling spesifik untuk menguji LPM
    const specificIp = randomHostInPort(useGrandchild ? thirdPort : childPort);
    const parentFallbackIp = (() => {
      for (let tries = 0; tries < 20; tries++) {
        const ip = randomHostInPort(parentPort);
        if (!ipMatchesPort(ip, childPort)) return ip;
      }
      return randomHostInPort(parentPort);
    })();
    const otherIp = randomHostInPort(thirdPort);

    candidateIps = [specificIp, specificIp, parentFallbackIp, otherIp];
    outOfRangeIps = [randomHostInPort(makePort(parentInt + 512, 24))];
  }

  // Tentukan apakah paket ini adalah paket DROP (No Route)
  const dropChance = level <= 2 ? 0.16 : level <= 4 ? 0.22 : 0.18;
  const pickDrop = outOfRangeIps.length > 0 && Math.random() < dropChance;
  const dstIpInt = pickDrop
    ? pickRandom(outOfRangeIps)
    : pickRandom(candidateIps);
  const dstIp = intToIp(dstIpInt >>> 0);

  const resolution = resolveRoute(ports, dstIpInt);

  const formattedPorts = [
    ...ports.map((p, idx) => ({
      id: `eth-${idx + 1}`,
      portLabel: `ETH-${idx + 1}`,
      keyHint: ["A", "S", "D"][idx],
      notation: p.notation,
      rangeText: `${p.firstUsable} – ${p.lastUsable}`,
      isDrop: false,
      ...p,
    })),
    {
      id: "null0",
      portLabel: "NULL0",
      keyHint: "F",
      notation: "DROP / NO ROUTE",
      rangeText: "Buang jika tidak cocok rute mana pun",
      isDrop: true,
    },
  ];

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    dstIp,
    ports: formattedPorts,
    correctPortIndex: resolution.correctPortIndex,
    isLpmDecision: resolution.isLpmDecision,
    reason: resolution.reason,
    durationMs: getRoundDurationMs(level),
  };
}
