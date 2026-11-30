import { isValidIpv4, ipToInt, intToIp, intToBinary } from "./ipv4";

function maxAlignmentSize(ipNum) {
  if (ipNum === 0) return Math.pow(2, 32);
  return (ipNum & -ipNum) >>> 0;
}

function decomposeRangeToCidrs(start, end) {
  const blocks = [];
  let cursor = start;

  while (cursor <= end) {
    const remaining = end - cursor + 1;
    const maxFit = Math.pow(2, Math.floor(Math.log2(remaining)));
    const maxAlign = maxAlignmentSize(cursor);
    const size = Math.min(maxAlign, maxFit);
    const cidr = 32 - Math.round(Math.log2(size));

    blocks.push({
      network: intToIp(cursor >>> 0),
      cidr,
      totalIps: size,
    });

    cursor += size;
  }

  return blocks;
}

export function calculateSupernet(rawText) {
  const tokens = rawText
    .split(/[\n,;]+/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    return {
      valid: false,
      error: "Masukkan minimal 1 blok network CIDR (contoh: 192.168.0.0/24).",
      invalidLines: [],
    };
  }

  const parsed = [];
  const invalidLines = [];

  tokens.forEach((token) => {
    const parts = token.split("/");
    const ipPart = parts[0]?.trim();
    const cidrPart = parts.length === 1 ? "32" : parts[1]?.trim();

    if (parts.length > 2 || !isValidIpv4(ipPart) || !/^\d+$/.test(cidrPart)) {
      invalidLines.push(token);
      return;
    }

    const cidr = Number(cidrPart);
    if (cidr < 0 || cidr > 32) {
      invalidLines.push(token);
      return;
    }

    const rawIpInt = ipToInt(ipPart);
    const maskInt = cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0;
    const netInt = (rawIpInt & maskInt) >>> 0;
    const totalIps = Math.pow(2, 32 - cidr);
    const endInt = netInt + totalIps - 1;

    parsed.push({
      original: token,
      normalized: `${intToIp(netInt)}/${cidr}`,
      wasNormalized: rawIpInt !== netInt,
      network: intToIp(netInt),
      cidr,
      netInt,
      endInt,
      totalIps,
      binary: intToBinary(netInt),
    });
  });

  if (parsed.length === 0) {
    return {
      valid: false,
      error:
        "Tidak ada format IPv4/CIDR yang valid. Gunakan format seperti 192.168.0.0/24.",
      invalidLines,
    };
  }

  // Urutkan berdasarkan Network Start menaik, lalu ukuran blok terbesar dulu
  const sorted = [...parsed].sort(
    (a, b) => a.netInt - b.netInt || b.endInt - a.endInt,
  );

  // Deteksi overlap/duplikat sekaligus gabungkan interval yang saling bertumpuk/bersebelahan
  const merged = [];
  let hasOverlapOrDuplicate = false;

  sorted.forEach((item) => {
    if (merged.length === 0) {
      merged.push({ start: item.netInt, end: item.endInt });
      return;
    }

    const last = merged[merged.length - 1];
    if (item.netInt <= last.end) {
      hasOverlapOrDuplicate = true;
      last.end = Math.max(last.end, item.endInt);
    } else if (item.netInt === last.end + 1) {
      last.end = item.endInt;
    } else {
      merged.push({ start: item.netInt, end: item.endInt });
    }
  });

  // Hitung Single Summary Route (Smallest enclosing CIDR)
  const minStart = merged[0].start;
  const maxEnd = merged[merged.length - 1].end;
  const diff = (minStart ^ maxEnd) >>> 0;
  const summaryCidr = diff === 0 ? 32 : Math.clz32(diff);

  const summaryMaskInt =
    summaryCidr === 0 ? 0 : (0xffffffff << (32 - summaryCidr)) >>> 0;
  const summaryWildcardInt = ~summaryMaskInt >>> 0;
  const summaryNetInt = (minStart & summaryMaskInt) >>> 0;
  const summaryTotalIps = Math.pow(2, 32 - summaryCidr);
  const summaryEndInt = summaryNetInt + summaryTotalIps - 1;

  // Hitung total IP unik dari input & cari blok yang bocor (Over-summarized)
  const totalUniqueInputIps = merged.reduce(
    (sum, seg) => sum + (seg.end - seg.start + 1),
    0,
  );
  const isExactMatch = totalUniqueInputIps === summaryTotalIps;
  const coveragePercent = Number(
    ((totalUniqueInputIps / summaryTotalIps) * 100).toFixed(1),
  );

  // Cari blok CIDR ekstra (leaked routes) di dalam summary yang tidak diminta user
  const extraBlocks = [];
  let gapCursor = summaryNetInt;
  merged.forEach((seg) => {
    if (seg.start > gapCursor) {
      extraBlocks.push(...decomposeRangeToCidrs(gapCursor, seg.start - 1));
    }
    gapCursor = seg.end + 1;
  });
  if (gapCursor <= summaryEndInt) {
    extraBlocks.push(...decomposeRangeToCidrs(gapCursor, summaryEndInt));
  }

  // Exact Optimal Aggregation (Zero Leak) dari interval yang sudah digabung
  const exactAggregatedRoutes = merged.flatMap((seg) =>
    decomposeRangeToCidrs(seg.start, seg.end),
  );

  return {
    valid: true,
    invalidLines,
    inputCount: parsed.length,
    entries: sorted,
    hasOverlapOrDuplicate,
    summary: {
      network: intToIp(summaryNetInt),
      cidr: summaryCidr,
      notation: `${intToIp(summaryNetInt)}/${summaryCidr}`,
      broadcast: intToIp(summaryEndInt >>> 0),
      subnetMask: intToIp(summaryMaskInt),
      wildcardMask: intToIp(summaryWildcardInt),
      totalIps: summaryTotalIps,
      binary: intToBinary(summaryNetInt),
    },
    totalUniqueInputIps,
    extraIps: Math.max(0, summaryTotalIps - totalUniqueInputIps),
    isExactMatch,
    coveragePercent,
    extraBlocks,
    exactAggregatedRoutes,
  };
}

