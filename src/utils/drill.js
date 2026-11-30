import { calculateIpv4Subnet, intToIp, ipToInt } from "./ipv4";
import { calculateDecimalToBinary } from "./binary";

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

function generateRandomPrivateIp() {
  const family = pickRandom(["192", "10", "172"]);
  if (family === "192") {
    return `192.168.${randInt(0, 250)}.${randInt(1, 254)}`;
  }
  if (family === "172") {
    return `172.${randInt(16, 31)}.${randInt(0, 250)}.${randInt(1, 254)}`;
  }
  return `10.${randInt(0, 250)}.${randInt(0, 250)}.${randInt(1, 254)}`;
}

function getPrefixPool(difficulty) {
  if (difficulty === "easy") return [24, 25, 26, 27, 28, 29, 30];
  if (difficulty === "medium")
    return [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];
  return [12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25, 26, 27, 28, 29, 30];
}

function buildSubnetExplanation(result) {
  const {
    ip,
    cidr,
    network,
    broadcast,
    subnetMask,
    wildcardMask,
    firstUsable,
    lastUsable,
    usableHosts,
    totalAddresses,
  } = result;
  const octets = ip.split(".").map(Number);
  const steps = [
    `Prefix /${cidr} memiliki Subnet Mask ${subnetMask} dan Wildcard Mask ${wildcardMask}.`,
  ];

  if (cidr % 8 === 0) {
    const boundary = cidr / 8;
    steps.push(
      `Karena /${cidr} jatuh tepat di batas oktet ke-${boundary}, oktet setelahnya diisi 0 untuk Network ID (${network}) dan 255 untuk Broadcast (${broadcast}).`,
    );
  } else {
    const octetIdx = Math.floor(cidr / 8); // 0..3
    const hostBitsInOctet = 8 - (cidr % 8);
    const blockSize = Math.pow(2, hostBitsInOctet);
    const maskOctet = 256 - blockSize;
    const ipOctet = octets[octetIdx];
    const netOctet = Math.floor(ipOctet / blockSize) * blockSize;
    const nextNetOctet = netOctet + blockSize;

    steps.push(
      `Oktet menarik ada di Oktet ke-${octetIdx + 1} (nilai mask ${maskOctet}) → Block Size = 256 − ${maskOctet} = ${blockSize}.`,
    );
    steps.push(
      `Kelipatan ${blockSize} terdekat yang ≤ ${ipOctet} adalah ${netOctet} (blok berikutnya mulai di ${nextNetOctet}).`,
    );
    steps.push(`Didapat Network ID = ${network} dan Broadcast = ${broadcast}.`);
  }

  steps.push(
    `Rentang Host Usable: ${firstUsable} – ${lastUsable} (Total ${totalAddresses.toLocaleString()} IP, usable ${usableHosts.toLocaleString()} host).`,
  );

  return steps;
}

function buildIpDistractors(correctIp, blockSize, cidr) {
  const correctInt = ipToInt(correctIp);
  const set = new Set([correctIp]);
  const offsets = [
    blockSize,
    -blockSize,
    blockSize * 2,
    1,
    -1,
    2,
    -2,
    Math.max(1, Math.floor(blockSize / 2)),
    -Math.max(1, Math.floor(blockSize / 2)),
  ];

  for (const delta of shuffle(offsets)) {
    if (set.size >= 4) break;
    const candidate = (correctInt + delta) >>> 0;
    if (candidate > 0 && candidate < 0xffffffff) {
      set.add(intToIp(candidate));
    }
  }

  while (set.size < 4) {
    const fallback = (correctInt + randInt(3, Math.max(16, 32 - cidr))) >>> 0;
    set.add(intToIp(fallback));
  }

  return shuffle(Array.from(set));
}

