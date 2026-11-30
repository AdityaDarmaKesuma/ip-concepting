import { isValidIpv4, ipToInt, intToIp } from "./ipv4";

function maxAlignmentSize(ipNum) {
  if (ipNum === 0) return Math.pow(2, 32);
  return (ipNum & -ipNum) >>> 0;
}

function decomposeRemainingRange(start, end) {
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
      usableHosts: cidr === 32 ? 1 : cidr === 31 ? 2 : size - 2,
    });

    cursor += size;
  }

  return blocks;
}

export function calculateVlsm(
  baseIp,
  baseCidrInput,
  rawSubnets,
  allowP2P31 = false,
) {
  const baseCidr = Number(baseCidrInput);
  if (
    !isValidIpv4(baseIp) ||
    isNaN(baseCidr) ||
    baseCidr < 0 ||
    baseCidr > 30
  ) {
    return {
      valid: false,
      error:
        "Format Base Network tidak valid. Gunakan IPv4 valid dengan prefix /0 sampai /30.",
    };
  }

  const baseIpInt = ipToInt(baseIp);
  const baseMaskInt =
    baseCidr === 0 ? 0 : (0xffffffff << (32 - baseCidr)) >>> 0;
  const baseWildcardInt = ~baseMaskInt >>> 0;
  const baseNetworkInt = (baseIpInt & baseMaskInt) >>> 0;
  const baseTotalIps = Math.pow(2, 32 - baseCidr);
  const baseBroadcastInt = baseNetworkInt + baseTotalIps - 1;

  // Ambil subnet yang valid (host >= 1) lalu urutkan dari terbesar ke terkecil
  const validSubnets = rawSubnets
    .map((s) => ({
      ...s,
      name: s.name.trim() || "Unnamed Subnet",
      hosts: Number(s.hosts),
    }))
    .filter((s) => !isNaN(s.hosts) && s.hosts >= 1)
    .sort((a, b) => b.hosts - a.hosts);

  let cursor = baseNetworkInt;
  let totalAllocatedIps = 0;
  let totalRequestedHosts = 0;
  let totalUsableAllocated = 0;
  let totalRequiredBlockSpace = 0;
  let hasOverflow = false;

  const allocations = validSubnets.map((sub, index) => {
    totalRequestedHosts += sub.hosts;

    let prefix;
    let blockSize;
    let usableHosts;

    if (allowP2P31 && sub.hosts === 2) {
      prefix = 31;
      blockSize = 2;
      usableHosts = 2;
    } else {
      const needed = sub.hosts + 2; // +1 Network, +1 Broadcast
      const hostBits = Math.max(2, Math.ceil(Math.log2(needed)));
      prefix = 32 - hostBits;
      blockSize = Math.pow(2, hostBits);
      usableHosts = blockSize - 2;
    }

    totalRequiredBlockSpace += blockSize;

    const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const wildcardInt = ~maskInt >>> 0;
    const overflow = cursor + blockSize - 1 > baseBroadcastInt;

    if (overflow) {
      hasOverflow = true;
      return {
        ...sub,
        order: index + 1,
        prefix,
        blockSize,
        usableHosts,
        overflow: true,
        network: "Overflow",
        broadcast: "—",
        firstUsable: "—",
        lastUsable: "—",
        subnetMask: intToIp(maskInt),
        wildcardMask: intToIp(wildcardInt),
        efficiency: Math.min(100, Math.round((sub.hosts / usableHosts) * 100)),
      };
    }

    const netInt = cursor;
    const bcastInt = cursor + blockSize - 1;
    const isP2P31 = prefix === 31;

    const firstUsable = isP2P31
      ? intToIp(netInt >>> 0)
      : intToIp((netInt + 1) >>> 0);
    const secondUsable =
      usableHosts >= 2
        ? isP2P31
          ? intToIp(bcastInt >>> 0)
          : intToIp((netInt + 2) >>> 0)
        : firstUsable;
    const lastUsable = isP2P31
      ? intToIp(bcastInt >>> 0)
      : intToIp((bcastInt - 1) >>> 0);

    cursor += blockSize;
    totalAllocatedIps += blockSize;
    totalUsableAllocated += usableHosts;

    return {
      ...sub,
      order: index + 1,
      prefix,
      blockSize,
      usableHosts,
      overflow: false,
      network: intToIp(netInt >>> 0),
      broadcast: isP2P31 ? "N/A (RFC 3021)" : intToIp(bcastInt >>> 0),
      firstUsable,
      secondUsable,
      lastUsable,
      subnetMask: intToIp(maskInt),
      wildcardMask: intToIp(wildcardInt),
      efficiency: Math.min(100, Math.round((sub.hosts / usableHosts) * 100)),
    };
  });

  const remainingBlocks =
    !hasOverflow && cursor <= baseBroadcastInt
      ? decomposeRemainingRange(cursor, baseBroadcastInt)
      : [];

  const remainingIps = Math.max(0, baseTotalIps - totalAllocatedIps);
  const utilizationPercent = Math.min(
    100,
    Number(((totalAllocatedIps / baseTotalIps) * 100).toFixed(1)),
  );
  const hostEfficiencyPercent =
    totalUsableAllocated > 0
      ? Number(((totalRequestedHosts / totalUsableAllocated) * 100).toFixed(1))
      : 0;

  return {
    valid: true,
    baseNetwork: intToIp(baseNetworkInt),
    baseBroadcast: intToIp(baseBroadcastInt >>> 0),
    baseCidr,
    baseMask: intToIp(baseMaskInt),
    baseWildcard: intToIp(baseWildcardInt),
    baseTotalIps,
    totalRequestedHosts,
    totalAllocatedIps,
    totalRequiredBlockSpace,
    totalUsableAllocated,
    remainingIps,
    utilizationPercent,
    hostEfficiencyPercent,
    hasOverflow,
    allocations,
    remainingBlocks,
  };
}

