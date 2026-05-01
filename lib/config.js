const fs = require("fs");
const os = require("os");
const path = require("path");

const CONFIG_DIR = path.join(os.homedir(), ".config", "tail-cli");
const HOSTS_FILE = path.join(CONFIG_DIR, "hosts.json");

function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(HOSTS_FILE, "utf8"));
  } catch (error) {
    return { hosts: {} };
  }
}

function writeConfig(config) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(HOSTS_FILE, JSON.stringify(config, null, 2) + "\n", "utf8");
}

function getHostKey(host) {
  return host.dnsName || host.name || host.address;
}

function getSavedUser(host) {
  const config = readConfig();
  const item = config.hosts[getHostKey(host)];
  return item && item.user ? item.user : "";
}

function saveHostUser(host, user) {
  const config = readConfig();
  if (!config.hosts) config.hosts = {};

  config.hosts[getHostKey(host)] = {
    name: host.name,
    dnsName: host.dnsName,
    address: host.address,
    user: user,
    savedAt: new Date().toISOString(),
  };

  writeConfig(config);
}

module.exports = {
  CONFIG_DIR,
  HOSTS_FILE,
  getSavedUser,
  saveHostUser,
};
