const { execFile } = require("child_process");

function run(command, args) {
  return new Promise((resolve, reject) => {
    execFile(command, args, { encoding: "utf8" }, (error, stdout, stderr) => {
      if (error) {
        const message = stderr && stderr.trim() ? stderr.trim() : error.message;
        reject(new Error(`${command} ${args.join(" ")} 실패: ${message}`));
        return;
      }

      resolve(stdout.trim());
    });
  });
}

async function getTailscaleSummary() {
  const version = await getVersion();
  let status;

  try {
    status = await getStatus();
  } catch (error) {
    return {
      version: version,
      hosts: [],
      onlineCount: 0,
      totalCount: 0,
      self: null,
      statusError: error.message,
    };
  }

  const hosts = normalizeHosts(status);
  const onlineCount = hosts.filter((host) => host.online).length;

  return {
    version: version,
    hosts: hosts,
    onlineCount: onlineCount,
    totalCount: hosts.length,
    self: hosts.find((host) => host.isSelf) || null,
    statusError: "",
  };
}

async function getVersion() {
  try {
    const output = await run("tailscale", ["version"]);
    return output.split(/\r?\n/)[0] || "unknown";
  } catch (error) {
    return "tailscale 명령을 찾을 수 없음";
  }
}

async function getStatus() {
  const output = await run("tailscale", ["status", "--json"]);
  try {
    return JSON.parse(output);
  } catch (error) {
    throw new Error("tailscale status --json 출력을 JSON으로 읽지 못했습니다.");
  }
}

function normalizeHosts(status) {
  const hosts = [];
  const magicDnsSuffix = trimTrailingDot(status.MagicDNSSuffix || status.CurrentTailnet && status.CurrentTailnet.MagicDNSSuffix || "");

  if (status.Self) {
    hosts.push(normalizeHost(status.Self, true, magicDnsSuffix));
  }

  Object.keys(status.Peer || {}).forEach((key) => {
    hosts.push(normalizeHost(status.Peer[key], false, magicDnsSuffix));
  });

  return hosts.sort((a, b) => {
    if (a.isSelf && !b.isSelf) return -1;
    if (!a.isSelf && b.isSelf) return 1;
    if (a.online !== b.online) return a.online ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

function normalizeHost(raw, isSelf, magicDnsSuffix) {
  const ips = raw.TailscaleIPs || raw.TailscaleIPs4 || [];
  const address = pickAddress(ips);
  const dnsName = trimTrailingDot(raw.DNSName || raw.DnsName || "");
  const hostInfo = raw.Hostinfo || raw.HostInfo || {};
  const name = pickName(raw, hostInfo, dnsName, magicDnsSuffix, address);

  return {
    id: raw.ID || raw.PublicKey || raw.NodeKey || dnsName || raw.HostName || address,
    name: name,
    dnsName: dnsName,
    address: address,
    online: Boolean(raw.Online),
    os: raw.OS || "",
    user: raw.User || "",
    isSelf: Boolean(isSelf),
  };
}

function pickName(raw, hostInfo, dnsName, magicDnsSuffix, address) {
  const dnsShortName = shortDnsName(dnsName, magicDnsSuffix);
  const candidates = [
    dnsShortName,
    raw.Name,
    raw.DisplayName,
    raw.DeviceName,
    raw.HostName,
    raw.ComputerName,
    hostInfo.Hostname,
    hostInfo.HostName,
    dnsName,
    address,
  ];

  for (let index = 0; index < candidates.length; index += 1) {
    const value = cleanName(candidates[index], magicDnsSuffix);
    if (value) return value;
  }

  return "unknown";
}

function shortDnsName(dnsName, magicDnsSuffix) {
  if (!dnsName) return "";

  const cleanDnsName = trimTrailingDot(dnsName);
  const cleanSuffix = trimTrailingDot(magicDnsSuffix || "");

  if (cleanSuffix && cleanDnsName.endsWith(`.${cleanSuffix}`)) {
    return cleanDnsName.slice(0, -(cleanSuffix.length + 1));
  }

  return cleanDnsName.split(".")[0];
}

function cleanName(value, magicDnsSuffix) {
  if (!value || typeof value !== "string") return "";
  const cleanValue = trimTrailingDot(value.trim());
  const cleanSuffix = trimTrailingDot(magicDnsSuffix || "");

  if (cleanSuffix && cleanValue.endsWith(`.${cleanSuffix}`)) {
    return cleanValue.slice(0, -(cleanSuffix.length + 1));
  }

  return cleanValue;
}

function pickAddress(ips) {
  if (!Array.isArray(ips)) return "";
  return ips.find((ip) => ip.indexOf(".") !== -1) || ips[0] || "";
}

function trimTrailingDot(value) {
  return value.replace(/\.$/, "");
}

module.exports = {
  getTailscaleSummary,
};
