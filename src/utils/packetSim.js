import { isValidIpv4, ipToInt, intToIp } from "./ipv4";

export const NODE_MACS = {
  pcA: "00:1A:2B:10:00:0A",
  r1LanA: "00:50:56:AA:00:01",
  r1LanB: "00:50:56:BB:00:02",
  pcB: "00:1A:2B:20:00:0B",
  broadcast: "FF:FF:FF:FF:FF:FF",
};

export const SIM_PRESETS = [
  {
    id: "l3-normal",
    label: "L3 Routed (Normal)",
    badge: "PASS",
    desc: "Beda subnet — melewati Router R1 dengan rewrite MAC & TTL 64→63.",
    config: {
      topology: "l3",
      pcA: { ip: "192.168.10.10", cidr: 24, gateway: "192.168.10.1" },
      r1: {
        lanAIp: "192.168.10.1",
        lanACidr: 24,
        lanBIp: "192.168.20.1",
        lanBCidr: 24,
      },
      pcB: { ip: "192.168.20.20", cidr: 24, gateway: "192.168.20.1" },
    },
  },
  {
    id: "l2-local",
    label: "L2 Local (1 Subnet)",
    badge: "PASS",
    desc: "Satu subnet — lewat Switch SW-1 langsung tanpa menyentuh Router.",
    config: {
      topology: "l2",
      pcA: { ip: "192.168.10.10", cidr: 24, gateway: "192.168.10.1" },
      r1: {
        lanAIp: "192.168.10.1",
        lanACidr: 24,
        lanBIp: "192.168.20.1",
        lanBCidr: 24,
      },
      pcB: { ip: "192.168.10.25", cidr: 24, gateway: "192.168.10.1" },
    },
  },
  {
    id: "err-gateway",
    label: "Err: Wrong Gateway",
    badge: "FAIL",
    desc: "PC-A menunjuk Gateway .254 padahal R1 G0/0 adalah .1 (ARP Timeout).",
    config: {
      topology: "l3",
      pcA: { ip: "192.168.10.10", cidr: 24, gateway: "192.168.10.254" },
      r1: {
        lanAIp: "192.168.10.1",
        lanACidr: 24,
        lanBIp: "192.168.20.1",
        lanBCidr: 24,
      },
      pcB: { ip: "192.168.20.20", cidr: 24, gateway: "192.168.20.1" },
    },
  },
  {
    id: "err-mask",
    label: "Err: Mask Mismatch",
    badge: "FAIL",
    desc: "PC-A pakai /24 tapi PC-B pakai /26 — Request sampai, Reply gagal.",
    config: {
      topology: "l2",
      pcA: { ip: "192.168.10.10", cidr: 24, gateway: "192.168.10.1" },
      r1: {
        lanAIp: "192.168.10.1",
        lanACidr: 24,
        lanBIp: "192.168.20.1",
        lanBCidr: 24,
      },
      pcB: { ip: "192.168.10.100", cidr: 26, gateway: "192.168.10.65" },
    },
  },
];

function getMaskInt(cidr) {
  const c = Number(cidr);
  return c === 0 ? 0 : (0xffffffff << (32 - c)) >>> 0;
}

function getNetworkStr(ip, cidr) {
  const netInt = (ipToInt(ip) & getMaskInt(cidr)) >>> 0;
  return intToIp(netInt);
}

function getBroadcastStr(ip, cidr) {
  const c = Number(cidr);
  const mask = getMaskInt(c);
  const net = (ipToInt(ip) & mask) >>> 0;
  const total = Math.pow(2, 32 - c);
  return intToIp((net + total - 1) >>> 0);
}

function sameSubnet(ip1, ip2, cidr) {
  return getNetworkStr(ip1, cidr) === getNetworkStr(ip2, cidr);
}

function isHostIpUsable(ip, cidr) {
  const c = Number(cidr);
  if (c >= 31) return true;
  const net = getNetworkStr(ip, c);
  const bcast = getBroadcastStr(ip, c);
  return ip !== net && ip !== bcast;
}

function validateConfig(config) {
  const checks = [
    { label: "IP PC-A", ip: config.pcA.ip, cidr: config.pcA.cidr },
    { label: "Gateway PC-A", ip: config.pcA.gateway, cidr: null },
    { label: "IP PC-B", ip: config.pcB.ip, cidr: config.pcB.cidr },
    { label: "Gateway PC-B", ip: config.pcB.gateway, cidr: null },
    { label: "IP R1 G0/0", ip: config.r1.lanAIp, cidr: config.r1.lanACidr },
  ];

  if (config.topology === "l3") {
    checks.push({
      label: "IP R1 G0/1",
      ip: config.r1.lanBIp,
      cidr: config.r1.lanBCidr,
    });
  }

  for (const item of checks) {
    if (!isValidIpv4(item.ip)) {
      return `${item.label} tidak valid (${item.ip || "kosong"}).`;
    }
    if (item.cidr !== null) {
      const c = Number(item.cidr);
      if (isNaN(c) || c < 1 || c > 30) {
        return `Prefix CIDR untuk ${item.label} harus antara /1 sampai /30.`;
      }
    }
  }

  return null;
}

