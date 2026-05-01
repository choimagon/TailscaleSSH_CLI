const os = require("os");
const { spawn } = require("child_process");

async function updateTailscale() {
  const platform = os.platform();

  if (platform !== "linux" && platform !== "darwin") {
    throw new Error("업데이트는 Linux와 macOS에서만 지원합니다.");
  }

  const result = await runUpdate("tailscale", ["update", "--yes"]);
  if (result.code === 0) return;

  if (needsSudo(result)) {
    process.stdout.write("관리자 권한이 필요합니다. sudo로 다시 시도합니다...\n");
    const sudoResult = await runUpdate("sudo", ["tailscale", "update", "--yes"]);
    if (sudoResult.code === 0) return;

    throw new Error(formatFailure("sudo tailscale update", sudoResult));
  }

  throw new Error(formatFailure("tailscale update", result));
}

function runUpdate(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: "inherit",
    });

    child.on("error", (error) => {
      if (error.code === "ENOENT") {
        reject(new Error(`${command} 명령을 찾을 수 없습니다.`));
        return;
      }

      reject(new Error(`${command} 실행 실패: ${error.message}`));
    });

    child.on("exit", (code, signal) => {
      resolve({ code: code || 0, signal: signal || "" });
    });
  });
}

function needsSudo(result) {
  return result.code === 1 && process.getuid && process.getuid() !== 0;
}

function formatFailure(command, result) {
  if (result.signal) {
    return `${command}가 ${result.signal} 시그널로 종료되었습니다.`;
  }

  return `${command}가 종료 코드 ${result.code}로 실패했습니다.`;
}

module.exports = {
  updateTailscale,
};