export function generateSupernetCliConfig(
  result,
  vendor = "mikrotik",
  nextHop = "10.0.0.1",
) {
  const gw = nextHop.trim() || "10.0.0.1";
  const { summary, exactAggregatedRoutes, isExactMatch } = result;

  if (vendor === "mikrotik") {
    const lines = [
      `# MikroTik RouterOS — Summary Route (${result.inputCount} networks -> 1 route)`,
      `/ip route`,
      `add dst-address=${summary.notation} gateway=${gw} comment="Summary Route (${isExactMatch ? "Exact" : "Over-summarized"})"`,
    ];

    if (!isExactMatch && exactAggregatedRoutes.length > 1) {
      lines.push(
        "",
        `# Alternatif Zero-Leak (${exactAggregatedRoutes.length} routes tanpa IP bocor):`,
      );
      exactAggregatedRoutes.forEach((r) => {
        lines.push(
          `add dst-address=${r.network}/${r.cidr} gateway=${gw} comment="Exact Aggregation"`,
        );
      });
    }

    return lines.join("\n");
  }

  // Cisco IOS (Static Summary + OSPF Area Range)
  const lines = [
    `! Cisco IOS — Static Summary Route (${result.inputCount} networks -> 1 route)`,
    `configure terminal`,
    `ip route ${summary.network} ${summary.subnetMask} ${gw}`,
    `!`,
    `! Contoh OSPF ABR Area Summarization (sesuaikan Area ID):`,
    `router ospf 1`,
    ` area 1 range ${summary.network} ${summary.subnetMask}`,
    `end`,
  ];

  return lines.join("\n");
}