export function simulatePacketJourney(config) {
  const validationError = validateConfig(config);
  if (validationError) {
    return {
      valid: false,
      error: validationError,
      steps: [],
      outcome: "error",
    };
  }

  const { topology, pcA, r1, pcB } = config;
  const steps = [];

  const pushStep = (step) => {
    steps.push({ index: steps.length + 1, ...step });
  };

  // Cek apakah IP host adalah Network/Broadcast atau duplikat
  if (!isHostIpUsable(pcA.ip, pcA.cidr)) {
    pushStep({
      phase: "ERROR",
      status: "error",
      fromNode: "pcA",
      toNode: "pcA",
      packetLabel: "ERR",
      title: "IP PC-A Bukan Alamat Host Usable",
      detail: `${pcA.ip}/${pcA.cidr} adalah alamat Network ID atau Broadcast. Ubah ke IP host yang valid sebelum mengirim paket.`,
      l2: null,
      l3: null,
    });
    return {
      valid: true,
      outcome: "error",
      summary: "Konfigurasi IP PC-A tidak valid (Network/Broadcast).",
      steps,
    };
  }

  if (!isHostIpUsable(pcB.ip, pcB.cidr)) {
    pushStep({
      phase: "ERROR",
      status: "error",
      fromNode: "pcA",
      toNode: "pcA",
      packetLabel: "ERR",
      title: "IP Tujuan (PC-B) Bukan Alamat Host Usable",
      detail: `${pcB.ip}/${pcB.cidr} merupakan Network ID atau Broadcast Address, tidak bisa dijadikan alamat host tujuan.`,
      l2: null,
      l3: null,
    });
    return {
      valid: true,
      outcome: "error",
      summary: "Konfigurasi IP PC-B tidak valid (Network/Broadcast).",
      steps,
    };
  }

  if (pcA.ip === pcB.ip) {
    pushStep({
      phase: "ERROR",
      status: "error",
      fromNode: "pcA",
      toNode: "pcA",
      packetLabel: "CONFLICT",
      title: "IP Address Conflict Terdeteksi",
      detail: `PC-A dan PC-B sama-sama memakai ${pcA.ip}. Paket ping hanya memantul ke loopback lokal sendiri.`,
      l2: null,
      l3: null,
    });
    return {
      valid: true,
      outcome: "error",
      summary: "Konflik IP: PC-A dan PC-B menggunakan alamat IP yang sama.",
      steps,
    };
  }

  // LANGKAH 1: Bitwise ANDing di PC-A
  const pcANet = getNetworkStr(pcA.ip, pcA.cidr);
  const targetNetPerA = getNetworkStr(pcB.ip, pcA.cidr);
  const aThinksLocal = pcANet === targetNetPerA;

  pushStep({
    phase: "ANDING",
    status: "info",
    fromNode: "pcA",
    toNode: "pcA",
    packetLabel: "AND",
    title: "PC-A Evaluasi Subnet (Bitwise ANDing)",
    detail: aThinksLocal
      ? `PC-A memakai /${pcA.cidr}: Network sendiri (${pcANet}) == Network tujuan (${targetNetPerA}). PC-A menyimpulkan PC-B berada di SATU SUBNET (kirim langsung di Layer 2).`
      : `PC-A memakai /${pcA.cidr}: Network sendiri (${pcANet}) ≠ Network tujuan (${targetNetPerA}). PC-A menyimpulkan PC-B BEDA SUBNET → wajib kirim ke Default Gateway ${pcA.gateway}.`,
    anding: {
      host: "PC-A",
      mask: intToIp(getMaskInt(pcA.cidr)),
      cidr: pcA.cidr,
      srcIp: pcA.ip,
      dstIp: pcB.ip,
      srcNet: pcANet,
      dstNet: targetNetPerA,
      isLocal: aThinksLocal,
    },
    l2: null,
    l3: {
      srcIp: pcA.ip,
      dstIp: pcB.ip,
      ttl: 64,
      protocol: "ICMP Echo Request",
    },
  });

  // =========================================================
  // CABANG 1: TOPOLOGI L2 (1 LAN / SWITCH SW-1)
  // =========================================================
  if (topology === "l2") {
    if (aThinksLocal) {
      // ARP Direct ke PC-B
      pushStep({
        phase: "ARP",
        status: "info",
        fromNode: "pcA",
        toNode: "sw1",
        packetLabel: "ARP",
        title: `ARP Broadcast: "Who has ${pcB.ip}?"`,
        detail: `Karena dianggap lokal, PC-A mengirim ARP Request ke Broadcast MAC (FF:FF:FF:FF:FF:FF) lewat SW-1 untuk mencari MAC Address PC-B.`,
        l2: {
          srcMac: NODE_MACS.pcA,
          dstMac: NODE_MACS.broadcast,
          type: "ARP Request (0x0806)",
        },
        l3: {
          srcIp: pcA.ip,
          dstIp: pcB.ip,
          ttl: "—",
          protocol: "ARP",
        },
      });

      pushStep({
        phase: "ARP",
        status: "ok",
        fromNode: "pcB",
        toNode: "pcA",
        packetLabel: "ARP OK",
        title: `ARP Reply dari PC-B (${NODE_MACS.pcB})`,
        detail: `PC-B membalas dengan MAC Address-nya. PC-A mencatat tabel ARP: ${pcB.ip} → ${NODE_MACS.pcB}.`,
        l2: {
          srcMac: NODE_MACS.pcB,
          dstMac: NODE_MACS.pcA,
          type: "ARP Reply (0x0806)",
        },
        l3: {
          srcIp: pcB.ip,
          dstIp: pcA.ip,
          ttl: "—",
          protocol: "ARP",
        },
      });

      // ICMP Request PC-A -> SW-1 -> PC-B
      pushStep({
        phase: "ICMP_REQ",
        status: "ok",
        fromNode: "pcA",
        toNode: "sw1",
        packetLabel: "ICMP",
        title: "ICMP Echo Request Masuk ke Switch SW-1",
        detail: `Frame Ethernet dikirim dengan tujuan langsung MAC PC-B. Router R1 tidak disentuh sama sekali.`,
        l2: {
          srcMac: NODE_MACS.pcA,
          dstMac: NODE_MACS.pcB,
          type: "IPv4 (0x0800)",
        },
        l3: {
          srcIp: pcA.ip,
          dstIp: pcB.ip,
          ttl: 64,
          protocol: "ICMP Echo Request",
        },
      });

      pushStep({
        phase: "ICMP_REQ",
        status: "ok",
        fromNode: "sw1",
        toNode: "pcB",
        packetLabel: "ICMP",
        title: "SW-1 Meneruskan Frame ke PC-B (Layer 2 Switching)",
        detail: `Switch SW-1 membaca MAC tujuan (${NODE_MACS.pcB}) lalu meneruskan langsung ke port PC-B tanpa mengubah MAC maupun TTL.`,
        l2: {
          srcMac: NODE_MACS.pcA,
          dstMac: NODE_MACS.pcB,
          type: "IPv4 (0x0800)",
        },
        l3: {
          srcIp: pcA.ip,
          dstIp: pcB.ip,
          ttl: 64,
          protocol: "ICMP Echo Request",
        },
      });
    } else {
      // Di topologi L2 tapi PC-A menganggap PC-B beda subnet -> coba lewat R1
      if (!sameSubnet(pcA.ip, pcA.gateway, pcA.cidr)) {
        pushStep({
          phase: "ERROR",
          status: "error",
          fromNode: "pcA",
          toNode: "pcA",
          packetLabel: "DROP",
          title: "Gateway PC-A di Luar Subnet Sendiri",
          detail: `PC-A ingin mengirim via Gateway ${pcA.gateway}, tetapi ${pcA.gateway} tidak berada di dalam subnet ${pcANet}/${pcA.cidr}.`,
          l2: null,
          l3: {
            srcIp: pcA.ip,
            dstIp: pcB.ip,
            ttl: 64,
            protocol: "ICMP Unreachable",
          },
        });
        return {
          valid: true,
          outcome: "error",
          summary: `Gateway PC-A (${pcA.gateway}) tidak satu subnet dengan ${pcA.ip}/${pcA.cidr}.`,
          steps,
        };
      }

      if (pcA.gateway !== r1.lanAIp) {
        pushStep({
          phase: "ERROR",
          status: "error",
          fromNode: "pcA",
          toNode: "sw1",
          packetLabel: "TIMEOUT",
          title: `ARP Timeout: Gateway ${pcA.gateway} Tidak Ditemukan`,
          detail: `PC-A mencari MAC Gateway ${pcA.gateway} lewat ARP di SW-1, tetapi IP asli Router R1 adalah ${r1.lanAIp}. Paket gagal dikirim.`,
          l2: {
            srcMac: NODE_MACS.pcA,
            dstMac: NODE_MACS.broadcast,
            type: "ARP Timeout",
          },
          l3: {
            srcIp: pcA.ip,
            dstIp: pcB.ip,
            ttl: 64,
            protocol: "ICMP Echo Request",
          },
        });
        return {
          valid: true,
          outcome: "error",
          summary: `ARP Timeout di SW-1: Gateway ${pcA.gateway} tidak ada (R1 = ${r1.lanAIp}).`,
          steps,
        };
      }

      // Masuk ke R1 (Hairpin / Redirect)
      pushStep({
        phase: "ICMP_REQ",
        status: "warn",
        fromNode: "pcA",
        toNode: "r1",
        packetLabel: "GW",
        title: `PC-A Mengirim ke Router R1 (${r1.lanAIp})`,
        detail: `Karena mask PC-A (/${pcA.cidr}) menganggap PC-B beda subnet, paket dilempar ke R1 terlebih dahulu.`,
        l2: {
          srcMac: NODE_MACS.pcA,
          dstMac: NODE_MACS.r1LanA,
          type: "IPv4 (0x0800)",
        },
        l3: {
          srcIp: pcA.ip,
          dstIp: pcB.ip,
          ttl: 64,
          protocol: "ICMP Echo Request",
        },
      });

      if (!sameSubnet(pcB.ip, r1.lanAIp, r1.lanACidr)) {
        pushStep({
          phase: "ERROR",
          status: "error",
          fromNode: "r1",
          toNode: "r1",
          packetLabel: "DROP",
          title: "R1 Drop Paket: Tidak Ada Route ke Tujuan",
          detail: `Router R1 (${r1.lanAIp}/${r1.lanACidr}) tidak memiliki rute menuju ${pcB.ip} di segmen LAN ini.`,
          l2: null,
          l3: {
            srcIp: pcA.ip,
            dstIp: pcB.ip,
            ttl: 63,
            protocol: "ICMP Net Unreachable",
          },
        });
        return {
          valid: true,
          outcome: "error",
          summary: `R1 tidak memiliki route menuju ${pcB.ip}.`,
          steps,
        };
      }

      pushStep({
        phase: "ROUTING",
        status: "warn",
        fromNode: "r1",
        toNode: "pcB",
        packetLabel: "TTL 63",
        title: "R1 Melakukan Hairpin Routing ke PC-B",
        detail: `R1 melihat ${pcB.ip} berada di LAN yang sama, menulis ulang L2 MAC dan menurunkan TTL menjadi 63 lalu meneruskannya ke PC-B (suboptimal karena mask PC-A terlalu kecil).`,
        l2: {
          srcMac: NODE_MACS.r1LanA,
          dstMac: NODE_MACS.pcB,
          type: "IPv4 (MAC Rewritten)",
          rewritten: true,
        },
        l3: {
          srcIp: pcA.ip,
          dstIp: pcB.ip,
          ttl: 63,
          ttlChanged: true,
          protocol: "ICMP Echo Request",
        },
      });
    }

    // RETURN PATH DI TOPOLOGI L2 (PC-B membalas ke PC-A)
    const pcBNet = getNetworkStr(pcB.ip, pcB.cidr);
    const targetNetPerB = getNetworkStr(pcA.ip, pcB.cidr);
    const bThinksLocal = pcBNet === targetNetPerB;

    pushStep({
      phase: "ANDING",
      status: bThinksLocal ? "info" : "warn",
      fromNode: "pcB",
      toNode: "pcB",
      packetLabel: "AND",
      title: "PC-B Menyiapkan Reply (Cek Bitwise ANDing)",
      detail: bThinksLocal
        ? `PC-B memakai /${pcB.cidr}: Network sendiri (${pcBNet}) == Network PC-A (${targetNetPerB}). PC-B membalas langsung di Layer 2.`
        : `PERHATIAN! PC-B memakai /${pcB.cidr}: Network sendiri (${pcBNet}) ≠ Network PC-A (${targetNetPerB}). PC-B menganggap PC-A di LUAR SUBNET dan mencoba membalas via Gateway ${pcB.gateway}!`,
      anding: {
        host: "PC-B",
        mask: intToIp(getMaskInt(pcB.cidr)),
        cidr: pcB.cidr,
        srcIp: pcB.ip,
        dstIp: pcA.ip,
        srcNet: pcBNet,
        dstNet: targetNetPerB,
        isLocal: bThinksLocal,
      },
      l2: null,
      l3: {
        srcIp: pcB.ip,
        dstIp: pcA.ip,
        ttl: 64,
        protocol: "ICMP Echo Reply",
      },
    });

    if (bThinksLocal) {
      pushStep({
        phase: "ICMP_REP",
        status: "ok",
        fromNode: "pcB",
        toNode: "sw1",
        packetLabel: "REPLY",
        title: "ICMP Echo Reply Dikirim dari PC-B ke SW-1",
        detail: `PC-B membalik Source/Destination IP & MAC lalu mengirim Echo Reply kembali ke SW-1.`,
        l2: {
          srcMac: NODE_MACS.pcB,
          dstMac: NODE_MACS.pcA,
          type: "IPv4 (0x0800)",
        },
        l3: {
          srcIp: pcB.ip,
          dstIp: pcA.ip,
          ttl: 64,
          protocol: "ICMP Echo Reply",
        },
      });

      pushStep({
        phase: "SUCCESS",
        status: "success",
        fromNode: "sw1",
        toNode: "pcA",
        packetLabel: "OK",
        title: `PING SUKSES // Reply from ${pcB.ip}: TTL=64`,
        detail: `Komunikasi Layer 2 berhasil 100% tanpa melalui Router. MAC dan IP konsisten di seluruh jalur, TTL tetap 64.`,
        l2: {
          srcMac: NODE_MACS.pcB,
          dstMac: NODE_MACS.pcA,
          type: "IPv4 (0x0800)",
        },
        l3: {
          srcIp: pcB.ip,
          dstIp: pcA.ip,
          ttl: 64,
          protocol: "ICMP Echo Reply",
        },
      });

      return {
        valid: true,
        outcome: "success",
        summary: `Ping berhasil via Layer 2 (SW-1) · TTL=64 · Tanpa Router.`,
        steps,
      };
    }

    // PC-B menganggap PC-A remote di topologi L2 -> cek gateway PC-B
    if (
      !sameSubnet(pcB.ip, pcB.gateway, pcB.cidr) ||
      pcB.gateway !== r1.lanAIp
    ) {
      pushStep({
        phase: "ERROR",
        status: "error",
        fromNode: "pcB",
        toNode: "sw1",
        packetLabel: "TIMEOUT",
        title: "Asymmetric Subnet Mismatch — Reply Gagal (Request Timed Out)",
        detail: `PC-B mencoba mencari Gateway ${pcB.gateway} via ARP di SW-1, namun gagal karena router asli adalah ${r1.lanAIp}/${r1.lanACidr}. Request sampai ke PC-B, tetapi Reply tidak pernah kembali ke PC-A. Solusi: samakan prefix PC-B ke /${pcA.cidr}.`,
        l2: {
          srcMac: NODE_MACS.pcB,
          dstMac: NODE_MACS.broadcast,
          type: "ARP Timeout (Reply Failed)",
        },
        l3: {
          srcIp: pcB.ip,
          dstIp: pcA.ip,
          ttl: 64,
          protocol: "ICMP Echo Reply",
        },
      });
      return {
        valid: true,
        outcome: "error",
        summary: `Asymmetric Subnet Mask! PC-A (/${pcA.cidr}) vs PC-B (/${pcB.cidr}) menyebabkan Reply gagal kembali.`,
        steps,
      };
    }

    // Jika kebetulan gateway PC-B = R1 lanAIp
    pushStep({
      phase: "SUCCESS",
      status: "success",
      fromNode: "r1",
      toNode: "pcA",
      packetLabel: "OK (WARN)",
      title: `PING SUKSES (Hairpin via R1) // TTL=63`,
      detail: `Reply melewati Router R1 lalu kembali ke PC-A (TTL turun jadi 63). Komunikasi jalan, tetapi konfigurasi subnet mask PC-A (/${pcA.cidr}) dan PC-B (/${pcB.cidr}) sebaiknya disamakan.`,
      l2: {
        srcMac: NODE_MACS.r1LanA,
        dstMac: NODE_MACS.pcA,
        type: "IPv4 (MAC Rewritten)",
        rewritten: true,
      },
      l3: {
        srcIp: pcB.ip,
        dstIp: pcA.ip,
        ttl: 63,
        ttlChanged: true,
        protocol: "ICMP Echo Reply",
      },
    });

    return {
      valid: true,
      outcome: "success",
      summary: `Ping berhasil via Hairpin Router R1 (TTL=63), namun mask PC-A & PC-B tidak seragam.`,
      steps,
    };
  }

  // =========================================================
  // CABANG 2: TOPOLOGI L3 (2 LAN DIPISAHKAN ROUTER R1)
  // =========================================================
  if (aThinksLocal) {
    // PC-A salah mask terlalu lebar -> broadcast ARP di SW-1, diblokir R1!
    pushStep({
      phase: "ARP",
      status: "warn",
      fromNode: "pcA",
      toNode: "sw1",
      packetLabel: "ARP",
      title: `PC-A Broadcast ARP untuk ${pcB.ip} di LAN A`,
      detail: `Karena mask PC-A (/${pcA.cidr}) terlalu lebar, PC-A menyangka PC-B ada di LAN A sehingga mengirim ARP Broadcast ke SW-1 dan tidak menghubungi Router R1.`,
      l2: {
        srcMac: NODE_MACS.pcA,
        dstMac: NODE_MACS.broadcast,
        type: "ARP Request (0x0806)",
      },
      l3: {
        srcIp: pcA.ip,
        dstIp: pcB.ip,
        ttl: "—",
        protocol: "ARP",
      },
    });

    pushStep({
      phase: "ERROR",
      status: "error",
      fromNode: "sw1",
      toNode: "sw1",
      packetLabel: "TIMEOUT",
      title: "ARP Timeout di SW-1 — Broadcast Diblokir Router",
      detail: `Router R1 memisahkan Broadcast Domain. ARP tidak bisa menyeberang ke LAN B tempat PC-B berada. Solusi: perbaiki Subnet Mask PC-A agar cocok dengan R1 G0/0 (/${r1.lanACidr}).`,
      l2: {
        srcMac: NODE_MACS.pcA,
        dstMac: NODE_MACS.broadcast,
        type: "ARP Timeout",
      },
      l3: {
        srcIp: pcA.ip,
        dstIp: pcB.ip,
        ttl: 64,
        protocol: "Destination Host Unreachable",
      },
    });

    return {
      valid: true,
      outcome: "error",
      summary: `Subnet mask PC-A (/${pcA.cidr}) terlalu lebar — ARP diblokir Router di SW-1.`,
      steps,
    };
  }

  // Cek validitas Gateway PC-A
  if (!sameSubnet(pcA.ip, pcA.gateway, pcA.cidr)) {
    pushStep({
      phase: "ERROR",
      status: "error",
      fromNode: "pcA",
      toNode: "pcA",
      packetLabel: "ERR GW",
      title: `Gateway PC-A (${pcA.gateway}) Tidak Satu Subnet`,
      detail: `Default Gateway harus berada di subnet yang sama dengan PC-A (${pcANet}/${pcA.cidr}). Paket langsung dihentikan oleh OS PC-A.`,
      l2: null,
      l3: {
        srcIp: pcA.ip,
        dstIp: pcB.ip,
        ttl: 64,
        protocol: "General Failure",
      },
    });
    return {
      valid: true,
      outcome: "error",
      summary: `Gateway PC-A (${pcA.gateway}) berada di luar subnet ${pcANet}/${pcA.cidr}.`,
      steps,
    };
  }

  // ARP mencari Gateway di LAN A
  pushStep({
    phase: "ARP",
    status: "info",
    fromNode: "pcA",
    toNode: "sw1",
    packetLabel: "ARP GW",
    title: `ARP Request: "Who has Gateway ${pcA.gateway}?"`,
    detail: `PC-A butuh MAC Address Default Gateway (${pcA.gateway}) untuk membungkus frame Layer 2.`,
    l2: {
      srcMac: NODE_MACS.pcA,
      dstMac: NODE_MACS.broadcast,
      type: "ARP Request (0x0806)",
    },
    l3: {
      srcIp: pcA.ip,
      dstIp: pcA.gateway,
      ttl: "—",
      protocol: "ARP",
    },
  });

  if (pcA.gateway !== r1.lanAIp) {
    pushStep({
      phase: "ERROR",
      status: "error",
      fromNode: "sw1",
      toNode: "sw1",
      packetLabel: "TIMEOUT",
      title: `ARP Timeout: Tidak Ada Router di ${pcA.gateway}`,
      detail: `Tidak ada perangkat yang membalas ARP untuk ${pcA.gateway} di LAN A. IP asli interface R1 G0/0 adalah ${r1.lanAIp}. Ubah Gateway PC-A ke ${r1.lanAIp}.`,
      l2: {
        srcMac: NODE_MACS.pcA,
        dstMac: NODE_MACS.broadcast,
        type: "ARP Timeout",
      },
      l3: {
        srcIp: pcA.ip,
        dstIp: pcB.ip,
        ttl: 64,
        protocol: "Destination Host Unreachable",
      },
    });
    return {
      valid: true,
      outcome: "error",
      summary: `Wrong Gateway di PC-A (${pcA.gateway}). IP asli R1 G0/0 adalah ${r1.lanAIp}.`,
      steps,
    };
  }

  // ARP Reply dari R1 + Kirim ICMP Echo Request ke R1
  pushStep({
    phase: "ICMP_REQ",
    status: "ok",
    fromNode: "pcA",
    toNode: "sw1",
    packetLabel: "ICMP",
    title: "PC-A Mengirim Frame ke Gateway (R1 G0/0)",
    detail: `Perhatikan header: DST_MAC menunjuk ke R1 G0/0 (${NODE_MACS.r1LanA}), sedangkan DST_IP tetap menunjuk ke tujuan akhir PC-B (${pcB.ip}).`,
    l2: {
      srcMac: NODE_MACS.pcA,
      dstMac: NODE_MACS.r1LanA,
      type: "IPv4 (0x0800)",
    },
    l3: {
      srcIp: pcA.ip,
      dstIp: pcB.ip,
      ttl: 64,
      protocol: "ICMP Echo Request",
    },
  });

  pushStep({
    phase: "ICMP_REQ",
    status: "ok",
    fromNode: "sw1",
    toNode: "r1",
    packetLabel: "ICMP",
    title: "SW-1 Meneruskan Frame ke Interface R1 G0/0",
    detail: `Switch SW-1 meneruskan frame ke port trunk/uplink menuju Router R1.`,
    l2: {
      srcMac: NODE_MACS.pcA,
      dstMac: NODE_MACS.r1LanA,
      type: "IPv4 (0x0800)",
    },
    l3: {
      srcIp: pcA.ip,
      dstIp: pcB.ip,
      ttl: 64,
      protocol: "ICMP Echo Request",
    },
  });

  // Routing Lookup di R1
  const r1LanBNet = getNetworkStr(r1.lanBIp, r1.lanBCidr);
  const routeFoundToB = sameSubnet(pcB.ip, r1.lanBIp, r1.lanBCidr);

  if (!routeFoundToB) {
    pushStep({
      phase: "ERROR",
      status: "error",
      fromNode: "r1",
      toNode: "r1",
      packetLabel: "NO ROUTE",
      title: `R1 Drop Paket: Tidak Ada Route ke ${pcB.ip}`,
      detail: `Tabel routing R1 hanya memiliki Connected Route ke ${getNetworkStr(r1.lanAIp, r1.lanACidr)}/${r1.lanACidr} (G0/0) dan ${r1LanBNet}/${r1.lanBCidr} (G0/1). IP ${pcB.ip} tidak cocok rute mana pun.`,
      l2: null,
      l3: {
        srcIp: pcA.ip,
        dstIp: pcB.ip,
        ttl: 63,
        ttlChanged: true,
        protocol: "ICMP Net Unreachable",
      },
    });
    return {
      valid: true,
      outcome: "error",
      summary: `R1 drop paket: tidak ada route untuk ${pcB.ip} (G0/1 hanya melayani ${r1LanBNet}/${r1.lanBCidr}).`,
      steps,
    };
  }

  // R1 Rewrite L2 + Decrement TTL
  pushStep({
    phase: "ROUTING",
    status: "ok",
    fromNode: "r1",
    toNode: "r1",
    packetLabel: "L2 REWRITE",
    title: `R1 Routing Lookup & Rewrite Header Layer 2`,
    detail: `R1 mencocokkan ${pcB.ip} ke Connected Route ${r1LanBNet}/${r1.lanBCidr} (exit G0/1). TTL dikurangi 64 → 63, header Layer 2 ditulis ulang memakai MAC G0/1 → MAC PC-B, sedangkan IP Layer 3 tetap utuh.`,
    l2: {
      srcMac: NODE_MACS.r1LanB,
      dstMac: NODE_MACS.pcB,
      type: "IPv4 (MAC Rewritten)",
      rewritten: true,
    },
    l3: {
      srcIp: pcA.ip,
      dstIp: pcB.ip,
      ttl: 63,
      ttlChanged: true,
      protocol: "ICMP Echo Request",
    },
  });

  pushStep({
    phase: "ICMP_REQ",
    status: "ok",
    fromNode: "r1",
    toNode: "sw2",
    packetLabel: "ICMP",
    title: "R1 Mengirim Paket Keluar G0/1 ke Switch SW-2",
    detail: `Frame Ethernet baru meluncur ke segmen LAN B melewati SW-2.`,
    l2: {
      srcMac: NODE_MACS.r1LanB,
      dstMac: NODE_MACS.pcB,
      type: "IPv4 (0x0800)",
    },
    l3: {
      srcIp: pcA.ip,
      dstIp: pcB.ip,
      ttl: 63,
      protocol: "ICMP Echo Request",
    },
  });

  pushStep({
    phase: "ICMP_REQ",
    status: "ok",
    fromNode: "sw2",
    toNode: "pcB",
    packetLabel: "ICMP",
    title: "ICMP Echo Request Tiba di PC-B",
    detail: `PC-B menerima Echo Request dari ${pcA.ip} (TTL tiba = 63) dan mulai menyiapkan Echo Reply.`,
    l2: {
      srcMac: NODE_MACS.r1LanB,
      dstMac: NODE_MACS.pcB,
      type: "IPv4 (0x0800)",
    },
    l3: {
      srcIp: pcA.ip,
      dstIp: pcB.ip,
      ttl: 63,
      protocol: "ICMP Echo Request",
    },
  });

  // RETURN PATH: PC-B Evaluasi Subnet untuk Membalas
  const pcBNet = getNetworkStr(pcB.ip, pcB.cidr);
  const targetNetPerB = getNetworkStr(pcA.ip, pcB.cidr);
  const bThinksLocal = pcBNet === targetNetPerB;

  if (bThinksLocal) {
    pushStep({
      phase: "ERROR",
      status: "error",
      fromNode: "pcB",
      toNode: "sw2",
      packetLabel: "TIMEOUT",
      title: "Return Path Gagal: Mask PC-B Terlalu Lebar",
      detail: `PC-B memakai /${pcB.cidr} sehingga mengira ${pcA.ip} berada di LAN B. ARP reply gagal di SW-2 → Request Timed Out di PC-A.`,
      l2: {
        srcMac: NODE_MACS.pcB,
        dstMac: NODE_MACS.broadcast,
        type: "ARP Timeout (LAN B)",
      },
      l3: {
        srcIp: pcB.ip,
        dstIp: pcA.ip,
        ttl: 64,
        protocol: "ICMP Echo Reply",
      },
    });
    return {
      valid: true,
      outcome: "error",
      summary: `Request sampai ke PC-B, tetapi Reply gagal karena subnet mask PC-B (/${pcB.cidr}) terlalu lebar.`,
      steps,
    };
  }

  if (!sameSubnet(pcB.ip, pcB.gateway, pcB.cidr) || pcB.gateway !== r1.lanBIp) {
    pushStep({
      phase: "ERROR",
      status: "error",
      fromNode: "pcB",
      toNode: "sw2",
      packetLabel: "TIMEOUT",
      title: `Return Path Gagal: Gateway PC-B (${pcB.gateway}) Salah`,
      detail: `Request tiba di PC-B, namun saat membalas ke ${pcA.ip}, PC-B tidak menemukan Gateway ${pcB.gateway} (IP asli R1 G0/1 adalah ${r1.lanBIp}).`,
      l2: {
        srcMac: NODE_MACS.pcB,
        dstMac: NODE_MACS.broadcast,
        type: "ARP Timeout (GW LAN B)",
      },
      l3: {
        srcIp: pcB.ip,
        dstIp: pcA.ip,
        ttl: 64,
        protocol: "ICMP Echo Reply",
      },
    });
    return {
      valid: true,
      outcome: "error",
      summary: `Request sampai, tapi Reply gagal: Gateway PC-B (${pcB.gateway}) bukan R1 G0/1 (${r1.lanBIp}).`,
      steps,
    };
  }

  // Reply PC-B -> SW-2 -> R1
  pushStep({
    phase: "ICMP_REP",
    status: "ok",
    fromNode: "pcB",
    toNode: "sw2",
    packetLabel: "REPLY",
    title: "PC-B Mengirim ICMP Echo Reply ke Gateway R1 G0/1",
    detail: `PC-B mengirim balasan dengan SRC_IP ${pcB.ip}, DST_IP ${pcA.ip}, TTL reset ke 64, dan DST_MAC menuju R1 G0/1.`,
    l2: {
      srcMac: NODE_MACS.pcB,
      dstMac: NODE_MACS.r1LanB,
      type: "IPv4 (0x0800)",
    },
    l3: {
      srcIp: pcB.ip,
      dstIp: pcA.ip,
      ttl: 64,
      protocol: "ICMP Echo Reply",
    },
  });

  pushStep({
    phase: "ICMP_REP",
    status: "ok",
    fromNode: "sw2",
    toNode: "r1",
    packetLabel: "REPLY",
    title: "SW-2 Meneruskan Echo Reply ke R1 G0/1",
    detail: `Switch SW-2 mengirimkan frame balasan ke interface G0/1 Router R1.`,
    l2: {
      srcMac: NODE_MACS.pcB,
      dstMac: NODE_MACS.r1LanB,
      type: "IPv4 (0x0800)",
    },
    l3: {
      srcIp: pcB.ip,
      dstIp: pcA.ip,
      ttl: 64,
      protocol: "ICMP Echo Reply",
    },
  });

  // Cek Return Route di R1 ke LAN A
  const r1LanANet = getNetworkStr(r1.lanAIp, r1.lanACidr);
  if (!sameSubnet(pcA.ip, r1.lanAIp, r1.lanACidr)) {
    pushStep({
      phase: "ERROR",
      status: "error",
      fromNode: "r1",
      toNode: "r1",
      packetLabel: "NO ROUTE",
      title: `R1 Drop Reply: Tidak Ada Route Kembali ke ${pcA.ip}`,
      detail: `Interface R1 G0/0 berada di ${r1LanANet}/${r1.lanACidr}, tidak mencakup IP PC-A (${pcA.ip}).`,
      l2: null,
      l3: {
        srcIp: pcB.ip,
        dstIp: pcA.ip,
        ttl: 63,
        ttlChanged: true,
        protocol: "ICMP Echo Reply (Dropped)",
      },
    });
    return {
      valid: true,
      outcome: "error",
      summary: `R1 tidak bisa merutekan balasan ke ${pcA.ip} (G0/0 = ${r1LanANet}/${r1.lanACidr}).`,
      steps,
    };
  }

  // R1 Rewrite L2 untuk Reply -> SW-1 -> PC-A
  pushStep({
    phase: "ROUTING",
    status: "ok",
    fromNode: "r1",
    toNode: "sw1",
    packetLabel: "TTL 63",
    title: "R1 Rewrite L2 Reply & Teruskan ke LAN A (G0/0)",
    detail: `R1 mengurangi TTL 64 → 63, mengganti MAC menjadi R1-G0/0 → PC-A, dan mengirim frame keluar G0/0 ke SW-1.`,
    l2: {
      srcMac: NODE_MACS.r1LanA,
      dstMac: NODE_MACS.pcA,
      type: "IPv4 (MAC Rewritten)",
      rewritten: true,
    },
    l3: {
      srcIp: pcB.ip,
      dstIp: pcA.ip,
      ttl: 63,
      ttlChanged: true,
      protocol: "ICMP Echo Reply",
    },
  });

  pushStep({
    phase: "SUCCESS",
    status: "success",
    fromNode: "sw1",
    toNode: "pcA",
    packetLabel: "OK",
    title: `PING SUKSES // Reply from ${pcB.ip}: bytes=32 TTL=63`,
    detail: `Round-trip selesai! Paket melintasi 1 Router hop (TTL=63), MAC Layer 2 berubah di tiap segmen, sementara IP Layer 3 tetap konsisten dari ujung ke ujung.`,
    l2: {
      srcMac: NODE_MACS.r1LanA,
      dstMac: NODE_MACS.pcA,
      type: "IPv4 (0x0800)",
    },
    l3: {
      srcIp: pcB.ip,
      dstIp: pcA.ip,
      ttl: 63,
      protocol: "ICMP Echo Reply",
    },
  });

  return {
    valid: true,
    outcome: "success",
    summary: `Ping berhasil via Router R1 (1 hop) · TTL=63 · L2 MAC rewrite normal.`,
    steps,
  };
}