export function generateVlsmCsv(result) {
  const headers = [
    "No",
    "Subnet Name",
    "Requested Hosts",
    "Allocated Usable",
    "Prefix",
    "Network ID",
    "First Usable IP",
    "Last Usable IP",
    "Broadcast",
    "Subnet Mask",
    "Wildcard Mask",
    "Efficiency (%)",
  ];

  const rows = result.allocations.map((a) => [
    a.order,
    `"${a.name.replace(/"/g, '""')}"`,
    a.hosts,
    a.usableHosts,
    `/${a.prefix}`,
    a.overflow ? "OVERFLOW" : `${a.network}/${a.prefix}`,
    a.firstUsable,
    a.lastUsable,
    a.broadcast,
    a.subnetMask,
    a.wildcardMask,
    a.efficiency,
  ]);

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
}

export function generateVlsmCliConfig(result, vendor = "mikrotik") {
  const validRows = result.allocations.filter((a) => !a.overflow);
  if (validRows.length === 0)
    return "# Belum ada subnet yang berhasil dialokasikan.";

  if (vendor === "mikrotik") {
    const lines = [
      `# MikroTik RouterOS VLSM Config — Base ${result.baseNetwork}/${result.baseCidr}`,
      `# Gateway menggunakan First Usable IP tiap subnet`,
      "",
      "/ip address",
    ];

    validRows.forEach((a, idx) => {
      lines.push(
        `add address=${a.firstUsable}/${a.prefix} interface=vlan-${(idx + 1) * 10} comment="${a.name} (${a.hosts} hosts)"`,
      );
    });

    const dhcpRows = validRows.filter((a) => a.usableHosts > 2);
    if (dhcpRows.length > 0) {
      lines.push("", "/ip pool");
      dhcpRows.forEach((a) => {
        const slug = a.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        lines.push(
          `add name=pool-${slug} ranges=${a.secondUsable}-${a.lastUsable}`,
        );
      });

      lines.push("", "/ip dhcp-server network");
      dhcpRows.forEach((a) => {
        lines.push(
          `add address=${a.network}/${a.prefix} gateway=${a.firstUsable} dns-server=8.8.8.8,1.1.1.1 comment="${a.name}"`,
        );
      });
    }

    return lines.join("\n");
  }

  // Cisco IOS (Router-on-a-Stick Subinterfaces + DHCP Pool)
  const lines = [
    `! Cisco IOS VLSM Config — Base ${result.baseNetwork}/${result.baseCidr}`,
    `! Gateway menggunakan First Usable IP tiap subnet`,
    "configure terminal",
    "",
  ];

  validRows.forEach((a, idx) => {
    const vlanId = (idx + 1) * 10;
    const slug = a.name.toUpperCase().replace(/[^A-Z0-9]+/g, "_");

    lines.push(
      `interface GigabitEthernet0/0.${vlanId}`,
      ` description ${a.name} (${a.hosts} hosts)`,
      ` encapsulation dot1Q ${vlanId}`,
      ` ip address ${a.firstUsable} ${a.subnetMask}`,
      ` no shutdown`,
      "!",
    );

    if (a.usableHosts > 2) {
      lines.push(
        `ip dhcp excluded-address ${a.firstUsable}`,
        `ip dhcp pool POOL_${slug}`,
        ` network ${a.network} ${a.subnetMask}`,
        ` default-router ${a.firstUsable}`,
        ` dns-server 8.8.8.8 1.1.1.1`,
        "!",
      );
    }
  });

  lines.push("end");
  return lines.join("\n");
}