function generateSubnettingQuestion(difficulty) {
  const cidr = pickRandom(getPrefixPool(difficulty));
  const ip = generateRandomPrivateIp();
  const result = calculateIpv4Subnet(ip, cidr);
  const steps = buildSubnetExplanation(result);

  const subTypes =
    difficulty === "easy"
      ? [
          "network",
          "broadcast",
          "firstUsable",
          "lastUsable",
          "usableHosts",
          "subnetMask",
        ]
      : [
          "network",
          "broadcast",
          "firstUsable",
          "lastUsable",
          "usableHosts",
          "subnetMask",
          "wildcardMask",
        ];

  const subType = pickRandom(subTypes);
  const blockSize = Math.min(256, Math.pow(2, 32 - cidr));

  if (subType === "network") {
    return {
      category: "Subnetting IPv4",
      subType,
      difficulty,
      prompt: `Tentukan Network ID dari alamat IP berikut:`,
      target: `${ip}/${cidr}`,
      placeholder: "Contoh: 192.168.10.0",
      answer: result.network,
      altAnswers: [`${result.network}/${cidr}`],
      options: buildIpDistractors(result.network, blockSize, cidr),
      steps,
    };
  }

  if (subType === "broadcast") {
    return {
      category: "Subnetting IPv4",
      subType,
      difficulty,
      prompt: `Tentukan Broadcast Address dari alamat IP berikut:`,
      target: `${ip}/${cidr}`,
      placeholder: "Contoh: 192.168.10.63",
      answer: result.broadcast,
      options: buildIpDistractors(result.broadcast, blockSize, cidr),
      steps,
    };
  }

  if (subType === "firstUsable") {
    return {
      category: "Subnetting IPv4",
      subType,
      difficulty,
      prompt: `Tentukan First Usable Host IP (Host Pertama) dari:`,
      target: `${ip}/${cidr}`,
      placeholder: "Contoh: 192.168.10.1",
      answer: result.firstUsable,
      options: buildIpDistractors(
        result.firstUsable,
        Math.max(1, blockSize),
        cidr,
      ),
      steps,
    };
  }

  if (subType === "lastUsable") {
    return {
      category: "Subnetting IPv4",
      subType,
      difficulty,
      prompt: `Tentukan Last Usable Host IP (Host Terakhir) dari:`,
      target: `${ip}/${cidr}`,
      placeholder: "Contoh: 192.168.10.62",
      answer: result.lastUsable,
      options: buildIpDistractors(
        result.lastUsable,
        Math.max(1, blockSize),
        cidr,
      ),
      steps,
    };
  }

  if (subType === "usableHosts") {
    const correct = String(result.usableHosts);
    const candidates = new Set([correct]);
    const nearPrefixes = [cidr - 2, cidr - 1, cidr + 1, cidr + 2].filter(
      (p) => p >= 8 && p <= 30,
    );
    candidates.add(String(result.totalAddresses)); // jebakan lupa -2
    nearPrefixes.forEach((p) => {
      if (candidates.size < 4) candidates.add(String(Math.pow(2, 32 - p) - 2));
    });
    while (candidates.size < 4) {
      candidates.add(String(Math.max(2, result.usableHosts + randInt(2, 30))));
    }

    return {
      category: "Subnetting IPv4",
      subType,
      difficulty,
      prompt: `Berapa jumlah maksimum Usable Host untuk prefix berikut?`,
      target: `/${cidr}`,
      placeholder: "Contoh: 62",
      answer: correct,
      normalizeMode: "number",
      options: shuffle(Array.from(candidates)).slice(0, 4),
      steps: [
        `Jumlah bit host = 32 − ${cidr} = ${32 - cidr} bit.`,
        `Total alamat IP = 2^${32 - cidr} = ${result.totalAddresses.toLocaleString()}.`,
        `Usable Host = ${result.totalAddresses.toLocaleString()} − 2 (Network & Broadcast) = ${result.usableHosts.toLocaleString()}.`,
      ],
    };
  }

  if (subType === "subnetMask") {
    const correct = result.subnetMask;
    const candidates = new Set([correct]);
    const pool = shuffle(getPrefixPool(difficulty));
    for (const p of pool) {
      if (candidates.size >= 4) break;
      const mask = intToIp((0xffffffff << (32 - p)) >>> 0);
      candidates.add(mask);
    }

    return {
      category: "Subnetting IPv4",
      subType,
      difficulty,
      prompt: `Tentukan Subnet Mask (dotted-decimal) untuk prefix berikut:`,
      target: `/${cidr}`,
      placeholder: "Contoh: 255.255.255.192",
      answer: correct,
      options: shuffle(Array.from(candidates)),
      steps,
    };
  }

  // Wildcard Mask
  const correct = result.wildcardMask;
  const candidates = new Set([correct]);
  const pool = shuffle(getPrefixPool(difficulty));
  for (const p of pool) {
    if (candidates.size >= 4) break;
    const maskInt = (0xffffffff << (32 - p)) >>> 0;
    candidates.add(intToIp(~maskInt >>> 0));
  }

  return {
    category: "Subnetting IPv4",
    subType: "wildcardMask",
    difficulty,
    prompt: `Tentukan Wildcard Mask (untuk ACL / OSPF) dari prefix berikut:`,
    target: `/${cidr}`,
    placeholder: "Contoh: 0.0.0.63",
    answer: correct,
    options: shuffle(Array.from(candidates)),
    steps: [
      `Subnet Mask untuk /${cidr} adalah ${result.subnetMask}.`,
      `Wildcard Mask dihitung dengan mengurangi 255.255.255.255 dengan Subnet Mask.`,
      `255.255.255.255 − ${result.subnetMask} = ${result.wildcardMask}.`,
    ],
  };
}

