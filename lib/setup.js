const fs = require("fs");
const os = require("os");
const path = require("path");

function setupCommand() {
  const binDir = path.join(os.homedir(), ".local", "bin");
  const target = path.join(binDir, "tail-cli");
  const cliPath = path.resolve(__dirname, "..", "bin", "tail-cli.js");
  const wrapper = `#!/usr/bin/env sh\nexec node "${cliPath}" "$@"\n`;

  fs.mkdirSync(binDir, { recursive: true });
  fs.writeFileSync(target, wrapper, "utf8");
  fs.chmodSync(target, 0o755);

  return {
    target: target,
    binDir: binDir,
    pathReady: isPathReady(binDir),
  };
}

function isPathReady(binDir) {
  const paths = (process.env.PATH || "").split(path.delimiter);
  return paths.indexOf(binDir) !== -1;
}

module.exports = {
  setupCommand,
};
