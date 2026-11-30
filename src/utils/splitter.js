import { isValidIpv4, ipToInt, intToIp, calculateIpv4Subnet } from "./ipv4";

export function createRootNode(ip, cidrInput, label = "") {
  const cidr = Number(cidrInput);
  if (!isValidIpv4(ip) || isNaN(cidr) || cidr < 0 || cidr > 31) {
    return null;
  }

  const rawInt = ipToInt(ip);
  const maskInt = cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0;
  const netInt = (rawInt & maskInt) >>> 0;

  return {
    id: `${netInt}-${cidr}`,
    netInt,
    cidr,
    label,
    left: null,
    right: null,
  };
}

export function splitNodeById(node, targetId) {
  if (node.id === targetId) {
    if (node.cidr >= 32 || node.left || node.right) return node;
    const childCidr = node.cidr + 1;
    const halfSize = Math.pow(2, 32 - childCidr);
    const leftNet = node.netInt;
    const rightNet = (node.netInt + halfSize) >>> 0;

    return {
      ...node,
      left: {
        id: `${leftNet}-${childCidr}`,
        netInt: leftNet,
        cidr: childCidr,
        label: node.label ? `${node.label} A` : "",
        left: null,
        right: null,
      },
      right: {
        id: `${rightNet}-${childCidr}`,
        netInt: rightNet,
        cidr: childCidr,
        label: node.label ? `${node.label} B` : "",
        left: null,
        right: null,
      },
    };
  }

  if (!node.left && !node.right) return node;

  return {
    ...node,
    left: splitNodeById(node.left, targetId),
    right: splitNodeById(node.right, targetId),
  };
}

export function joinNodeById(node, targetId) {
  if (node.id === targetId) {
    return {
      ...node,
      left: null,
      right: null,
    };
  }

  if (!node.left && !node.right) return node;

  return {
    ...node,
    left: joinNodeById(node.left, targetId),
    right: joinNodeById(node.right, targetId),
  };
}

export function updateNodeLabelById(node, targetId, label) {
  if (node.id === targetId) {
    return { ...node, label };
  }

  if (!node.left && !node.right) return node;

  return {
    ...node,
    left: updateNodeLabelById(node.left, targetId, label),
    right: updateNodeLabelById(node.right, targetId, label),
  };
}

export function createDefaultDemoTree() {
  // Demo awal: 10.10.10.0/24 dipecah menjadi dua /27, satu /26, dan satu /25
  let tree = createRootNode("10.10.10.0", 24);
  tree = splitNodeById(tree, tree.id); // -> .0/25 & .128/25
  const left25Id = tree.left.id;
  const right25Id = tree.right.id;

  tree = splitNodeById(tree, left25Id); // -> .0/26 & .64/26
  const left26Id = tree.left.left.id;
  const right26Id = tree.left.right.id;

  tree = splitNodeById(tree, left26Id); // -> .0/27 & .32/27
  const sw1Id = tree.left.left.left.id;
  const sw2Id = tree.left.left.right.id;

  tree = updateNodeLabelById(tree, sw1Id, "VLAN 10 — LAN Switch 1");
  tree = updateNodeLabelById(tree, sw2Id, "VLAN 20 — LAN Switch 2");
  tree = updateNodeLabelById(tree, right26Id, "VLAN 30 — Server / DMZ");
  tree = updateNodeLabelById(tree, right25Id, "VLAN 40 — Guest & Spare");

  return tree;
}

function annotateTree(node, depth = 0) {
  if (!node.left && !node.right) {
    return { ...node, depth, leafCount: 1, maxSubDepth: depth };
  }

  const left = annotateTree(node.left, depth + 1);
  const right = annotateTree(node.right, depth + 1);

  return {
    ...node,
    depth,
    left,
    right,
    leafCount: left.leafCount + right.leafCount,
    maxSubDepth: Math.max(left.maxSubDepth, right.maxSubDepth),
  };
}

export function buildSplitterTable(root) {
  const annotated = annotateTree(root, 0);
  const maxDepth = annotated.maxSubDepth;
  const rows = [];
  const seenAncestors = new Set();

  function walk(node, ancestors) {
    if (!node.left && !node.right) {
      const joinCells = [];

      for (let d = maxDepth - 1; d >= 0; d--) {
        if (d >= node.depth) {
          joinCells.push({ type: "empty", depth: d });
        } else {
          const anc = ancestors[d];
          if (!seenAncestors.has(anc.id)) {
            seenAncestors.add(anc.id);
            joinCells.push({
              type: "join",
              depth: d,
              nodeId: anc.id,
              cidr: anc.cidr,
              network: intToIp(anc.netInt),
              rowSpan: anc.leafCount,
            });
          }
        }
      }

      const ip = intToIp(node.netInt);
      const details = calculateIpv4Subnet(ip, node.cidr);

      rows.push({
        id: node.id,
        depth: node.depth,
        label: node.label || "",
        cidr: node.cidr,
        netInt: node.netInt,
        network: details.network,
        broadcast: details.broadcast,
        firstUsable: details.firstUsable,
        lastUsable: details.lastUsable,
        subnetMask: details.subnetMask,
        wildcardMask: details.wildcardMask,
        totalAddresses: details.totalAddresses,
        usableHosts: details.usableHosts,
        joinCells,
      });
      return;
    }

    const nextAncestors = [...ancestors, node];
    walk(node.left, nextAncestors);
    walk(node.right, nextAncestors);
  }

  walk(annotated, []);

  const totalUsableHosts = rows.reduce((sum, r) => sum + r.usableHosts, 0);

  return {
    rows,
    maxDepth,
    totalLeaves: annotated.leafCount,
    baseNetwork: intToIp(root.netInt),
    baseCidr: root.cidr,
    baseTotalIps: Math.pow(2, 32 - root.cidr),
    totalUsableHosts,
  };
}

export function generateSplitterCsv(tableData) {
  const headers = [
    "No",
    "Label / VLAN",
    "Subnet (CIDR)",
    "Usable Range",
    "Broadcast",
    "Subnet Mask",
    "Wildcard Mask",
    "Usable Hosts",
    "Total IPs",
  ];

  const rows = tableData.rows.map((r, idx) => [
    idx + 1,
    `"${(r.label || "").replace(/"/g, '""')}"`,
    `${r.network}/${r.cidr}`,
    `${r.firstUsable} - ${r.lastUsable}`,
    r.broadcast,
    r.subnetMask,
    r.wildcardMask,
    r.usableHosts,
    r.totalAddresses,
  ]);

  return [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
}