function generateBinaryQuestion(difficulty) {
  const num =
    difficulty === "easy"
      ? pickRandom([
          10, 16, 24, 32, 48, 64, 96, 128, 160, 168, 192, 224, 240, 248, 252,
          255,
        ])
      : randInt(1, 254);

  const decRes = calculateDecimalToBinary(num);
  const askBinToDec = Math.random() < 0.5;

  if (askBinToDec) {
    const correct = String(decRes.decimal);
    const candidates = new Set([correct]);
    const offsets = [-32, -16, -8, -4, 4, 8, 16, 32, -1, 1];
    for (const d of shuffle(offsets)) {
      if (candidates.size >= 4) break;
      const v = decRes.decimal + d;
      if (v >= 0 && v <= 255) candidates.add(String(v));
    }

    return {
      category: "Biner 8-Bit",
      subType: "bin2dec",
      difficulty,
      prompt: `Konversikan bilangan biner 8-bit berikut ke Desimal:`,
      target: decRes.binary,
      placeholder: "Contoh: 168",
      answer: correct,
      normalizeMode: "number",
      options: shuffle(Array.from(candidates)),
      steps: [
        `Bobot posisi 8-bit: 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1.`,
        `Posisi bit bernilai 1 pada ${decRes.binary} adalah: ${decRes.activeValues.join(", ")}.`,
        `Jumlahkan nilai yang aktif: ${decRes.formula} = ${decRes.decimal}.`,
      ],
    };
  }

  const correct = decRes.binary;
  const candidates = new Set([correct]);
  const offsets = [-32, -16, -8, -4, 4, 8, 16, 32, -2, 2];
  for (const d of shuffle(offsets)) {
    if (candidates.size >= 4) break;
    const v = decRes.decimal + d;
    if (v >= 0 && v <= 255) {
      candidates.add(v.toString(2).padStart(8, "0"));
    }
  }

  return {
    category: "Biner 8-Bit",
    subType: "dec2bin",
    difficulty,
    prompt: `Konversikan angka Desimal berikut ke Biner 8-bit:`,
    target: String(decRes.decimal),
    placeholder: "Contoh: 10101000",
    answer: correct,
    normalizeMode: "binary",
    options: shuffle(Array.from(candidates)),
    steps: [
      `Kurangi ${decRes.decimal} dengan bobot bit terbesar yang muat (128, 64, 32, 16, 8, 4, 2, 1).`,
      `Kombinasi bobot yang membentuk ${decRes.decimal} adalah: ${decRes.formula}.`,
      `Hasil biner 8-bit: ${decRes.binary}.`,
    ],
  };
}

function generateSameSubnetQuestion(difficulty) {
  const cidr = pickRandom(
    difficulty === "easy"
      ? [24, 25, 26, 27, 28, 29, 30]
      : [20, 21, 22, 23, 25, 26, 27, 28, 29],
  );
  const ip1 = generateRandomPrivateIp();
  const res1 = calculateIpv4Subnet(ip1, cidr);
  const netInt = ipToInt(res1.network);
  const total = res1.totalAddresses;

  const makeSame = Math.random() < 0.5;
  let ip2;

  if (makeSame) {
    let offset = randInt(1, Math.max(1, total - 2));
    if (intToIp((netInt + offset) >>> 0) === ip1 && total > 4) {
      offset = offset === 1 ? 2 : offset - 1;
    }
    ip2 = intToIp((netInt + offset) >>> 0);
  } else {
    // Geser ke subnet sebelah agar soal terasa realistis & menantang
    const direction = netInt + total < 0xffffff00 ? 1 : -1;
    const offset = randInt(1, Math.max(1, total - 2));
    ip2 = intToIp((netInt + direction * total + offset) >>> 0);
  }

  const res2 = calculateIpv4Subnet(ip2, cidr);
  const isSame = res1.network === res2.network;

  return {
    category: "Cek Same-Subnet",
    subType: "same-subnet",
    difficulty,
    forceMultipleChoice: true,
    prompt: `Dengan prefix /${cidr} (${res1.subnetMask}), apakah kedua host ini berada di subnet yang sama?`,
    target: `${ip1}  vs  ${ip2}`,
    answer: isSame ? "Ya, satu subnet" : "Tidak, beda subnet",
    options: ["Ya, satu subnet", "Tidak, beda subnet"],
    steps: [
      `Subnet Mask /${cidr} adalah ${res1.subnetMask}.`,
      `IP 1 (${ip1}/${cidr}) → Network ID: ${res1.network} (Range: ${res1.firstUsable} – ${res1.lastUsable}).`,
      `IP 2 (${ip2}/${cidr}) → Network ID: ${res2.network} (Range: ${res2.firstUsable} – ${res2.lastUsable}).`,
      isSame
        ? `Kesimpulan: Network ID keduanya sama (${res1.network}), sehingga bisa berkomunikasi langsung di Layer 2 tanpa router.`
        : `Kesimpulan: Network ID berbeda (${res1.network} vs ${res2.network}), sehingga membutuhkan Router / Default Gateway.`,
    ],
  };
}

export function generateDrillQuestion(topic = "all", difficulty = "medium") {
  let chosen = topic;
  if (topic === "all") {
    const roll = Math.random();
    if (roll < 0.6) chosen = "subnetting";
    else if (roll < 0.82) chosen = "binary";
    else chosen = "same-subnet";
  }

  if (chosen === "binary") return generateBinaryQuestion(difficulty);
  if (chosen === "same-subnet") return generateSameSubnetQuestion(difficulty);
  return generateSubnettingQuestion(difficulty);
}

export function checkDrillAnswer(question, rawUserInput) {
  const input = String(rawUserInput ?? "").trim();
  if (!input) return false;

  if (question.normalizeMode === "number") {
    const cleaned = input.replace(/[.,\s]/g, "");
    return cleaned === question.answer;
  }

  if (question.normalizeMode === "binary") {
    const cleaned = input.replace(/\s+/g, "");
    if (!/^[01]{1,8}$/.test(cleaned)) return false;
    return cleaned.padStart(8, "0") === question.answer;
  }

  const lower = input.toLowerCase();
  if (lower === question.answer.toLowerCase()) return true;
  if (question.altAnswers?.some((alt) => alt.toLowerCase() === lower))
    return true;

  return false;
}
